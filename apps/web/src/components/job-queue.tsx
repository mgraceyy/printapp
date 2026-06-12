"use client";

import type { JobSummary } from "@printapp/types";
import Link from "next/link";
import { formatDate, formatPhp, formatStatus, statusBadgeClass } from "@/lib/format";

interface JobQueueProps {
  jobs: JobSummary[];
  isLoading?: boolean;
  onCancel?: (job: JobSummary) => void;
  cancellingId?: string | null;
}

export function JobQueue({ jobs, isLoading, onCancel, cancellingId }: JobQueueProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-zinc-500">
        Loading queue...
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-700 p-10 text-center">
        <p className="text-lg font-medium text-zinc-400">No print jobs found</p>
        <p className="mt-2 text-sm text-zinc-600">
          Try changing your filters or wait for customers to upload.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
      <div className="hidden grid-cols-[1.2fr_1.1fr_0.8fr_0.7fr_0.9fr_0.8fr] gap-4 border-b border-zinc-800 bg-zinc-950/50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-500 lg:grid">
        <span>Customer</span>
        <span>Filename</span>
        <span>Status</span>
        <span>Amount</span>
        <span>Received</span>
        <span>Actions</span>
      </div>
      <ul className="divide-y divide-zinc-800">
        {jobs.map((job) => (
          <li
            key={job.id}
            className="grid gap-3 px-5 py-4 lg:grid-cols-[1.2fr_1.1fr_0.8fr_0.7fr_0.9fr_0.8fr] lg:items-center"
          >
            <div>
              <Link
                href={`/jobs/${job.id}`}
                className="font-medium text-white transition hover:text-violet-400"
              >
                {job.customer.name}
              </Link>
              <p className="text-xs text-zinc-500 lg:hidden">{job.filename}</p>
            </div>
            <Link
              href={`/jobs/${job.id}`}
              className="truncate text-sm text-zinc-300 transition hover:text-violet-400"
            >
              {job.filename}
            </Link>
            <span
              className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass(job.status)}`}
            >
              {formatStatus(job.status)}
            </span>
            <p className="text-sm font-medium text-white">{formatPhp(job.totalAmount)}</p>
            <p className="text-sm text-zinc-500">{formatDate(job.createdAt)}</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/jobs/${job.id}#preview`}
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800"
              >
                Preview
              </Link>
              {job.status !== "CANCELLED" && job.status !== "COMPLETED" ? (
                <Link
                  href={`/jobs/${job.id}?action=print`}
                  className="rounded-lg border border-violet-500/40 px-3 py-1.5 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10"
                >
                  Print
                </Link>
              ) : null}
              {onCancel &&
              job.status !== "CANCELLED" &&
              job.status !== "COMPLETED" ? (
                <button
                  type="button"
                  disabled={cancellingId === job.id}
                  onClick={() => onCancel(job)}
                  className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-60"
                >
                  {cancellingId === job.id ? "Cancelling..." : "Cancel"}
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
