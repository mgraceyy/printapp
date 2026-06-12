import { prisma } from "@printapp/db";
import { Router } from "express";
import { z } from "zod";
import { AppError } from "../lib/errors";
import { serializeAppSettings, serializePricing } from "../lib/serializers";
import { getAppSettings, updateAppSettings } from "../services/settings";

const router = Router();

const pricingSchema = z.object({
  bwPerPage: z.number().nonnegative(),
  colorPerPage: z.number().nonnegative(),
  photo4r: z.number().nonnegative(),
  photo5r: z.number().nonnegative(),
  photoA4: z.number().nonnegative(),
});

router.get("/pricing", async (_req, res, next) => {
  try {
    const settings = await prisma.pricingSettings.findFirst({
      orderBy: { updatedAt: "desc" },
    });

    if (!settings) {
      throw new AppError("Pricing settings are not configured", 404);
    }

    res.json(serializePricing(settings));
  } catch (error) {
    next(error);
  }
});

router.put("/pricing", async (req, res, next) => {
  try {
    const input = pricingSchema.parse(req.body);
    const existing = await prisma.pricingSettings.findFirst({
      orderBy: { updatedAt: "desc" },
    });

    const settings = existing
      ? await prisma.pricingSettings.update({
          where: { id: existing.id },
          data: input,
        })
      : await prisma.pricingSettings.create({ data: input });

    res.json(serializePricing(settings));
  } catch (error) {
    next(error);
  }
});

const appSettingsSchema = z.object({
  requirePaymentBeforePrint: z.boolean(),
});

router.get("/app", async (_req, res, next) => {
  try {
    const settings = await getAppSettings();
    res.json(serializeAppSettings(settings));
  } catch (error) {
    next(error);
  }
});

router.put("/app", async (req, res, next) => {
  try {
    const input = appSettingsSchema.parse(req.body);
    const settings = await updateAppSettings(input);
    res.json(serializeAppSettings(settings));
  } catch (error) {
    next(error);
  }
});

export default router;