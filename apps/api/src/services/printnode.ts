import type { ColorMode, PaperSize } from "@printapp/db";
import { config } from "../config";
import { AppError } from "../lib/errors";

const PRINTNODE_BASE_URL = "https://api.printnode.com";

export interface PrintNodePrinter {
  id: number;
  name: string;
  description: string;
  state: string;
  computer: {
    id: number;
    name: string;
    state: string;
  };
}

interface PrintNodePrintJobState {
  printJobId: number;
  state: string;
  message?: string;
}

function getAuthHeader() {
  const apiKey = config.printnode.apiKey;
  if (!apiKey) {
    return null;
  }
  return `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`;
}

export function isPrintNodeConfigured() {
  return Boolean(config.printnode.apiKey);
}

async function printNodeRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const auth = getAuthHeader();
  if (!auth) {
    throw new AppError("PrintNode API key is not configured.", 503);
  }

  const response = await fetch(`${PRINTNODE_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({
      message: response.statusText,
    }))) as { message?: string };
    throw new AppError(
      errorBody.message ?? "PrintNode request failed.",
      response.status >= 500 ? 502 : 400,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function fetchPrintNodePrinters() {
  return printNodeRequest<PrintNodePrinter[]>("/printers");
}

function mapPaperSize(paperSize: PaperSize): string {
  switch (paperSize) {
    case "LETTER":
      return "Letter";
    case "PHOTO_4R":
      return "4x6";
    case "PHOTO_5R":
      return "5x7";
    case "PHOTO_A4":
      return "A4";
    default:
      return "A4";
  }
}

export function resolvePrintContentType(fileType: string) {
  return fileType === "PDF" ? "pdf_uri" : "raw_uri";
}

export async function submitPrintJob(input: {
  printerId: number;
  title: string;
  contentType: "pdf_uri" | "raw_uri";
  contentUrl: string;
  copies: number;
  colorMode: ColorMode;
  paperSize: PaperSize;
}) {
  const printJobId = await printNodeRequest<number>("/printjobs", {
    method: "POST",
    body: JSON.stringify({
      printerId: input.printerId,
      title: input.title,
      contentType: input.contentType,
      content: input.contentUrl,
      source: "PrintApp",
      options: {
        copies: input.copies,
        color: input.colorMode === "COLOR",
        paper: mapPaperSize(input.paperSize),
      },
    }),
  });

  return printJobId;
}

export async function getPrintJobState(printJobId: number) {
  const states = await printNodeRequest<PrintNodePrintJobState[]>(
    `/printjobs/${printJobId}/states`,
  );

  return states[0] ?? null;
}

function isTerminalState(state: string | undefined) {
  if (!state) return false;
  const normalized = state.toLowerCase();
  return normalized === "done" || normalized === "error" || normalized === "expired";
}

function isSuccessState(state: string | undefined) {
  return state?.toLowerCase() === "done";
}

export async function waitForPrintCompletion(
  printJobId: number,
  timeoutMs = 45000,
  intervalMs = 2000,
) {
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    const state = await getPrintJobState(printJobId);
    if (state && isTerminalState(state.state)) {
      return state;
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  return null;
}

export function interpretPrintState(state: string | undefined) {
  if (!state) {
    return { completed: false, failed: false, message: "Waiting for printer status." };
  }

  if (isSuccessState(state)) {
    return { completed: true, failed: false, message: "Print completed successfully." };
  }

  const normalized = state.toLowerCase();
  if (normalized === "error" || normalized === "expired") {
    return { completed: false, failed: true, message: "Print failed on PrintNode." };
  }

  return { completed: false, failed: false, message: `Print status: ${state}` };
}