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
  PENDING: "bg-amber-100 text-amber-800",
  PRINTING: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-slate-100 text-slate-700",
  FAILED: "bg-rose-100 text-rose-800",
  UNPAID: "bg-rose-100 text-rose-800",
  PARTIAL: "bg-orange-100 text-orange-800",
  PAID: "bg-emerald-100 text-emerald-800",
  REFUNDED: "bg-slate-100 text-slate-700",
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
  return statusStyles[status] ?? "bg-slate-100 text-slate-700";
}

export function formatStatus(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}