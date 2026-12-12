import { create } from "zustand";
import { body, download, json, request, requestRender } from "./api";
import type { Asset } from "./contracts/asset";
import type { Layout, PhysicalWall, Point } from "./contracts/layout";
import type { components } from "./contracts/api";
import type { TemplateManifest } from "./contracts/template";

export type ExportFormat = "png" | "jpeg" | "webp";
type Source = "backgroundId" | "artworkId";
type Operation = { name: string; state: "running" | "succeeded" | "failed"; detail?: string };
export type TemplateSummary = components["schemas"]["TemplateSummary"];
export type TemplateMetadata = Pick<TemplateManifest, "title" | "tags" | "sourceNotes">;
type TemplateOrigin = Omit<TemplateSummary, "createdAt">;
type EditSnapshot = { draft: Layout; templateOrigin: TemplateOrigin | null; format: ExportFormat };
const templateHeader = "X-Mockup-Template-Revision";

type EditorState = {
  draft: Layout | null;
  assets: Asset[];
  past: EditSnapshot[];
  future: EditSnapshot[];
  templateOrigin: TemplateOrigin | null;
  operation: Operation | null;
  error: string;
  saveStatus: "idle" | "saving" | "saved" | "failed";
  format: ExportFormat;
  selectedSlot: string | null;
  selectSlot: (id: string | null) => void;
  assignArtwork: (artworkId: string | null) => void;
  setFormat: (format: ExportFormat) => void;
  load: () => Promise<void>;
  refreshAssets: () => Promise<void>;
  update: (patch: Partial<Layout>) => void;
  undo: () => void;
  redo: () => void;
  upload: (file: File, source?: Source) => Promise<void>;
  uploadFolder: (files: File[], limit?: number) => Promise<{ name: string; id: string }[] | undefined>;
  sample: () => Promise<void>;
  cancelImport: () => void;
  save: () => void;
  openTemplate: (template: TemplateSummary) => Promise<boolean>;
  saveTemplate: (metadata: TemplateMetadata, newRevision: boolean) => Promise<TemplateSummary | undefined>;
  export: () => Promise<void>;
};

let queuedSave = Promise.resolve();
let saveRevision = 0;
let uploadController: AbortController | undefined;

export const defaultCornerPlacement = {
  corners: [{ x: 0.407, y: 0.205 }, { x: 0.605, y: 0.205 },
    { x: 0.605, y: 0.651 }, { x: 0.407, y: 0.651 }] as Layout["corners"],
  fit: "contain", frame: "black", calibration: null,
} as const;

export function validCorners(points: Point[]) {
  return points.every((a, index) => {
    const b = points[(index + 1) % 4];
    const c = points[(index + 2) % 4];
    return Number.isFinite(a.x) && Number.isFinite(a.y) &&
      a.x >= 0 && a.x <= 1 && a.y >= 0 && a.y <= 1 &&
      (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0.000015;
  });
}

export function activeSlot(wall: PhysicalWall, id: string | null): PhysicalWall["slots"][number] | undefined {
  return wall.slots.find((slot) => slot.id === id) ?? wall.slots[0];
}

export const useEditor = create<EditorState>((set, get) => {
  function persist(draft: Layout) {
    const revision = ++saveRevision;
    const origin = get().templateOrigin;
    set({ saveStatus: "saving" });
    queuedSave = queuedSave.then(async () => {
      if (revision !== saveRevision) return;
      try {
        const options = body("PUT", draft);
        const headers = new Headers(options.headers);
        if (origin) headers.set(templateHeader, `${origin.templateId}:${origin.revision}`);
        await request("/draft", { ...options, headers });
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
    if (get().operation?.state === "running") return false;
    set({ error: "", operation: { name, state: "running" } });
    try {
      await action();
      set({ operation: { name, state: "succeeded" } });
      return true;
    } catch (value) {
      const detail = value instanceof Error ? value.message : String(value);
      if (value instanceof DOMException && value.name === "AbortError") {
        set({ operation: null });
      } else {
        set({ error: detail, operation: { name, state: "failed", detail } });
      }
      return false;
    }
  }
  function record(draft: Layout, templateOrigin = get().templateOrigin, format = get().format) {
    const state = get();
    const past = state.draft ? [...state.past.slice(-49), {
      draft: state.draft, templateOrigin: state.templateOrigin, format: state.format,
    }] : [];
    set({ draft, templateOrigin, format, past, future: [], error: "" });
    persist(draft);
  }
  return {
    draft: null, assets: [], past: [], future: [], operation: null, error: "", saveStatus: "idle",
    templateOrigin: null,
    format: "png",
    selectedSlot: null,
    selectSlot: (selectedSlot) => set({ selectedSlot }),
    assignArtwork(artworkId) {
      const { draft, selectedSlot, update } = get();
      const wall = draft?.wall;
      if (!wall) { update({ artworkId }); return; }
      const slot = activeSlot(wall, selectedSlot);
      if (!slot) return;
      if (slot.groupId) {
        update({ wall: { ...wall, splitGroups: wall.splitGroups.map((group) =>
          group.id === slot.groupId ? { ...group, artworkId } : group) } });
      } else {
        const slots = wall.slots.map((item) => item.id === slot.id ? { ...item, artworkId } : item);
        update({ wall: { ...wall, slots } });
      }
    },
    setFormat: (format) => set({ format }),
    async load() {
      if (get().draft) return;
      try {
        const [response, assets] = await Promise.all([request("/draft"), json<Asset[]>("/assets")]);
        const draft = await response.json() as Layout;
        const ref = response.headers.get(templateHeader)?.match(/^([a-f0-9]{32}):([1-9][0-9]{0,9})$/);
        const templateOrigin = ref ? await json<TemplateManifest>(`/templates/${ref[1]}/revisions/${ref[2]}`).catch(() => null) : null;
        rememberAssets(assets);
        if (!get().draft) set({ draft, templateOrigin, format: templateOrigin?.exportFormat ?? "png", error: "", saveStatus: "saved" });
      } catch (value) {
        set({ error: value instanceof Error ? value.message : String(value) });
      }
    },
    async refreshAssets() { rememberAssets(await json<Asset[]>("/assets")); },
    update(patch) {
      const { draft } = get();
      if (!draft) return;
      const next = { ...draft, ...patch };
      if (draft.backgroundId !== next.backgroundId) delete next.layers;
      if (next.wall && draft.backgroundId !== next.backgroundId) {
        next.wall = { ...next.wall, calibrated: false };
      }
      if (!validCorners(next.corners) || (next.wall && !validCorners(next.wall.corners))) {
        set({ error: "Keep the four corners in clockwise order without crossing the sides." });
        return;
      }
      if (JSON.stringify(draft) === JSON.stringify(next)) return;
      record(next);
    },
    undo() {
      const { draft, past, future, templateOrigin, format } = get();
      if (!draft || !past.length) return;
      const previous = past[past.length - 1];
      set({ ...previous, past: past.slice(0, -1), future: [{ draft, templateOrigin, format }, ...future], error: "" });
      persist(previous.draft);
    },
    redo() {
      const { draft, past, future, templateOrigin, format } = get();
      if (!draft || !future.length) return;
      const [next, ...rest] = future;
      set({ ...next, past: [...past, { draft, templateOrigin, format }], future: rest, error: "" });
      persist(next.draft);
    },
    async uploadFolder(files, limit = 2000) {
      const imported: { name: string; id: string }[] = [];
      const complete = await operation("Importing folder", async () => {
        const images = files.filter(file => /\.(png|jpe?g|webp)$/i.test(file.name));
        if (!images.length || images.length > 2000) throw Error("Choose a folder containing 1 to 2,000 PNG, JPEG or WebP images.");
        if (images.length > limit) throw Error("Limit each batch to 2,000 outputs.");
        const controller = new AbortController();
        uploadController = controller;
        try {
          for (const [index, file] of images.entries()) {
            controller.signal.throwIfAborted();
            set({ operation: { name: "Importing folder", state: "running", detail: index + " of " + images.length + " imported" } });
            if (file.size > 24 * 1024 * 1024) throw Error(file.name + " exceeds 24 MiB.");
            const asset = await json<Asset>("/assets", { method: "POST", body: file, signal: controller.signal,
              headers: { "x-asset-name": encodeURIComponent(file.name) } });
            rememberAssets([asset]);
            imported.push({ name: file.name, id: asset.id });
          }
        } finally { uploadController = undefined; }
      });
      return complete ? imported : undefined;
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
          ...defaultCornerPlacement, wall: null,
        });
      });
    },
    save() { const draft = get().draft; if (draft) persist(draft); },
    async openTemplate(template) {
      return operation("Opening template", async () => {
        const path = `/templates/${template.templateId}/revisions/${template.revision}`;
        const [manifest, assets] = await Promise.all([json<TemplateManifest>(path), json<Asset[]>("/assets")]);
        rememberAssets(assets);
        record(manifest.layout, template, manifest.exportFormat);
        set({ selectedSlot: null });
      });
    },
    async saveTemplate(metadata, newRevision) {
      const { draft, format, templateOrigin } = get();
      if (!draft?.backgroundId || (newRevision && !templateOrigin)) return;
      let saved: TemplateSummary | undefined;
      await operation("Saving template", async () => {
        const path = newRevision ? `/templates/${templateOrigin!.templateId}/revisions` : "/templates";
        saved = await json<TemplateSummary>(path, body("POST", { ...metadata, layout: draft, exportFormat: format }));
        set({ templateOrigin: saved });
        const current = get().draft;
        if (current) persist(current);
      });
      return saved;
    },
    async export() {
      const { draft, format } = get();
      if (!draft?.backgroundId || !(draft.wall ? draft.wall.slots.length : draft.artworkId)) return;
      await operation("Exporting mockup", async () => {
        const response = await requestRender("format=" + format, draft);
        await download(response, "mockup." + (format === "jpeg" ? "jpg" : format));
      });
    },
  };
});
