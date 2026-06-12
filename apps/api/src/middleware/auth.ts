import type { NextFunction, Request, Response } from "express";
import { config } from "../config";

export function optionalDashboardAuth(req: Request, res: Response, next: NextFunction) {
  if (!config.dashboardAccessToken) {
    return next();
  }

  const token = req.header("x-dashboard-token");
  if (token !== config.dashboardAccessToken) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  return next();
}