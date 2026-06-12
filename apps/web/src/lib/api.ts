import type {
  AppSettings,
  DashboardMetrics,
  JobDetail,
  JobSummary,
  PaymentRecord,
  PrinterInfo,
  PricingSettings,
  PrintJobInput,
  PrintJobResult,
  PrintStatusResult,
  RecordPaymentInput,
  UpdateJobInput,
} from "@printapp/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const DASHBOARD_TOKEN = process.env.NEXT_PUBLIC_DASHBOARD_ACCESS_TOKEN ?? "";

function buildHeaders(extra?: HeadersInit): HeadersInit {
  const headers = new Headers(extra);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (DASHBOARD_TOKEN) {
    headers.set("x-dashboard-token", DASHBOARD_TOKEN);
  }
  return headers;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: buildHeaders(init?.headers),
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error ?? "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export interface JobListParams {
  search?: string;
  status?: string;
  date?: string;
}

export function getJobFileUrl(jobId: string) {
  return `${API_URL}/api/jobs/${jobId}/file`;
}

export const api = {
  getMetrics: () => request<DashboardMetrics>("/api/dashboard/metrics"),
  getJobs: (params?: JobListParams) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    if (params?.date) query.set("date", params.date);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<JobSummary[]>(`/api/jobs${suffix}`);
  },
  getJob: (id: string) => request<JobDetail>(`/api/jobs/${id}`),
  uploadJob: (customerName: string, file: File) => {
    const body = new FormData();
    body.append("customerName", customerName);
    body.append("file", file);

    const headers = new Headers();
    if (DASHBOARD_TOKEN) {
      headers.set("x-dashboard-token", DASHBOARD_TOKEN);
    }

    return fetch(`${API_URL}/api/jobs/upload`, {
      method: "POST",
      body,
      headers,
      cache: "no-store",
    }).then(async (response) => {
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(error.error ?? "Upload failed");
      }
      return response.json() as Promise<JobDetail>;
    });
  },
  createJob: (body: {
    customerName: string;
    filename: string;
    fileType: string;
    storagePath: string;
    pageCount?: number;
    copies?: number;
  }) =>
    request<JobDetail>("/api/jobs", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateJob: (id: string, body: UpdateJobInput) =>
    request<JobDetail>(`/api/jobs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteJob: (id: string) =>
    request<void>(`/api/jobs/${id}`, {
      method: "DELETE",
    }),
  getPayments: (jobId: string) =>
    request<PaymentRecord[]>(`/api/jobs/${jobId}/payments`),
  recordPayment: (jobId: string, body: RecordPaymentInput) =>
    request<PaymentRecord>(`/api/jobs/${jobId}/payments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getPrinters: () => request<PrinterInfo[]>("/api/printers"),
  setDefaultPrinter: (printerId: string) =>
    request<PrinterInfo[]>(`/api/printers/${printerId}/default`, {
      method: "PUT",
    }),
  printJob: (jobId: string, body: PrintJobInput & { overridePayment?: boolean }) =>
    request<PrintJobResult>(`/api/jobs/${jobId}/print`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getPrintStatus: (jobId: string) =>
    request<PrintStatusResult>(`/api/jobs/${jobId}/print/status`),
  completePrintJob: (jobId: string, operatorNotes?: string) =>
    request<JobDetail>(`/api/jobs/${jobId}/print/complete`, {
      method: "POST",
      body: JSON.stringify({ operatorNotes }),
    }),
  getPricing: () => request<PricingSettings>("/api/settings/pricing"),
  updatePricing: (body: Omit<PricingSettings, "id" | "updatedAt">) =>
    request<PricingSettings>("/api/settings/pricing", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  getAppSettings: () => request<AppSettings>("/api/settings/app"),
  updateAppSettings: (body: Pick<AppSettings, "requirePaymentBeforePrint">) =>
    request<AppSettings>("/api/settings/app", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
};