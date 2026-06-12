"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate, formatPaymentMethod, formatPhp } from "@/lib/format";

interface PaymentHistoryProps {
  jobId: string;
}

export function PaymentHistory({ jobId }: PaymentHistoryProps) {
  const paymentsQuery = useQuery({
    queryKey: ["payments", jobId],
    queryFn: () => api.getPayments(jobId),
  });

  const payments = paymentsQuery.data ?? [];

  if (paymentsQuery.isLoading) {
    return <p className="text-sm text-zinc-500">Loading payment history...</p>;
  }

  if (payments.length === 0) {
    return <p className="text-sm text-zinc-500">No payments recorded yet.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-800 rounded-xl border border-zinc-700 overflow-hidden">
      {payments.map((payment) => (
        <li key={payment.id} className="px-4 py-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-white">{formatPhp(payment.amount)}</span>
            <span className="text-zinc-500">{formatDate(payment.receivedAt)}</span>
          </div>
          <p className="mt-1 text-zinc-400">
            {formatPaymentMethod(payment.method)}
            {payment.referenceNumber ? ` · Ref ${payment.referenceNumber}` : ""}
          </p>
          {payment.notes ? (
            <p className="mt-1 text-zinc-500">{payment.notes}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
