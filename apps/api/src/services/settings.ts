import { prisma } from "@printapp/db";
import { config } from "../config";

export async function getAppSettings() {
  const settings = await prisma.appSettings.findFirst({
    orderBy: { updatedAt: "desc" },
  });

  if (settings) {
    return settings;
  }

  return prisma.appSettings.create({
    data: {
      requirePaymentBeforePrint: config.requirePaymentBeforePrint,
    },
  });
}

export async function updateAppSettings(input: {
  requirePaymentBeforePrint: boolean;
}) {
  const existing = await getAppSettings();

  return prisma.appSettings.update({
    where: { id: existing.id },
    data: input,
  });
}

export async function isPaymentRequiredBeforePrint() {
  const settings = await getAppSettings();
  return settings.requirePaymentBeforePrint;
}