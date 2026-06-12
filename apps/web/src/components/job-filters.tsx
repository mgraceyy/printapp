"use client";

import { ALL_JOB_STATUSES } from "@printapp/types";
import { formatStatus } from "@/lib/format";

export interface JobFilterValues {
  search: string;
  status: string;
  date: string;
}

interface JobFiltersProps {
  values: JobFilterValues;
  onChange: (values: JobFilterValues) => void;
}

export function JobFilters({ values, onChange }: JobFiltersProps) {
  return (
    <div className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 md:grid-cols-[1.4fr_0.8fr_0.8fr_auto] md:items-end">
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-zinc-400">Search</span>
        <input
          className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 outline-none ring-violet-500 focus:ring-2"
          placeholder="Customer or filename"
          value={values.search}
          onChange={(event) => onChange({ ...values, search: event.target.value })}
        />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-zinc-400">Status</span>
        <select
          className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none ring-violet-500 focus:ring-2"
          value={values.status}
          onChange={(event) => onChange({ ...values, status: event.target.value })}
        >
          <option value="">All statuses</option>
          {ALL_JOB_STATUSES.map((status) => (
            <option key={status} value={status}>
              {formatStatus(status)}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium text-zinc-400">Date received</span>
        <input
          type="date"
          className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none ring-violet-500 focus:ring-2"
          value={values.date}
          onChange={(event) => onChange({ ...values, date: event.target.value })}
        />
      </label>
      <button
        type="button"
        onClick={() => onChange({ search: "", status: "", date: "" })}
        className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700"
      >
        Clear
      </button>
    </div>
  );
}
