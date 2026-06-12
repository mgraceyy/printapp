import type { Customer, Job, Payment, PricingSettings, Printer } from "@printapp/db";
import type { AppSettings } from "@printapp/db";
import type {
  AppSettings as AppSettingsDto,
  CustomerSummary,
  DashboardMetrics,
  JobDetail,
  JobSummary,
  PaymentRecord,
  PricingSettings as PricingSettingsDto,
  PrinterInfo,
} from "@printapp/types";

function toNumber(value: { toString(): string } | number): number {
  return typeof value === "number" ? value : Number(value.toString());
}

export function serializeCustomer(customer: Customer): CustomerSummary {
  return {
    id: customer.id,
    name: customer.name,
    facebookPsid: customer.facebookPsid,
  };
}

export function serializeJob(job: Job & { customer: Customer }): JobSummary {
  return {
    id: job.id,
    customer: serializeCustomer(job.customer),
    filename: job.filename,
    fileType: job.fileType,
    status: job.status,
    pageCount: job.pageCount,
    copies: job.copies,
    colorMode: job.colorMode,
    paperSize: job.paperSize,
    subtotal: toNumber(job.subtotal),
    discount: toNumber(job.discount),
    totalAmount: toNumber(job.totalAmount),
    amountPaid: toNumber(job.amountPaid),
    balance: toNumber(job.balance),
    paymentStatus: job.paymentStatus,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
    printedAt: job.printedAt?.toISOString() ?? null,
  };
}

export function serializeJobDetail(job: Job & { customer: Customer }): JobDetail {
  return {
    ...serializeJob(job),
    storagePath: job.storagePath,
    overrideReason: job.overrideReason,
    operatorNotes: job.operatorNotes,
    printerUsed: job.printerUsed,
    printnodeJobId: job.printnodeJobId,
  };
}

export function serializePayment(payment: Payment): PaymentRecord {
  return {
    id: payment.id,
    jobId: payment.jobId,
    amount: toNumber(payment.amount),
    method: payment.method,
    referenceNumber: payment.referenceNumber,
    notes: payment.notes,
    receivedAt: payment.receivedAt.toISOString(),
  };
}

export function serializeAppSettings(settings: AppSettings): AppSettingsDto {
  return {
    id: settings.id,
    requirePaymentBeforePrint: settings.requirePaymentBeforePrint,
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export function serializePricing(settings: PricingSettings): PricingSettingsDto {
  return {
    id: settings.id,
    bwPerPage: toNumber(settings.bwPerPage),
    colorPerPage: toNumber(settings.colorPerPage),
    photo4r: toNumber(settings.photo4r),
    photo5r: toNumber(settings.photo5r),
    photoA4: toNumber(settings.photoA4),
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export function serializePrinter(printer: Printer): PrinterInfo {
  return {
    id: printer.id,
    printnodePrinterId: printer.printnodePrinterId,
    printerName: printer.printerName,
    isDefault: printer.isDefault,
  };
}

export function emptyDashboardMetrics(): DashboardMetrics {
  return {
    pendingJobs: 0,
    printingJobs: 0,
    completedToday: 0,
    revenueToday: 0,
  };
}