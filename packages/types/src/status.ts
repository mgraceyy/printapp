type JobStatus =
  | "PENDING"
  | "PRINTING"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export const JOB_STATUS_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  PENDING: ["PRINTING", "CANCELLED", "FAILED"],
  PRINTING: ["COMPLETED", "FAILED", "PENDING"],
  COMPLETED: [],
  CANCELLED: [],
  FAILED: ["PENDING", "CANCELLED"],
};

export const ALL_JOB_STATUSES: JobStatus[] = [
  "PENDING",
  "PRINTING",
  "COMPLETED",
  "CANCELLED",
  "FAILED",
];

export function getAllowedNextStatuses(status: JobStatus): JobStatus[] {
  return JOB_STATUS_TRANSITIONS[status];
}