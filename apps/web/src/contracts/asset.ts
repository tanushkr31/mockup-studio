export interface Asset {
  schemaVersion: 1;
  id: string;
  name: string;
  width: number;
  height: number;
  format: "PNG" | "JPEG" | "WEBP";
  bytes: number;
}
