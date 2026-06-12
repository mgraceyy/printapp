"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { JobDetailForm } from "@/components/job-detail-form";
import { api } from "@/lib/api";

function JobDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const jobId = params.id;
  const openPrintOnLoad = searchParams.get("action") === "print";

  const jobQuery = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => api.getJob(jobId),
    enabled: Boolean(jobId),
    refetchInterval: (query) =>
      query.state.data?.status === "PRINTING" ? 10_000 : false,
    refetchIntervalInBackground: false,
  });

  const job = jobQuery.data;

  useEffect(() => {
    if (job && window.location.hash === "#preview") {
      document.getElementById("preview")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [job]);

  return (
    <AppShell
      title={job ? job.filename : "Job details"}
      subtitle={
        job
          ? `${job.customer.name} · ${job.pageCount} page${job.pageCount === 1 ? "" : "s"}`
          : "Review and manage a print job."
      }
      backHref="/"
    >
      {jobQuery.isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading job...
        </div>
      ) : null}

      {jobQuery.error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {(jobQuery.error as Error).message}
        </div>
      ) : null}

      {job ? <JobDetailForm job={job} openPrintOnLoad={openPrintOnLoad} /> : null}
    </AppShell>
  );
}

function JobDetailFallback() {
  return (
    <AppShell
      title="Job details"
      subtitle="Review and manage a print job."
      backHref="/"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
        Loading job...
      </div>
    </AppShell>
  );
}

export default function JobDetailPage() {
  return (
    <Suspense fallback={<JobDetailFallback />}>
      <JobDetailContent />
    </Suspense>
  );
}