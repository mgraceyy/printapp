import { JobStatus, prisma, type ColorMode, type PaperSize } from "@printapp/db";
import { config } from "../config";
import { AppError } from "../lib/errors";
import { getFileAccessUrl } from "./storage";
import {
  getPrintJobState,
  interpretPrintState,
  isPrintNodeConfigured,
  resolvePrintContentType,
  submitPrintJob,
  waitForPrintCompletion,
} from "./printnode";
import { getJobById } from "./jobs";

export async function resolvePrintContentUrl(jobId: string, storagePath: string) {
  const signedUrl = await getFileAccessUrl(storagePath);
  return signedUrl ?? `${config.apiUrl}/api/jobs/${jobId}/file`;
}

export async function executePrintJob(input: {
  jobId: string;
  printerId: string;
  copies?: number;
  colorMode?: ColorMode;
  paperSize?: PaperSize;
}) {
  const job = await getJobById(input.jobId);
  const printer = await prisma.printer.findUnique({
    where: { id: input.printerId },
  });

  if (!printer) {
    throw new AppError("Printer not found", 404);
  }

  const copies = input.copies ?? job.copies;
  const colorMode = input.colorMode ?? job.colorMode;
  const paperSize = input.paperSize ?? job.paperSize;

  if (!isPrintNodeConfigured()) {
    const updated = await prisma.job.update({
      where: { id: job.id },
      data: {
        status: JobStatus.PRINTING,
        copies,
        colorMode,
        paperSize,
        printerUsed: printer.printerName,
      },
      include: { customer: true },
    });

    return {
      job: updated,
      message: "PrintNode API key not configured. Job marked as PRINTING only.",
    };
  }

  const contentUrl = await resolvePrintContentUrl(job.id, job.storagePath);
  const printJobId = await submitPrintJob({
    printerId: Number(printer.printnodePrinterId),
    title: job.filename,
    contentType: resolvePrintContentType(job.fileType),
    contentUrl,
    copies,
    colorMode,
    paperSize,
  });

  let status: JobStatus = JobStatus.PRINTING;
  let printedAt: Date | null = null;
  let message: string | undefined;

  const completion = await waitForPrintCompletion(printJobId);
  const result = interpretPrintState(completion?.state);

  if (result.completed) {
    status = JobStatus.COMPLETED;
    printedAt = new Date();
  } else if (result.failed) {
    status = JobStatus.FAILED;
    message = completion?.message ?? result.message;
  } else {
    message = "Print submitted. Job remains in PRINTING until completion is confirmed.";
  }

  const updated = await prisma.job.update({
    where: { id: job.id },
    data: {
      status,
      copies,
      colorMode,
      paperSize,
      printerUsed: printer.printerName,
      printnodeJobId: String(printJobId),
      printedAt,
    },
    include: { customer: true },
  });

  return {
    job: updated,
    printnodeJobId: printJobId,
    printState: completion?.state ?? null,
    message,
  };
}

export async function getJobPrintStatus(jobId: string) {
  const job = await getJobById(jobId);

  if (!job.printnodeJobId || !isPrintNodeConfigured()) {
    return {
      printnodeJobId: job.printnodeJobId,
      state: job.status === JobStatus.COMPLETED ? "done" : null,
      message: null,
    };
  }

  const state = await getPrintJobState(Number(job.printnodeJobId));
  const result = interpretPrintState(state?.state);

  if (result.completed && job.status !== JobStatus.COMPLETED) {
    await prisma.job.update({
      where: { id: job.id },
      data: {
        status: JobStatus.COMPLETED,
        printedAt: new Date(),
      },
    });
  } else if (result.failed && job.status !== JobStatus.FAILED) {
    await prisma.job.update({
      where: { id: job.id },
      data: {
        status: JobStatus.FAILED,
      },
    });
  }

  return {
    printnodeJobId: job.printnodeJobId,
    state: state?.state ?? null,
    message: state?.message ?? null,
  };
}

export async function completePrintJob(jobId: string, operatorNotes?: string) {
  const job = await getJobById(jobId);

  if (job.status !== JobStatus.PRINTING && job.status !== JobStatus.PENDING) {
    throw new AppError("Only pending or printing jobs can be marked completed.", 409);
  }

  return prisma.job.update({
    where: { id: jobId },
    data: {
      status: JobStatus.COMPLETED,
      printedAt: new Date(),
      operatorNotes: operatorNotes ?? job.operatorNotes,
    },
    include: { customer: true },
  });
}