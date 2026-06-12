import { AppError } from "./errors";

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

export const ALLOWED_MIME_TYPES: Record<string, "PDF" | "IMAGE"> = {
  "application/pdf": "PDF",
  "image/jpeg": "IMAGE",
  "image/png": "IMAGE",
};

const extensionMimeMap: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export function getMimeTypeFromFilename(filename: string): string | null {
  const extension = filename.split(".").pop()?.toLowerCase();
  if (!extension) return null;
  return extensionMimeMap[extension] ?? null;
}

interface UploadedFile {
  mimetype: string;
  size: number;
  originalname: string;
}

function resolveAllowedMimeType(mimetype: string, filename: string) {
  const mimeType = ALLOWED_MIME_TYPES[mimetype]
    ? mimetype
    : getMimeTypeFromFilename(filename);

  if (!mimeType || !ALLOWED_MIME_TYPES[mimeType]) {
    throw new AppError("Unsupported file type. Allowed: PDF, JPG, JPEG, PNG.", 400);
  }

  return {
    mimeType,
    fileType: ALLOWED_MIME_TYPES[mimeType],
  };
}

export function validateUploadedFile(file: UploadedFile) {
  if (!file) {
    throw new AppError("A file is required.", 400);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new AppError("File exceeds the 50 MB limit.", 400);
  }

  return resolveAllowedMimeType(file.mimetype, file.originalname);
}

export function validateFileBuffer(
  buffer: Buffer,
  filename: string,
  mimetype: string,
) {
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new AppError("File exceeds the 50 MB limit.", 400);
  }

  return resolveAllowedMimeType(mimetype, filename);
}

export function getMimeTypeForJob(filename: string, fileType: string): string {
  const fromName = getMimeTypeFromFilename(filename);
  if (fromName) return fromName;
  return fileType === "PDF" ? "application/pdf" : "image/jpeg";
}