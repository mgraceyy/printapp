export function formatPhp(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  PRINTING: "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20",
  COMPLETED: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
  CANCELLED: "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20",
  FAILED: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
  UNPAID: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
  PARTIAL: "bg-orange-500/10 text-orange-400 border border-orange-500/20",
  PAID: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
  REFUNDED: "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20",
};

const paymentMethodLabels: Record<string, string> = {
  CASH: "Cash",
  GCASH: "GCash",
  MAYA: "Maya",
  BANK_TRANSFER: "Bank Transfer",
  OTHER: "Other",
};

export function formatPaymentMethod(method: string): string {
  return paymentMethodLabels[method] ?? method;
}

export function statusBadgeClass(status: string): string {
  return statusStyles[status] ?? "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20";
}

export function formatStatus(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
