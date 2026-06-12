import { JobStatus } from "@printapp/db";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { MAX_FILE_SIZE_BYTES, getMimeTypeForJob, validateUploadedFile } from "../lib/file-validation";
import {
  serializeJob,
  serializeJobDetail,
} from "../lib/serializers";
import { countPages } from "../services/page-count";
import {
  createJob,
  createJobFromUpload,
  deleteJob,
  getJobById,
  listJobs,
  updateJob,
} from "../services/jobs";
import { getFileAccessUrl, openFileStream, storeFile } from "../services/storage";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

const createJobSchema = z.object({
  customerName: z.string().min(1),
  filename: z.string().min(1),
  fileType: z.string().min(1),
  storagePath: z.string().min(1),
  pageCount: z.number().int().positive().optional(),
  copies: z.number().int().positive().optional(),
  colorMode: z.enum(["BW", "COLOR"]).optional(),
  paperSize: z
    .enum(["A4", "LETTER", "PHOTO_4R", "PHOTO_5R", "PHOTO_A4"])
    .optional(),
});

const updateJobSchema = z.object({
  status: z
    .enum(["PENDING", "PRINTING", "COMPLETED", "CANCELLED", "FAILED"])
    .optional(),
  copies: z.number().int().positive().optional(),
  colorMode: z.enum(["BW", "COLOR"]).optional(),
  paperSize: z
    .enum(["A4", "LETTER", "PHOTO_4R", "PHOTO_5R", "PHOTO_A4"])
    .optional(),
  subtotal: z.number().nonnegative().optional(),
  discount: z.number().nonnegative().optional(),
  totalAmount: z.number().nonnegative().optional(),
  overrideReason: z.string().min(1).optional(),
  operatorNotes: z.string().optional(),
});

router.get("/", async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const status =
      typeof req.query.status === "string"
        ? (req.query.status as JobStatus)
        : undefined;
    const date = typeof req.query.date === "string" ? req.query.date : undefined;

    const jobs = await listJobs({ search, status, date });
    res.json(jobs.map(serializeJob));
  } catch (error) {
    next(error);
  }
});

router.post("/upload", upload.single("file"), async (req, res, next) => {
  try {
    const customerName =
      typeof req.body.customerName === "string" ? req.body.customerName.trim() : "";

    if (!customerName) {
      return res.status(400).json({ error: "Customer name is required." });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "A file is required." });
    }

    const { mimeType, fileType } = validateUploadedFile(file);
    const pageCount = await countPages(file.buffer, fileType);
    const stored = await storeFile(file.buffer, file.originalname, mimeType);

    const job = await createJobFromUpload({
      customerName,
      filename: file.originalname,
      fileType,
      storagePath: stored.storagePath,
      pageCount,
    });

    res.status(201).json(serializeJobDetail(job));
  } catch (error) {
    next(error);
  }
});

router.get("/:id/file", async (req, res, next) => {
  try {
    const job = await getJobById(req.params.id);
    const signedUrl = await getFileAccessUrl(job.storagePath);

    if (signedUrl) {
      return res.redirect(signedUrl);
    }

    const stream = await openFileStream(job.storagePath);
    const mimeType = getMimeTypeForJob(job.filename, job.fileType);
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Content-Disposition", `inline; filename="${job.filename}"`);
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const job = await getJobById(req.params.id);
    res.json(serializeJobDetail(job));
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const input = createJobSchema.parse(req.body);
    const job = await createJob(input);
    res.status(201).json(serializeJobDetail(job));
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const input = updateJobSchema.parse(req.body);
    const job = await updateJob(req.params.id, input);
    res.json(serializeJobDetail(job));
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await deleteJob(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;