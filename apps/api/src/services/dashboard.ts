import { JobStatus, prisma } from "@printapp/db";
import type { DashboardMetrics } from "@printapp/types";

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const today = startOfToday();

  const [pendingJobs, printingJobs, completedToday, paymentsToday] =
    await Promise.all([
      prisma.job.count({ where: { status: JobStatus.PENDING } }),
      prisma.job.count({ where: { status: JobStatus.PRINTING } }),
      prisma.job.count({
        where: {
          status: JobStatus.COMPLETED,
          printedAt: { gte: today },
        },
      }),
      prisma.payment.findMany({
        where: { receivedAt: { gte: today } },
        select: { amount: true },
      }),
    ]);

  const revenueToday = paymentsToday.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0,
  );

  return {
    pendingJobs,
    printingJobs,
    completedToday,
    revenueToday: Number(revenueToday.toFixed(2)),
  };
}