import { Router } from "express";
import { getDashboardMetrics } from "../services/dashboard";

const router = Router();

router.get("/metrics", async (_req, res, next) => {
  try {
    const metrics = await getDashboardMetrics();
    res.json(metrics);
  } catch (error) {
    next(error);
  }
});

export default router;