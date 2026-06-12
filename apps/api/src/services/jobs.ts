import {
  JobStatus,
  PaymentStatus,
  prisma,
  type ColorMode,
  type PaperSize,
} from "@printapp/db";
import {
  JOB_STATUS_TRANSITIONS,
  type CreateJobInput,
  type UpdateJobInput,
} from "@printapp/types";
import { AppError } from "../lib/errors";
import { calculateSubtotal, calculateTotals, getRateForJob } from "./pricing";

export function assertStatusTransition(current: JobStatus, next: JobStatus) {
  if (current === next) return;
  if (!JOB_STATUS_TRANSITIONS[current].includes(next)) {
    throw new AppError(`Cannot transition job from ${current} to ${next}`, 409);
  }
}

function parseDateRange(date?: string) {
  if (!date) return undefined;

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError("Invalid date filter. Use YYYY-MM-DD.", 400);
  }

  const start = parsed;
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  return { gte: start, lt: end };
}

export async function getPricingSettings() {
  const settings = await prisma.pricingSettings.findFirst({
    orderBy: { updatedAt: "desc" },
  });

  if (!settings) {
    throw new AppError("Pricing settings are not configured", 500);
  }

  return settings;
}

export async function upsertCustomerByFacebookPsid(
  facebookPsid: string,
  name?: string,
) {
  const existing = await prisma.customer.findUnique({
    where: { facebookPsid },
  });

  if (existing) {
    if (name && name !== existing.name) {
      return prisma.customer.update({
        where: { id: existing.id },
        data: { name },
      });
    }

    return existing;
  }

  return prisma.customer.create({
    data: {
      facebookPsid,
      name: name ?? `Messenger User ${facebookPsid.slice(-6)}`,
    },
  });
}

async function createJobRecord(
  customerId: string,
  input: Omit<CreateJobInput, "customerName">,
) {
  const settings = await getPricingSettings();
  const pageCount = input.pageCount ?? 1;
  const copies = input.copies ?? 1;
  const colorMode = input.colorMode ?? "BW";
  const paperSize = input.paperSize ?? "A4";
  const rate = getRateForJob(settings, colorMode, paperSize);
  const subtotal = calculateSubtotal(pageCount, copies, rate);
  const totals = calculateTotals(subtotal, 0);

  return prisma.job.create({
    data: {
      customerId,
      filename: input.filename,
      fileType: input.fileType,
      storagePath: input.storagePath,
      pageCount,
      copies,
      colorMode,
      paperSize,
      subtotal,
      discount: 0,
      totalAmount: totals.totalAmount,
      amountPaid: totals.amountPaid,
      balance: totals.balance,
      paymentStatus: PaymentStatus.UNPAID,
      status: JobStatus.PENDING,
    },
    include: { customer: true },
  });
}

export async function createJob(input: CreateJobInput) {
  const customer = await prisma.customer.create({
    data: {
      name: input.customerName,
    },
  });

  return createJobRecord(customer.id, input);
}

export async function createJobFromMessenger(input: {
  facebookPsid: string;
  customerName: string;
  filename: string;
  fileType: string;
  storagePath: string;
  pageCount: number;
}) {
  const customer = await upsertCustomerByFacebookPsid(
    input.facebookPsid,
    input.customerName,
  );

  return createJobRecord(customer.id, {
    filename: input.filename,
    fileType: input.fileType,
    storagePath: input.storagePath,
    pageCount: input.pageCount,
  });
}

export async function updateJob(jobId: string, input: UpdateJobInput) {
  const existing = await prisma.job.findUnique({
    where: { id: jobId },
    include: { customer: true },
  });

  if (!existing) {
    throw new AppError("Job not found", 404);
  }

  if (input.status) {
    assertStatusTransition(existing.status, input.status);
  }

  const settings = await getPricingSettings();
  const pageCount = existing.pageCount;
  const copies = input.copies ?? existing.copies;
  const colorMode = (input.colorMode ?? existing.colorMode) as ColorMode;
  const paperSize = (input.paperSize ?? existing.paperSize) as PaperSize;

  let subtotal = input.subtotal;
  let discount = input.discount ?? Number(existing.discount);
  let totalAmount = input.totalAmount;

  if (subtotal === undefined && totalAmount === undefined) {
    const rate = getRateForJob(settings, colorMode, paperSize);
    subtotal = calculateSubtotal(pageCount, copies, rate);
  }

  if (subtotal !== undefined && totalAmount === undefined) {
    totalAmount = Number(Math.max(subtotal - discount, 0).toFixed(2));
  }

  if (totalAmount !== undefined && subtotal === undefined) {
    subtotal = Number(existing.subtotal);
  }

  const amountPaid = Number(existing.amountPaid);
  const resolvedTotal = totalAmount ?? Number(existing.totalAmount);
  const balance = Number(Math.max(resolvedTotal - amountPaid, 0).toFixed(2));

  let paymentStatus = existing.paymentStatus;
  if (amountPaid <= 0) paymentStatus = PaymentStatus.UNPAID;
  else if (balance > 0) paymentStatus = PaymentStatus.PARTIAL;
  else paymentStatus = PaymentStatus.PAID;

  return prisma.job.update({
    where: { id: jobId },
    data: {
      status: input.status,
      copies,
      colorMode,
      paperSize,
      subtotal,
      discount,
      totalAmount: resolvedTotal,
      balance,
      paymentStatus,
      overrideReason: input.overrideReason,
      operatorNotes: input.operatorNotes,
    },
    include: { customer: true },
  });
}

export async function listJobs(filters: {
  search?: string;
  status?: JobStatus;
  date?: string;
}) {
  const createdAt = parseDateRange(filters.date);

  const where = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(filters.search
      ? {
          OR: [
            { filename: { contains: filters.search, mode: "insensitive" as const } },
            { customer: { name: { contains: filters.search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  return prisma.job.findMany({
    where,
    include: { customer: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getJobById(jobId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: { customer: true },
  });

  if (!job) {
    throw new AppError("Job not found", 404);
  }

  return job;
}

export async function createJobFromUpload(input: {
  customerName: string;
  filename: string;
  fileType: string;
  storagePath: string;
  pageCount: number;
  colorMode?: "BW" | "COLOR";
}) {
  return createJob({
    customerName: input.customerName,
    filename: input.filename,
    fileType: input.fileType,
    storagePath: input.storagePath,
    pageCount: input.pageCount,
    colorMode: input.colorMode,
  });
}

export async function deleteJob(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError("Job not found", 404);
  }

  await prisma.job.delete({ where: { id: jobId } });
}