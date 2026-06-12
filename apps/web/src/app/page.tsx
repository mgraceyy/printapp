"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { AppSettingsPanel } from "@/components/app-settings-panel";
import { CreateJobForm } from "@/components/create-job-form";
import { PricingSettingsPanel } from "@/components/pricing-settings-panel";
import { PrintersPanel } from "@/components/printers-panel";
import { JobFilters, type JobFilterValues } from "@/components/job-filters";
import { JobQueue } from "@/components/job-queue";
import { MetricCard } from "@/components/metric-card";
import { PrintHistory } from "@/components/print-history";
import { api } from "@/lib/api";
import { formatPhp } from "@/lib/format";

const emptyFilters: JobFilterValues = {
  search: "",
  status: "",
  date: "",
};

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<JobFilterValues>(emptyFilters);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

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

  const pricingQuery = useQuery({
    queryKey: ["pricing"],
    queryFn: api.getPricing,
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
    onMutate: (jobId) => {
      setCancellingId(jobId);
    },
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
    <AppShell
      title="Printing dashboard"
      subtitle="Manage your print queue, payments, and jobs from phone, tablet, or desktop. Currency is PHP."
    >
      <p className="-mt-2 text-sm text-slate-600">
        Queue refreshes every 15 seconds.{" "}
        {pricingQuery.data
          ? `Current rates: B&W ${formatPhp(pricingQuery.data.bwPerPage)} / page, Color ${formatPhp(pricingQuery.data.colorPerPage)} / page.`
          : null}
      </p>

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          API connection failed: {errorMessage}. Make sure the API is running and
          DATABASE_URL is configured.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Pending" value={metrics?.pendingJobs ?? 0} />
        <MetricCard label="Printing" value={metrics?.printingJobs ?? 0} />
        <MetricCard label="Completed today" value={metrics?.completedToday ?? 0} />
        <MetricCard
          label="Revenue today"
          value={formatPhp(metrics?.revenueToday ?? 0)}
        />
      </section>

      <CreateJobForm />

      <div className="grid gap-6 lg:grid-cols-2">
        <PricingSettingsPanel />
        <AppSettingsPanel />
        <PrintersPanel />
      </div>

      <section className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-xl font-semibold text-slate-900">Queue</h2>
          <button
            type="button"
            onClick={() => {
              void metricsQuery.refetch();
              void jobsQuery.refetch();
            }}
            className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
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
            if (window.confirm(`Cancel job for ${job.customer.name}?`)) {
              cancelMutation.mutate(job.id);
            }
          }}
        />
      </section>

      <section className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Print history</h2>
            <p className="text-sm text-slate-500">
              Recently completed jobs with amount and finish time.
            </p>
          </div>
        </div>
        <PrintHistory jobs={recentHistory} isLoading={historyQuery.isLoading} />
      </section>
    </AppShell>
  );
}