"use client";

import type { JobDetail, PaymentMethod } from "@printapp/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatPaymentMethod, formatPhp } from "@/lib/format";

const PAYMENT_METHODS: PaymentMethod[] = [
  "CASH",
  "GCASH",
  "MAYA",
  "BANK_TRANSFER",
  "OTHER",
];

interface PaymentModalProps {
  job: JobDetail;
  open: boolean;
  onClose: () => void;
}

export function PaymentModal({ job, open, onClose }: PaymentModalProps) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAmount(job.balance > 0 ? String(job.balance) : String(job.totalAmount));
      setMethod("CASH");
      setReferenceNumber("");
      setNotes("");
      setError(null);
    }
  }, [open, job.balance, job.totalAmount]);

  const mutation = useMutation({
    mutationFn: () =>
      api.recordPayment(job.id, {
        amount: Number(amount),
        method,
        referenceNumber: referenceNumber || undefined,
        notes: notes || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["job", job.id] });
      await queryClient.invalidateQueries({ queryKey: ["payments", job.id] });
      await queryClient.invalidateQueries({ queryKey: ["jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["metrics"] });
      onClose();
    },
    onError: (mutationError: Error) => {
      setError(mutationError.message);
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Record payment</h2>
            <p className="mt-1 text-sm text-slate-500">
              Balance due: {formatPhp(job.balance)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>

        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium text-slate-700">Amount (PHP)</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium text-slate-700">Method</span>
            <select
              className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
              value={method}
              onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            >
              {PAYMENT_METHODS.map((option) => (
                <option key={option} value={option}>
                  {formatPaymentMethod(option)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium text-slate-700">Reference number</span>
            <input
              className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
              placeholder="Optional for GCash, Maya, bank transfer"
              value={referenceNumber}
              onChange={(event) => setReferenceNumber(event.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium text-slate-700">Notes</span>
            <textarea
              rows={2}
              className="rounded-xl border border-slate-300 px-3 py-2 outline-none ring-blue-500 focus:ring-2"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {mutation.isPending ? "Saving..." : "Record payment"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}