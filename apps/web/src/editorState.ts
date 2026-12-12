import { create } from "zustand";
import { body, json, requestRender } from "./api";
import type { Asset } from "./contracts/asset";
import type { Layout, PhysicalWall, Point } from "./contracts/layout";

export type ExportFormat = "png" | "jpeg" | "webp";
type Source = "backgroundId" | "artworkId";
type Operation = { name: string; state: "running" | "succeeded" | "failed"; detail?: string };

type EditorState = {
  draft: Layout | null;
  assets: Asset[];
  past: Layout[];
  future: Layout[];
  operation: Operation | null;
  error: string;
  saveStatus: "idle" | "saving" | "saved" | "failed";
  format: ExportFormat;
  selectedSlot: string | null;
  selectSlot: (id: string) => void;
  assignArtwork: (artworkId: string | null) => void;
  setFormat: (format: ExportFormat) => void;
  load: () => Promise<void>;
  update: (patch: Partial<Layout>) => void;
  undo: () => void;
  redo: () => void;
  upload: (file: File, source?: Source) => Promise<void>;
  sample: () => Promise<void>;
  cancelImport: () => void;
  save: () => void;
  export: () => Promise<void>;
};

let queuedSave = Promise.resolve();
let saveRevision = 0;
let uploadController: AbortController | undefined;

export function validCorners(points: Point[]) {
  return points.every((a, index) => {
    const b = points[(index + 1) % 4];
    const c = points[(index + 2) % 4];
    return Number.isFinite(a.x) && Number.isFinite(a.y) &&
      a.x >= 0 && a.x <= 1 && a.y >= 0 && a.y <= 1 &&
      (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0.000015;
  });
}

export function activeSlot(wall: PhysicalWall, id: string | null) {
  return wall.slots.find((slot) => slot.id === id) ?? wall.slots[0];
}

export const useEditor = create<EditorState>((set, get) => {
  function persist(draft: Layout) {
    const revision = ++saveRevision;
    set({ saveStatus: "saving" });
    queuedSave = queuedSave.then(async () => {
      if (revision !== saveRevision) return;
      try {
        await json("/draft", body("PUT", draft));
        if (revision === saveRevision) set({ saveStatus: "saved" });
      } catch {
        if (revision === saveRevision) set({ saveStatus: "failed" });
      }
    });
  }
  function rememberAssets(assets: Asset[]) {
    const merged = new Map([...get().assets, ...assets].map((asset) => [asset.id, asset]));
    set({ assets: [...merged.values()] });
  }
  async function operation(name: string, action: () => Promise<void>) {
    if (get().operation?.state === "running") return;
    set({ error: "", operation: { name, state: "running" } });
    try {
      await action();
      set({ operation: { name, state: "succeeded" } });
    } catch (value) {
      const detail = value instanceof Error ? value.message : String(value);
      if (value instanceof DOMException && value.name === "AbortError") {
        set({ operation: null });
      } else {
        set({ error: detail, operation: { name, state: "failed", detail } });
      }
    }
  }
  return {
    draft: null, assets: [], past: [], future: [], operation: null, error: "", saveStatus: "idle",
    format: "png",
    selectedSlot: null,
    selectSlot: (selectedSlot) => set({ selectedSlot }),
    assignArtwork(artworkId) {
      const { draft, selectedSlot, update } = get();
      const wall = draft?.wall;
      if (!wall) { update({ artworkId }); return; }
      const slot = activeSlot(wall, selectedSlot);
      if (slot.groupId) {
        update({ wall: { ...wall, splitGroups: wall.splitGroups.map((group) =>
          group.id === slot.groupId ? { ...group, artworkId } : group) } });
      } else {
        const slots = wall.slots.map((item) => item.id === slot.id ? { ...item, artworkId } : item);
        update({ wall: { ...wall, slots: slots as PhysicalWall["slots"] } });
      }
    },
    setFormat: (format) => set({ format }),
    async load() {
      if (get().draft) return;
      try {
        const [draft, assets] = await Promise.all([json<Layout>("/draft"), json<Asset[]>("/assets")]);
        set({ draft, assets, error: "", saveStatus: "saved" });
      } catch (value) {
        set({ error: value instanceof Error ? value.message : String(value) });
      }
    },
    update(patch) {
      const { draft, past } = get();
      if (!draft) return;
      const next = { ...draft, ...patch };
      if (next.wall && draft.backgroundId !== next.backgroundId) {
        next.wall = { ...next.wall, calibrated: false };
      }
      if (!validCorners(next.corners) || (next.wall && !validCorners(next.wall.corners))) {
        set({ error: "Keep the four corners in clockwise order without crossing the sides." });
        return;
      }
      if (JSON.stringify(draft) === JSON.stringify(next)) return;
      set({ draft: next, past: [...past.slice(-49), draft], future: [], error: "" });
      persist(next);
    },
    undo() {
      const { draft, past, future } = get();
      if (!draft || !past.length) return;
      const previous = past[past.length - 1];
      set({ draft: previous, past: past.slice(0, -1), future: [draft, ...future], error: "" });
      persist(previous);
    },
    redo() {
      const { draft, past, future } = get();
      if (!draft || !future.length) return;
      const [next, ...rest] = future;
      set({ draft: next, past: [...past, draft], future: rest, error: "" });
      persist(next);
    },
    async upload(file, source) {
      await operation("Importing image", async () => {
        const controller = new AbortController();
        uploadController = controller;
        try {
          if (file.size > 24 * 1024 * 1024) throw new Error("Choose an image under 24 MiB.");
          const asset = await json<Asset>("/assets", {
            method: "POST", body: file, headers: { "x-asset-name": encodeURIComponent(file.name) },
            signal: controller.signal,
          });
          rememberAssets([asset]);
          if (source) get().update({ [source]: asset.id });
        } finally {
          uploadController = undefined;
        }
      });
    },
    cancelImport() { uploadController?.abort(); },
    async sample() {
      await operation("Loading sample", async () => {
        const [room, poster] = await json<Asset[]>("/sample", { method: "POST" });
        rememberAssets([room, poster]);
        get().update({
          backgroundId: room.id, artworkId: poster.id,
          corners: [{ x: 0.407, y: 0.205 }, { x: 0.605, y: 0.205 },
            { x: 0.605, y: 0.651 }, { x: 0.407, y: 0.651 }],
          fit: "contain", frame: "black", calibration: null, wall: null,
        });
      });
    },
    save() { const draft = get().draft; if (draft) persist(draft); },
    async export() {
      const { draft, format } = get();
      if (!draft?.backgroundId || (!draft.artworkId && !draft.wall)) return;
      await operation("Exporting mockup", async () => {
        const response = await requestRender("format=" + format, draft);
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download = "mockup." + (format === "jpeg" ? "jpg" : format);
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      });
    },
  };
});
