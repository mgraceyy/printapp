"use client";

import type { ColorMode, JobDetail, PaperSize } from "@printapp/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatPhp, formatStatus, statusBadgeClass } from "@/lib/format";

interface PrintDialogProps {
  job: JobDetail;
  open: boolean;
  onClose: () => void;
}

export function PrintDialog({ job, open, onClose }: PrintDialogProps) {
  const queryClient = useQueryClient();
  const [printerId, setPrinterId] = useState("");
  const [copies, setCopies] = useState(String(job.copies));
  const [colorMode, setColorMode] = useState<ColorMode>(job.colorMode);
  const [paperSize, setPaperSize] = useState<PaperSize>(job.paperSize);
  const [overridePayment, setOverridePayment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const appSettingsQuery = useQuery({
    queryKey: ["app-settings"],
    queryFn: api.getAppSettings,
    enabled: open,
  });

  const printersQuery = useQuery({
    queryKey: ["printers"],
    queryFn: api.getPrinters,
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      setCopies(String(job.copies));
      setColorMode(job.colorMode);
      setPaperSize(job.paperSize);
      setOverridePayment(false);
      setError(null);
      setSuccess(null);
    }
  }, [open, job]);

  useEffect(() => {
    const printers = printersQuery.data ?? [];
    if (!printerId && printers.length > 0) {
      const defaultPrinter = printers.find((p) => p.isDefault) ?? printers[0];
      setPrinterId(defaultPrinter.id);
    }
  }, [printersQuery.data, printerId]);

  const requirePayment = appSettingsQuery.data?.requirePaymentBeforePrint ?? true;
  const paymentBlocked =
    requirePayment && job.paymentStatus !== "PAID" && !overridePayment;

  const mutation = useMutation({
    mutationFn: () =>
      api.printJob(job.id, {
        printerId,
        copies: Number(copies),
        colorMode,
        paperSize,
        overridePayment: overridePayment || undefined,
      }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["job", job.id] });
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });

      if (result.job.status === "COMPLETED") {
        setSuccess("Print completed successfully.");
        setTimeout(() => onClose(), 1200);
        return;
      }

      if (result.message) setSuccess(result.message);
      if (result.job.status === "FAILED") setError(result.message ?? "Print failed.");
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    },
  });

  if (!open) return null;

  const selectClass =
    "w-full rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-white outline-none ring-violet-500 focus:ring-2 text-sm";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Print job</h2>
            <p className="mt-1 text-sm text-zinc-500">{job.filename}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm">
          <span className="text-zinc-500">Payment:</span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass(job.paymentStatus)}`}
          >
            {formatStatus(job.paymentStatus)}
          </span>
          {job.balance > 0 ? (
            <span className="text-zinc-500">· Balance {formatPhp(job.balance)}</span>
          ) : null}
        </div>

        {paymentBlocked ? (
          <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-400">
            Payment required before printing. Record a payment or enable override below.
          </div>
        ) : null}

        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!printerId) {
              setError("Select a printer first.");
              return;
            }
            mutation.mutate();
          }}
        >
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium text-zinc-400">Printer</span>
            <select
              className={selectClass}
              value={printerId}
              onChange={(event) => setPrinterId(event.target.value)}
              disabled={printersQuery.isLoading || (printersQuery.data?.length ?? 0) === 0}
            >
              {(printersQuery.data ?? []).map((printer) => (
                <option key={printer.id} value={printer.id}>
                  {printer.printerName}
                  {printer.state ? ` (${printer.state})` : ""}
                </option>
              ))}
            </select>
            {(printersQuery.data?.length ?? 0) === 0 ? (
              <span className="text-xs text-zinc-500">
                No printers found. Install PrintNode on your print PC first.
              </span>
            ) : null}
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-zinc-400">Copies</span>
              <input
                type="number"
                min="1"
                className={selectClass}
                value={copies}
                onChange={(event) => setCopies(event.target.value)}
              />
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-zinc-400">Color</span>
              <select
                className={selectClass}
                value={colorMode}
                onChange={(event) => setColorMode(event.target.value as ColorMode)}
              >
                <option value="BW">B&amp;W</option>
                <option value="COLOR">Color</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-zinc-400">Paper</span>
              <select
                className={selectClass}
                value={paperSize}
                onChange={(event) => setPaperSize(event.target.value as PaperSize)}
              >
                <option value="A4">A4</option>
                <option value="LETTER">Letter</option>
                <option value="PHOTO_4R">4R</option>
                <option value="PHOTO_5R">5R</option>
                <option value="PHOTO_A4">A4 Photo</option>
              </select>
            </label>
          </div>

          {requirePayment && job.paymentStatus !== "PAID" ? (
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                className="accent-violet-500"
                checked={overridePayment}
                onChange={(event) => setOverridePayment(event.target.checked)}
              />
              Override payment requirement
            </label>
          ) : null}

          {success ? <p className="text-sm text-emerald-400">{success}</p> : null}
          {error ? <p className="text-sm text-rose-400">{error}</p> : null}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={mutation.isPending || paymentBlocked || !printerId}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-60"
            >
              {mutation.isPending ? "Sending to printer..." : "Print"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
