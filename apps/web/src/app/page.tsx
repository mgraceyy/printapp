"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CreateJobForm } from "@/components/create-job-form";
import { PricingSettingsPanel } from "@/components/pricing-settings-panel";
import { PrintersPanel } from "@/components/printers-panel";
import { JobFilters, type JobFilterValues } from "@/components/job-filters";
import { JobQueue } from "@/components/job-queue";
import { MetricCard } from "@/components/metric-card";
import { PrintHistory } from "@/components/print-history";
import { api } from "@/lib/api";
import { formatPhp } from "@/lib/format";

const emptyFilters: JobFilterValues = { search: "", status: "", date: "" };

export default function HomePage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<JobFilterValues>(emptyFilters);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"pricing" | "printers">("pricing");

  const queryFilters = useMemo(
    () => ({
      search: filters.search.trim() || undefined,
      status: filters.status || undefined,
      date: filters.date || undefined,
    }),
    [filters],
  );

  const refreshIntervalMs = 15_000;

  const metricsQuery = useQuery({
    queryKey: ["metrics"],
    queryFn: api.getMetrics,
    refetchInterval: refreshIntervalMs,
    refetchIntervalInBackground: false,
  });

  const jobsQuery = useQuery({
    queryKey: ["jobs", queryFilters],
    queryFn: () => api.getJobs(queryFilters),
    refetchInterval: refreshIntervalMs,
    refetchIntervalInBackground: false,
  });

  const historyQuery = useQuery({
    queryKey: ["jobs", "completed-history"],
    queryFn: () => api.getJobs({ status: "COMPLETED" }),
    refetchInterval: refreshIntervalMs,
    refetchIntervalInBackground: false,
  });

  const recentHistory = (historyQuery.data ?? []).slice(0, 8);

  const cancelMutation = useMutation({
    mutationFn: (jobId: string) => api.updateJob(jobId, { status: "CANCELLED" }),
    onMutate: (jobId) => setCancellingId(jobId),
    onSettled: async () => {
      setCancellingId(null);
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });
    },
  });

  const metrics = metricsQuery.data;
  const errorMessage =
    (metricsQuery.error as Error | undefined)?.message ??
    (jobsQuery.error as Error | undefined)?.message;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      <header className="rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-violet-400">
              PrintShop
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white md:text-3xl">
              Print Queue
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700"
          >
            <span className="mr-1.5">⚙</span>Settings
          </button>
        </div>
      </header>

      {/* Settings modal */}
      {settingsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <h2 className="text-lg font-semibold text-white">Settings</h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-1 border-b border-zinc-800 px-5 pt-3 pb-0">
              {(["pricing", "printers"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSettingsTab(tab)}
                  className={`px-4 py-2 text-sm font-medium transition border-b-2 -mb-px ${
                    settingsTab === tab
                      ? "border-violet-500 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {tab === "pricing" ? "Pricing" : "Printers"}
                </button>
              ))}
            </div>
            <div className="p-5">
              {settingsTab === "pricing" ? <PricingSettingsPanel /> : <PrintersPanel />}
            </div>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
          API connection failed: {errorMessage}. Make sure the API is running.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Pending" value={metrics?.pendingJobs ?? 0} />
        <MetricCard label="Completed today" value={metrics?.completedToday ?? 0} />
        <MetricCard label="Revenue today" value={formatPhp(metrics?.revenueToday ?? 0)} />
      </section>

      <CreateJobForm
        onSuccess={() => {
          void queryClient.invalidateQueries({ queryKey: ["jobs"] });
          void queryClient.invalidateQueries({ queryKey: ["metrics"] });
        }}
      />

      <section className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-xl font-semibold text-white">Queue</h2>
          <button
            type="button"
            onClick={() => {
              void metricsQuery.refetch();
              void jobsQuery.refetch();
            }}
            className="w-fit rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-sm text-zinc-300 transition hover:bg-zinc-700"
          >
            Refresh
          </button>
        </div>
        <JobFilters values={filters} onChange={setFilters} />
        <JobQueue
          jobs={jobsQuery.data ?? []}
          isLoading={jobsQuery.isLoading}
          cancellingId={cancellingId}
          onCancel={(job) => {
            if (window.confirm(`Cancel this job?`)) {
              cancelMutation.mutate(job.id);
            }
          }}
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Print history</h2>
          <p className="text-sm text-zinc-500">Recently completed jobs.</p>
        </div>
        <PrintHistory jobs={recentHistory} isLoading={historyQuery.isLoading} />
      </section>
    </main>
  );
}
