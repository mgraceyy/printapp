import { PaymentStatus, prisma } from "@printapp/db";
import type { RecordPaymentInput } from "@printapp/types";
import { AppError } from "../lib/errors";

export async function recordPayment(jobId: string, input: RecordPaymentInput) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError("Job not found", 404);
  }

  const payment = await prisma.payment.create({
    data: {
      jobId,
      amount: input.amount,
      method: input.method,
      referenceNumber: input.referenceNumber,
      notes: input.notes,
    },
  });

  const amountPaid = Number(job.amountPaid) + input.amount;
  const totalAmount = Number(job.totalAmount);
  const balance = Number(Math.max(totalAmount - amountPaid, 0).toFixed(2));

  let paymentStatus: PaymentStatus = PaymentStatus.PARTIAL;
  if (amountPaid <= 0) {
    paymentStatus = PaymentStatus.UNPAID;
  } else if (balance <= 0) {
    paymentStatus = PaymentStatus.PAID;
  }

  await prisma.job.update({
    where: { id: jobId },
    data: {
      amountPaid,
      balance,
      paymentStatus,
    },
  });

  return payment;
}

export async function listPayments(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError("Job not found", 404);
  }

  return prisma.payment.findMany({
    where: { jobId },
    orderBy: { receivedAt: "desc" },
  });
}