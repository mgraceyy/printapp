import { Router, type Request } from "express";
import { z } from "zod";
import { AppError } from "../lib/errors";
import { serializeJobDetail } from "../lib/serializers";
import { getJobById } from "../services/jobs";
import {
  completePrintJob,
  executePrintJob,
  getJobPrintStatus,
} from "../services/printing";
import { isPaymentRequiredBeforePrint } from "../services/settings";

type JobParams = { id: string };

const router = Router({ mergeParams: true });

const printSchema = z.object({
  printerId: z.string().uuid(),
  copies: z.number().int().positive().optional(),
  colorMode: z.enum(["BW", "COLOR"]).optional(),
  paperSize: z
    .enum(["A4", "LETTER", "PHOTO_4R", "PHOTO_5R", "PHOTO_A4"])
    .optional(),
  overridePayment: z.boolean().optional(),
});

router.post("/", async (req: Request<JobParams>, res, next) => {
  try {
    const input = printSchema.parse(req.body);
    const job = await getJobById(req.params.id);

    const requirePayment = await isPaymentRequiredBeforePrint();
    if (
      requirePayment &&
      job.paymentStatus !== "PAID" &&
      !input.overridePayment
    ) {
      throw new AppError("Payment is required before printing", 409);
    }

    const result = await executePrintJob({
      jobId: job.id,
      printerId: input.printerId,
      copies: input.copies,
      colorMode: input.colorMode,
      paperSize: input.paperSize,
    });

    res.status(202).json({
      job: serializeJobDetail(result.job),
      printnodeJobId: result.printnodeJobId,
      printState: result.printState,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/status", async (req: Request<JobParams>, res, next) => {
  try {
    const status = await getJobPrintStatus(req.params.id);
    res.json(status);
  } catch (error) {
    next(error);
  }
});

router.post("/complete", async (req: Request<JobParams>, res, next) => {
  try {
    const body = z
      .object({
        operatorNotes: z.string().optional(),
      })
      .parse(req.body ?? {});

    const job = await completePrintJob(req.params.id, body.operatorNotes);
    res.json(serializeJobDetail(job));
  } catch (error) {
    next(error);
  }
});

export default router;