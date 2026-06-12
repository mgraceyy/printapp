import { config as loadEnv } from "dotenv";
import path from "path";

loadEnv({ path: path.resolve(process.cwd(), "../../.env") });
loadEnv();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim()),
  dashboardAccessToken: process.env.DASHBOARD_ACCESS_TOKEN ?? "",
  requirePaymentBeforePrint:
    (process.env.REQUIRE_PAYMENT_BEFORE_PRINT ?? "true").toLowerCase() === "true",
  meta: {
    appSecret: process.env.META_APP_SECRET ?? "",
    pageAccessToken: process.env.META_PAGE_ACCESS_TOKEN ?? "",
    verifyToken: process.env.META_VERIFY_TOKEN ?? "printapp-verify-token",
  },
  printnode: {
    apiKey: process.env.PRINTNODE_API_KEY ?? "",
  },
  r2: {
    accountId: process.env.R2_ACCOUNT_ID ?? "",
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
    bucketName: process.env.R2_BUCKET_NAME ?? "printapp-files",
    publicUrl: process.env.R2_PUBLIC_URL ?? "",
  },
  databaseUrl: process.env.DATABASE_URL ?? "",
  storage: {
    localDir:
      process.env.LOCAL_STORAGE_DIR ??
      path.resolve(process.cwd(), "uploads"),
  },
  apiUrl: process.env.API_URL ?? "http://localhost:4000",
};

export function assertRuntimeConfig() {
  if (!config.databaseUrl) {
    throw new Error("DATABASE_URL is required to start the API.");
  }
}