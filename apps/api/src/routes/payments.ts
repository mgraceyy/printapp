import { Router, type Request } from "express";
import { z } from "zod";
import { serializePayment } from "../lib/serializers";
import { listPayments, recordPayment } from "../services/payments";

type JobParams = { id: string };

const router = Router({ mergeParams: true });

const paymentSchema = z.object({
  amount: z.number().positive(),
  method: z.enum(["CASH", "GCASH", "MAYA", "BANK_TRANSFER", "OTHER"]),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

router.get("/", async (req: Request<JobParams>, res, next) => {
  try {
    const payments = await listPayments(req.params.id);
    res.json(payments.map(serializePayment));
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req: Request<JobParams>, res, next) => {
  try {
    const input = paymentSchema.parse(req.body);
    const payment = await recordPayment(req.params.id, input);
    res.status(201).json(serializePayment(payment));
  } catch (error) {
    next(error);
  }
});

export default router;