import { prisma } from "@printapp/db";
import { Router } from "express";
import { AppError } from "../lib/errors";
import { serializePrinter } from "../lib/serializers";
import { fetchPrintNodePrinters, isPrintNodeConfigured } from "../services/printnode";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    if (!isPrintNodeConfigured()) {
      const printers = await prisma.printer.findMany({
        orderBy: [{ isDefault: "desc" }, { printerName: "asc" }],
      });
      return res.json(printers.map(serializePrinter));
    }

    const printers = await fetchPrintNodePrinters();

    const synced = await Promise.all(
      printers.map((printer) =>
        prisma.printer.upsert({
          where: { printnodePrinterId: String(printer.id) },
          update: { printerName: printer.name },
          create: {
            printnodePrinterId: String(printer.id),
            printerName: printer.name,
            isDefault: false,
          },
        }),
      ),
    );

    const enriched = synced.map((printer) => {
      const live = printers.find(
        (item) => String(item.id) === printer.printnodePrinterId,
      );
      return {
        ...serializePrinter(printer),
        state: live?.state ?? null,
        computerName: live?.computer.name ?? null,
      };
    });

    res.json(enriched);
  } catch (error) {
    next(error);
  }
});

router.put("/:id/default", async (req, res, next) => {
  try {
    const printer = await prisma.printer.findUnique({
      where: { id: req.params.id },
    });

    if (!printer) {
      throw new AppError("Printer not found", 404);
    }

    await prisma.$transaction([
      prisma.printer.updateMany({ data: { isDefault: false } }),
      prisma.printer.update({
        where: { id: printer.id },
        data: { isDefault: true },
      }),
    ]);

    const printers = await prisma.printer.findMany({
      orderBy: [{ isDefault: "desc" }, { printerName: "asc" }],
    });

    res.json(printers.map(serializePrinter));
  } catch (error) {
    next(error);
  }
});

export default router;