"use client";

import {
  type ColorMode,
  type JobDetail,
  type PaperSize,
  type UpdateJobInput,
} from "@printapp/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { FilePreview } from "@/components/file-preview";
import { PaymentModal } from "@/components/payment-modal";
import { PrintDialog } from "@/components/print-dialog";
import { api } from "@/lib/api";
import { formatPhp, formatStatus, statusBadgeClass } from "@/lib/format";

interface JobDetailFormProps {
  job: JobDetail;
  openPrintOnLoad?: boolean;
}

function toFormState(job: JobDetail) {
  return {
    copies: String(job.copies),
    colorMode: job.colorMode,
    paperSize: job.paperSize,
    operatorNotes: job.operatorNotes ?? "",
  };
}

export function JobDetailForm({ job, openPrintOnLoad = false }: JobDetailFormProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(toFormState(job));
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  useEffect(() => {
    setForm(toFormState(job));
  }, [job]);

  useEffect(() => {
    if (openPrintOnLoad && job.status !== "COMPLETED" && job.status !== "CANCELLED") {
      setPrintOpen(true);
    }
  }, [openPrintOnLoad, job.status]);

  const saveMutation = useMutation({
    mutationFn: (body: UpdateJobInput) => api.updateJob(job.id, body),
    onSuccess: async (updated) => {
      setMessage("Job updated.");
      setError(null);
      setForm(toFormState(updated));
      await queryClient.invalidateQueries({ queryKey: ["job", job.id] });
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });
    },
    onError: (mutationError: Error) => {
      setMessage(null);
      setError(mutationError.message);
    },
  });

  const completePrintMutation = useMutation({
    mutationFn: () => api.completePrintJob(job.id),
    onSuccess: async () => {
      setMessage("Job marked as completed.");
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["job", job.id] });
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    },
  });

  const refreshPrintStatusMutation = useMutation({
    mutationFn: () => api.getPrintStatus(job.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["job", job.id] });
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      setMessage("Print status refreshed.");
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteJob(job.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });
      window.location.href = "/";
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    },
  });

  function handleSave() {
    saveMutation.mutate({
      copies: Number(form.copies),
      colorMode: form.colorMode as ColorMode,
      paperSize: form.paperSize as PaperSize,
      operatorNotes: form.operatorNotes || undefined,
    });
  }

  function handleCancel() {
    saveMutation.mutate({ status: "CANCELLED" });
  }

  const inputClass =
    "rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none ring-violet-500 focus:ring-2 text-sm";
  const cardClass = "rounded-2xl border border-zinc-800 bg-zinc-900 p-5";

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      {/* ── Left column ── */}
      <section className="space-y-6">
        <FilePreview job={job} />
      </section>

      {/* ── Right column ── */}
      <section className="space-y-6">
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Payment</h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass(job.paymentStatus)}`}
            >
              {formatStatus(job.paymentStatus)}
            </span>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Pages</dt>
              <dd className="font-medium text-white">{job.pageCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Color</dt>
              <dd className={`font-medium ${job.colorMode === "COLOR" ? "text-indigo-400" : "text-zinc-300"}`}>
                {job.colorMode === "COLOR" ? "Color" : "Black & White"}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Subtotal</dt>
              <dd className="font-medium text-white">{formatPhp(job.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Total</dt>
              <dd className="font-medium text-white">{formatPhp(job.totalAmount)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            {job.paymentStatus !== "PAID" ? (
              <button
                type="button"
                onClick={() => setPaymentOpen(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
              >
                Record payment
              </button>
            ) : null}
            {job.status !== "COMPLETED" && job.status !== "CANCELLED" ? (
              <button
                type="button"
                onClick={() => setPrintOpen(true)}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
              >
                Print
              </button>
            ) : null}
            {job.status === "PRINTING" ? (
              <>
                <button
                  type="button"
                  onClick={() => refreshPrintStatusMutation.mutate()}
                  disabled={refreshPrintStatusMutation.isPending}
                  className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-60"
                >
                  {refreshPrintStatusMutation.isPending ? "Checking..." : "Check status"}
                </button>
                <button
                  type="button"
                  onClick={() => completePrintMutation.mutate()}
                  disabled={completePrintMutation.isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  {completePrintMutation.isPending ? "Saving..." : "Mark completed"}
                </button>
              </>
            ) : null}
          </div>

        </div>

        <PaymentModal job={job} open={paymentOpen} onClose={() => setPaymentOpen(false)} />
        <PrintDialog job={job} open={printOpen} onClose={() => setPrintOpen(false)} />

        <div className={cardClass}>
          <h2 className="text-lg font-semibold text-white">Print settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-zinc-400">Copies</span>
              <input
                type="number"
                min="1"
                className={inputClass}
                value={form.copies}
                onChange={(e) => setForm((s) => ({ ...s, copies: e.target.value }))}
              />
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-zinc-400">Color mode</span>
              <select
                className={inputClass}
                value={form.colorMode}
                onChange={(e) =>
                  setForm((s) => ({ ...s, colorMode: e.target.value as ColorMode }))
                }
              >
                <option value="BW">Black &amp; white</option>
                <option value="COLOR">Color</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-zinc-400">Paper size</span>
              <select
                className={inputClass}
                value={form.paperSize}
                onChange={(e) =>
                  setForm((s) => ({ ...s, paperSize: e.target.value as PaperSize }))
                }
              >
                <option value="A4">A4</option>
                <option value="LETTER">Letter</option>
                <option value="PHOTO_4R">4R Photo</option>
                <option value="PHOTO_5R">5R Photo</option>
                <option value="PHOTO_A4">A4 Photo</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-zinc-400">Operator notes</span>
              <textarea
                rows={3}
                className={inputClass}
                value={form.operatorNotes}
                onChange={(e) => setForm((s) => ({ ...s, operatorNotes: e.target.value }))}
              />
            </label>
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              {saveMutation.isPending ? "Saving..." : "Save changes"}
            </button>
            {job.status !== "CANCELLED" && job.status !== "COMPLETED" ? (
              <button
                type="button"
                onClick={handleCancel}
                disabled={saveMutation.isPending}
                className="rounded-xl border border-rose-500/30 px-4 py-2 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-60"
              >
                Cancel job
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Delete this job permanently?")) {
                  deleteMutation.mutate();
                }
              }}
              disabled={deleteMutation.isPending}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-400 transition hover:bg-zinc-800 disabled:opacity-60"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete job"}
            </button>
          </div>
          {message ? <p className="mt-3 text-sm text-emerald-400">{message}</p> : null}
          {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
        </div>
      </section>
    </div>
  );
}
