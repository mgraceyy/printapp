import type { ColorMode, PaperSize, PricingSettings } from "@printapp/db";

export function getRateForJob(
  settings: PricingSettings,
  colorMode: ColorMode,
  paperSize: PaperSize,
): number {
  if (paperSize === "PHOTO_4R") return Number(settings.photo4r);
  if (paperSize === "PHOTO_5R") return Number(settings.photo5r);
  if (paperSize === "PHOTO_A4") return Number(settings.photoA4);
  return colorMode === "COLOR"
    ? Number(settings.colorPerPage)
    : Number(settings.bwPerPage);
}

export function calculateSubtotal(
  pageCount: number,
  copies: number,
  rate: number,
): number {
  return Number((pageCount * copies * rate).toFixed(2));
}

export function calculateTotals(
  subtotal: number,
  discount: number,
): { totalAmount: number; balance: number; amountPaid: number } {
  const totalAmount = Number(Math.max(subtotal - discount, 0).toFixed(2));
  return {
    totalAmount,
    amountPaid: 0,
    balance: totalAmount,
  };
}