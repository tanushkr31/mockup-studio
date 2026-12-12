export interface TemplateManifest {
  schemaVersion: 1;
  rendererMinVersion: 1 | 2;
  templateId: string;
  revision: number;
  title: string;
  /**
   * @maxItems 12
   */
  tags: string[];
  sourceNotes: string;
  exportFormat: "png" | "jpeg" | "webp";
  backgroundId: string;
  layout: Layout;
  /**
   * @minItems 1
   * @maxItems 27
   */
  assets: [TemplateAsset, ...TemplateAsset[]];
  preview: TemplatePreview;
}
export interface Layout {
  schemaVersion: 1;
  backgroundId: string | null;
  artworkId: string | null;
  layers?: {
    mask?: string | null;
    overlay?: string | null;
    opacity?: number;
    shadow?: boolean;
  };
  /**
   * @minItems 4
   * @maxItems 4
   */
  corners: [Point, Point, Point, Point];
  fit: "contain" | "cover";
  frame: "none" | "black" | "oak" | "white";
  calibration: null | {
    widthMm: number;
    heightMm: number;
  };
  wall?: PhysicalWall | null;
}
export interface Point {
  x: number;
  y: number;
}
export interface PhysicalWall {
  widthMm: number;
  heightMm: number;
  /**
   * @minItems 4
   * @maxItems 4
   */
  corners: [Point1, Point1, Point1, Point1];
  calibrated: boolean;
  minGapMm: number;
  allowOverlap: boolean;
  /**
   * @minItems 0
   * @maxItems 24
   */
  slots: WallSlot[];
  /**
   * @minItems 0
   * @maxItems 16
   */
  obstacles: WallObstacle[];
  /**
   * @minItems 0
   * @maxItems 12
   */
  splitGroups: SplitGroup[];
}
export interface Point1 {
  x: number;
  y: number;
}
export interface WallSlot {
  id: string;
  label: string;
  xMm: number;
  yMm: number;
  artworkWidthMm: number;
  artworkHeightMm: number;
  rotationDeg: number;
  frame: "none" | "black" | "oak" | "white";
  borderMm: number;
  fit: "contain" | "cover";
  artworkId: string | null;
  groupId: string | null;
}
export interface WallObstacle {
  id: string;
  label: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}
export interface SplitGroup {
  id: string;
  artworkId: string | null;
  gapPolicy: "skip-gaps" | "no-image-loss";
}
export interface TemplateAsset {
  id: string;
  name: string;
  width: number;
  height: number;
  format: "PNG" | "JPEG" | "WEBP";
  bytes: number;
}
export interface TemplatePreview {
  sha256: string;
  bytes: number;
}
