import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { assertRuntimeConfig, config } from "./config";
import { optionalDashboardAuth } from "./middleware/auth";
import { errorHandler } from "./middleware/error-handler";
import dashboardRouter from "./routes/dashboard";
import jobsRouter from "./routes/jobs";
import paymentsRouter from "./routes/payments";
import printRouter from "./routes/print";
import printersRouter from "./routes/printers";
import publicRouter from "./routes/public";
import settingsRouter from "./routes/settings";

assertRuntimeConfig();

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  }),
);
app.use(morgan("dev"));
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as import("http").IncomingMessage).rawBody = buf;
    },
  }),
);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "printapp-api" });
});

// Public routes — no auth required (customer file upload)
app.use("/api", publicRouter);

// Protected routes — dashboard token required when configured
app.use("/api", optionalDashboardAuth);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/jobs/:id/payments", paymentsRouter);
app.use("/api/jobs/:id/print", printRouter);
app.use("/api/printers", printersRouter);
app.use("/api/settings", settingsRouter);

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`PrintApp API listening on http://localhost:${config.port}`);
});
