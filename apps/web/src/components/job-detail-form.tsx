"use client";

import {
  getAllowedNextStatuses,
  type ColorMode,
  type JobDetail,
  type JobStatus,
  type PaperSize,
  type UpdateJobInput,
} from "@printapp/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { FilePreview } from "@/components/file-preview";
import { PaymentHistory } from "@/components/payment-history";
import { PaymentModal } from "@/components/payment-modal";
import { PrintDialog } from "@/components/print-dialog";
import { api } from "@/lib/api";
import { formatDate, formatPhp, formatStatus, statusBadgeClass } from "@/lib/format";

interface JobDetailFormProps {
  job: JobDetail;
  openPrintOnLoad?: boolean;
}

function toFormState(job: JobDetail) {
  return {
    status: job.status,
    copies: String(job.copies),
    colorMode: job.colorMode,
    paperSize: job.paperSize,
    discount: String(job.discount),
    totalAmount: String(job.totalAmount),
    overrideReason: job.overrideReason ?? "",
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

  const allowedStatuses = useMemo(
    () => [job.status, ...getAllowedNextStatuses(job.status)],
    [job.status],
  );

  const pricingChanged =
    Number(form.discount) !== job.discount ||
    Number(form.totalAmount) !== job.totalAmount;

  const saveMutation = useMutation({
    mutationFn: (body: UpdateJobInput) => api.updateJob(job.id, body),
    onSuccess: async (updated) => {
      setMessage("Job updated successfully.");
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
    if (pricingChanged && !form.overrideReason.trim()) {
      setError("A reason is required when overriding the price.");
      return;
    }

    const body: UpdateJobInput = {
      status: form.status as JobStatus,
      copies: Number(form.copies),
      colorMode: form.colorMode as ColorMode,
      paperSize: form.paperSize as PaperSize,
      discount: Number(form.discount),
      totalAmount: Number(form.totalAmount),
      operatorNotes: form.operatorNotes || undefined,
    };

    if (pricingChanged) {
      body.overrideReason = form.overrideReason.trim();
    }

    saveMutation.mutate(body);
  }

  function quickStatus(nextStatus: JobStatus) {
    saveMutation.mutate({ status: nextStatus });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Customer</h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${statusBadgeClass(job.status)}`}
            >
              {formatStatus(job.status)}
            </span>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-slate-900">{job.customer.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Facebook ID</dt>
              <dd className="font-medium text-slate-900">
                {job.customer.facebookPsid ?? "Not linked"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Filename</dt>
              <dd className="font-medium text-slate-900">{job.filename}</dd>
            </div>
            <div>
              <dt className="text-slate-500">File type</dt>
              <dd className="font-medium text-slate-900">{job.fileType}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Pages</dt>
              <dd className="font-medium text-slate-900">{job.pageCount}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Received</dt>
              <dd className="font-medium text-slate-900">
                {formatDate(job.createdAt)}
              </dd>
            </div>
            {job.printerUsed ? (
              <div>
                <dt className="text-slate-500">Printer used</dt>
                <dd className="font-medium text-slate-900">{job.printerUsed}</dd>
              </div>
            ) : null}
            {job.printedAt ? (
              <div>
                <dt className="text-slate-500">Printed at</dt>
                <dd className="font-medium text-slate-900">
                  {formatDate(job.printedAt)}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <FilePreview job={job} />

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Print settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-slate-700">Copies</span>
              <input
                type="number"
                min="1"
                className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                value={form.copies}
                onChange={(event) =>
                  setForm((current) => ({ ...current, copies: event.target.value }))
                }
              />
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-slate-700">Color mode</span>
              <select
                className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                value={form.colorMode}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    colorMode: event.target.value as ColorMode,
                  }))
                }
              >
                <option value="BW">Black &amp; white</option>
                <option value="COLOR">Color</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-slate-700">Paper size</span>
              <select
                className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                value={form.paperSize}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    paperSize: event.target.value as PaperSize,
                  }))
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
              <span className="font-medium text-slate-700">Operator notes</span>
              <textarea
                rows={3}
                className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                value={form.operatorNotes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    operatorNotes: event.target.value,
                  }))
                }
              />
            </label>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Pricing</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="font-medium text-slate-900">{formatPhp(job.subtotal)}</dd>
            </div>
            <label className="grid gap-1.5">
              <span className="text-slate-500">Discount</span>
              <input
                type="number"
                min="0"
                step="0.01"
                className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                value={form.discount}
                onChange={(event) =>
                  setForm((current) => ({ ...current, discount: event.target.value }))
                }
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-slate-500">Total amount</span>
              <input
                type="number"
                min="0"
                step="0.01"
                className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                value={form.totalAmount}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    totalAmount: event.target.value,
                  }))
                }
              />
            </label>
            {pricingChanged ? (
              <label className="grid gap-1.5">
                <span className="text-slate-500">Override reason</span>
                <input
                  className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
                  placeholder="Why is the price being changed?"
                  value={form.overrideReason}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      overrideReason: event.target.value,
                    }))
                  }
                />
              </label>
            ) : null}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Payment</h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass(job.paymentStatus)}`}
            >
              {formatStatus(job.paymentStatus)}
            </span>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Total</dt>
              <dd className="font-medium text-slate-900">
                {formatPhp(job.totalAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Amount paid</dt>
              <dd className="font-medium text-slate-900">
                {formatPhp(job.amountPaid)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Balance</dt>
              <dd className="font-medium text-slate-900">{formatPhp(job.balance)}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {job.paymentStatus !== "PAID" ? (
              <button
                type="button"
                onClick={() => setPaymentOpen(true)}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
              >
                Record payment
              </button>
            ) : null}
            {job.status !== "COMPLETED" && job.status !== "CANCELLED" ? (
              <button
                type="button"
                onClick={() => setPrintOpen(true)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {refreshPrintStatusMutation.isPending
                    ? "Checking..."
                    : "Check print status"}
                </button>
                <button
                  type="button"
                  onClick={() => completePrintMutation.mutate()}
                  disabled={completePrintMutation.isPending}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-60"
                >
                  {completePrintMutation.isPending
                    ? "Saving..."
                    : "Mark completed"}
                </button>
              </>
            ) : null}
          </div>
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-slate-900">Payment history</h3>
            <div className="mt-3">
              <PaymentHistory jobId={job.id} />
            </div>
          </div>
        </div>

        <PaymentModal
          job={job}
          open={paymentOpen}
          onClose={() => setPaymentOpen(false)}
        />
        <PrintDialog job={job} open={printOpen} onClose={() => setPrintOpen(false)} />

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Status</h2>
          <label className="mt-4 grid gap-1.5 text-sm">
            <span className="font-medium text-slate-700">Current status</span>
            <select
              className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as JobStatus,
                }))
              }
            >
              {allowedStatuses.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-4 flex flex-wrap gap-2">
            {getAllowedNextStatuses(job.status).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => quickStatus(status)}
                disabled={saveMutation.isPending}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Mark {formatStatus(status)}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {saveMutation.isPending ? "Saving..." : "Save changes"}
            </button>
            {job.status !== "CANCELLED" && job.status !== "COMPLETED" ? (
              <button
                type="button"
                onClick={() => quickStatus("CANCELLED")}
                disabled={saveMutation.isPending}
                className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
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
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete job"}
            </button>
          </div>
          {message ? <p className="mt-3 text-sm text-emerald-700">{message}</p> : null}
          {error ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}
        </div>
      </section>
    </div>
  );
}