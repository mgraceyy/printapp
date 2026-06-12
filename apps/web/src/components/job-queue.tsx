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

export function JobQueue({
  jobs,
  isLoading,
  onCancel,
  cancellingId,
}: JobQueueProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
        Loading queue...
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
        <p className="text-lg font-medium text-slate-700">No print jobs found</p>
        <p className="mt-2 text-sm text-slate-500">
          Try changing your filters or create a test job.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="hidden grid-cols-[1.2fr_1.1fr_0.8fr_0.7fr_0.9fr_0.8fr] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:grid">
        <span>Customer</span>
        <span>Filename</span>
        <span>Status</span>
        <span>Amount</span>
        <span>Received</span>
        <span>Actions</span>
      </div>
      <ul className="divide-y divide-slate-100">
        {jobs.map((job) => (
          <li
            key={job.id}
            className="grid gap-3 px-5 py-4 lg:grid-cols-[1.2fr_1.1fr_0.8fr_0.7fr_0.9fr_0.8fr] lg:items-center"
          >
            <div>
              <Link
                href={`/jobs/${job.id}`}
                className="font-medium text-slate-900 transition hover:text-blue-700"
              >
                {job.customer.name}
              </Link>
              <p className="text-xs text-slate-500 lg:hidden">{job.filename}</p>
            </div>
            <Link
              href={`/jobs/${job.id}`}
              className="truncate text-sm text-slate-700 transition hover:text-blue-700"
            >
              {job.filename}
            </Link>
            <span
              className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass(job.status)}`}
            >
              {formatStatus(job.status)}
            </span>
            <p className="text-sm font-medium text-slate-900">
              {formatPhp(job.totalAmount)}
            </p>
            <p className="text-sm text-slate-500">{formatDate(job.createdAt)}</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/jobs/${job.id}#preview`}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Preview
              </Link>
              {job.status !== "CANCELLED" && job.status !== "COMPLETED" ? (
                <Link
                  href={`/jobs/${job.id}?action=print`}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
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
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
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