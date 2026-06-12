"use client";

import type { JobSummary } from "@printapp/types";
import Link from "next/link";
import { formatDate, formatPhp, formatStatus, statusBadgeClass } from "@/lib/format";

interface PrintHistoryProps {
  jobs: JobSummary[];
  isLoading?: boolean;
}

export function PrintHistory({ jobs, isLoading }: PrintHistoryProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-center text-sm text-zinc-500">
        Loading print history...
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-700 p-8 text-center">
        <p className="font-medium text-zinc-400">No completed jobs yet</p>
        <p className="mt-2 text-sm text-zinc-600">Finished print jobs will appear here.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
      <ul className="divide-y divide-zinc-800">
        {jobs.map((job) => (
          <li
            key={job.id}
            className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <Link
                href={`/jobs/${job.id}`}
                className="font-medium text-white transition hover:text-violet-400"
              >
                {job.customer.name}
              </Link>
              <p className="text-sm text-zinc-500">{job.filename}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass(job.status)}`}
              >
                {formatStatus(job.status)}
              </span>
              <span className="font-medium text-white">{formatPhp(job.totalAmount)}</span>
              <span className="text-zinc-500">
                {job.printedAt ? formatDate(job.printedAt) : formatDate(job.updatedAt)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
