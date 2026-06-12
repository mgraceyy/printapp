import multer from "multer";
import { Router } from "express";
import { MAX_FILE_SIZE_BYTES, validateUploadedFile } from "../lib/file-validation";
import { serializeJobDetail } from "../lib/serializers";
import { detectColorMode } from "../services/color-detection";
import { countPages } from "../services/page-count";
import { createJobFromUpload } from "../services/jobs";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

const router = Router();

router.post("/jobs/upload", upload.single("file"), async (req, res, next) => {
  try {
    const customerName =
      (typeof req.body.customerName === "string" && req.body.customerName.trim()) ||
      (req.file?.originalname.replace(/\.[^/.]+$/, "").trim()) ||
      "Upload";

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "A file is required." });
    }

    const { fileType } = validateUploadedFile(file);
    const [pageCount, colorMode] = await Promise.all([
      countPages(file.buffer, fileType),
      Promise.resolve(detectColorMode(file.buffer, fileType)),
    ]);

    const job = await createJobFromUpload({
      customerName,
      filename: file.originalname,
      fileType,
      storagePath: "client",
      pageCount,
      colorMode,
    });

    res.status(201).json(serializeJobDetail(job));
  } catch (error) {
    next(error);
  }
});

export default router;
