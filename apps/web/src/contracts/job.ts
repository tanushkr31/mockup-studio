export interface Job {
  schemaVersion: 1;
  id: string;
  state:
    | "queued"
    | "running"
    | "pause_requested"
    | "paused"
    | "cancel_requested"
    | "cancelled"
    | "succeeded"
    | "failed"
    | "interrupted";
  stage: string;
  completedUnits: number;
  totalUnits: number | null;
}
