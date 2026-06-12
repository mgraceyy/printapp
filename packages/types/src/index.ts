export type JobStatus =
  | "PENDING"
  | "PRINTING"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID" | "REFUNDED";

export type ColorMode = "BW" | "COLOR";

export type PaperSize = "A4" | "LETTER" | "PHOTO_4R" | "PHOTO_5R" | "PHOTO_A4";

export type PaymentMethod =
  | "CASH"
  | "GCASH"
  | "MAYA"
  | "BANK_TRANSFER"
  | "OTHER";

export interface CustomerSummary {
  id: string;
  name: string;
  facebookPsid: string | null;
}

export interface JobSummary {
  id: string;
  customer: CustomerSummary;
  filename: string;
  fileType: string;
  status: JobStatus;
  pageCount: number;
  copies: number;
  colorMode: ColorMode;
  paperSize: PaperSize;
  subtotal: number;
  discount: number;
  totalAmount: number;
  amountPaid: number;
  balance: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  printedAt: string | null;
}

export interface JobDetail extends JobSummary {
  storagePath: string;
  overrideReason: string | null;
  operatorNotes: string | null;
  printerUsed: string | null;
  printnodeJobId: string | null;
}

export interface PaymentRecord {
  id: string;
  jobId: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber: string | null;
  notes: string | null;
  receivedAt: string;
}

export interface PricingSettings {
  id: string;
  bwPerPage: number;
  colorPerPage: number;
  photo4r: number;
  photo5r: number;
  photoA4: number;
  updatedAt: string;
}

export interface AppSettings {
  id: string;
  requirePaymentBeforePrint: boolean;
  updatedAt: string;
}

export interface PrinterInfo {
  id: string;
  printnodePrinterId: string;
  printerName: string;
  isDefault: boolean;
  state?: string | null;
  computerName?: string | null;
}

export interface PrintJobResult {
  job: JobDetail;
  printnodeJobId?: number;
  printState?: string;
  message?: string;
}

export interface PrintStatusResult {
  printnodeJobId: string | null;
  state: string | null;
  message: string | null;
}

export interface DashboardMetrics {
  pendingJobs: number;
  printingJobs: number;
  completedToday: number;
  revenueToday: number;
}

export interface CreateJobInput {
  customerName: string;
  filename: string;
  fileType: string;
  storagePath: string;
  pageCount?: number;
  copies?: number;
  colorMode?: ColorMode;
  paperSize?: PaperSize;
}

export interface UpdateJobInput {
  status?: JobStatus;
  copies?: number;
  colorMode?: ColorMode;
  paperSize?: PaperSize;
  subtotal?: number;
  discount?: number;
  totalAmount?: number;
  overrideReason?: string;
  operatorNotes?: string;
}

export interface RecordPaymentInput {
  amount: number;
  method: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

export interface PrintJobInput {
  printerId: string;
  copies?: number;
  colorMode?: ColorMode;
  paperSize?: PaperSize;
  overridePayment?: boolean;
}

export interface ApiError {
  error: string;
  details?: string;
}

export {
  ALL_JOB_STATUSES,
  getAllowedNextStatuses,
  JOB_STATUS_TRANSITIONS,
} from "./status";