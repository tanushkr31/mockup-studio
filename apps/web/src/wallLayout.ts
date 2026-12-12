import { useQuery } from "@tanstack/react-query";
import { body, json } from "./api";
import type { components } from "./contracts/api";
import type { Layout, PhysicalWall, Point, WallSlot } from "./contracts/layout";
import { useEditor } from "./editorState";

export const paperSizes = {
  A5: [148, 210], A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841],
  '12 × 18 in': [304.8, 457.2], '12 × 24 in': [304.8, 609.6],
} as const;

export const presets = {
  single: "Single A3",
  independent: "Three independent A3",
  triptych: "A3 triptych",
  mixed: "Four A5 + one A3",
  custom: "Custom layout",
} as const;
export type Preset = keyof typeof presets;

// Invert the unit-square-to-wall homography used by the renderer at the grab point.
export function wallPoint(wall: PhysicalWall, point: Point): Point | null {
  const [a, b, c, d] = wall.corners;
  const bx = b.x - c.x, by = b.y - c.y;
  const dx = d.x - c.x, dy = d.y - c.y;
  const sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y;
  const det = bx * dy - by * dx;
  if (Math.abs(det) < 1e-12) return null;
  const g = (sx * dy - sy * dx) / det, h = (bx * sy - by * sx) / det;
  const ux = b.x - a.x + g * (b.x - point.x), uy = b.y - a.y + g * (b.y - point.y);
  const vx = d.x - a.x + h * (d.x - point.x), vy = d.y - a.y + h * (d.y - point.y);
  const divisor = ux * vy - uy * vx;
  if (Math.abs(divisor) < 1e-12) return null;
  const x = point.x - a.x, y = point.y - a.y;
  return { x: wall.widthMm * (x * vy - y * vx) / divisor,
    y: wall.heightMm * (ux * y - uy * x) / divisor };
}

export const defaultSlotSettings = { rotationDeg: 0, frame: "none", borderMm: 12, fit: "contain" } as const;

export function outerSize(slot: WallSlot) {
  const border = slot.frame === "none" ? 0 : slot.borderMm;
  return { width: slot.artworkWidthMm + 2 * border, height: slot.artworkHeightMm + 2 * border };
}

export function makeWall(preset: Preset, draft: Layout): PhysicalWall {
  const wall: Omit<PhysicalWall, "slots"> = draft.wall ?? {
    widthMm: 1600, heightMm: 1000, calibrated: false,
    corners: [{ x: .16, y: .12 }, { x: .84, y: .12 }, { x: .84, y: .67 }, { x: .16, y: .67 }],
    minGapMm: 0, allowOverlap: false, obstacles: [], splitGroups: [],
  };
  const gap = 30;
  const [a3w, a3h] = paperSizes.A3;
  const [a5w, a5h] = paperSizes.A5;
  const group = preset === "triptych" ? {
    id: crypto.randomUUID(), artworkId: draft.artworkId, gapPolicy: "skip-gaps" as const,
  } : null;
  const slot = (index: number, xMm: number, yMm: number, artworkWidthMm: number,
                artworkHeightMm: number): WallSlot => ({
    id: crypto.randomUUID(), label: `Slot ${index + 1}`, xMm, yMm, artworkWidthMm, artworkHeightMm,
    ...defaultSlotSettings,
    artworkId: group ? null : draft.artworkId, groupId: group?.id ?? null,
  });
  const left = (span: number) => Math.max(0, (wall.widthMm - span) / 2);
  const top = (span: number) => Math.max(0, (wall.heightMm - span) / 2);
  let slots: WallSlot[];
  if (preset === "independent" || preset === "triptych") {
    slots = Array.from({ length: 3 }, (_, i) =>
      slot(i, left(3 * a3w + 2 * gap) + i * (a3w + gap), top(a3h), a3w, a3h));
  } else if (preset === "mixed") {
    const x = left(2 * a5w + a3w + 2 * gap);
    const y = top(2 * a5h + gap);
    const right = x + a5w + a3w + 2 * gap;
    slots = [slot(0, x, y, a5w, a5h), slot(1, x, y + a5h + gap, a5w, a5h),
      slot(2, x + a5w + gap, top(a3h), a3w, a3h), slot(3, right, y, a5w, a5h),
      slot(4, right, y + a5h + gap, a5w, a5h)];
  } else {
    const [width, height] = preset === "single" ? paperSizes.A3 : [300, 400];
    slots = [slot(0, left(width), top(height), width, height)];
  }
  return { ...wall, minGapMm: slots.length > 1 ? gap : 0, allowOverlap: false,
    slots, splitGroups: group ? [group] : [] };
}

export function useWallInspection() {
  const wall = useEditor((state) => state.draft?.wall);
  return useQuery({
    queryKey: ["wall-inspection", wall], enabled: Boolean(wall), gcTime: 0, retry: false,
    queryFn: ({ signal }) => json<components["schemas"]["WallInspection"]>("/layout/check",
      body("POST", { ...useEditor.getState().draft, wall }, signal)),
  });
}

