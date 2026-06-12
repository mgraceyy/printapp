import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import { createReadStream } from "fs";
import { config } from "../config";
import { AppError } from "../lib/errors";

function sanitizeFilename(filename: string) {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export function isR2Configured() {
  return Boolean(
    config.r2.accountId &&
      config.r2.accessKeyId &&
      config.r2.secretAccessKey &&
      config.r2.bucketName,
  );
}

async function getS3Module() {
  const [{ S3Client, PutObjectCommand, GetObjectCommand }, { getSignedUrl }] =
    await Promise.all([
      import("@aws-sdk/client-s3"),
      import("@aws-sdk/s3-request-presigner"),
    ]);

  return { S3Client, PutObjectCommand, GetObjectCommand, getSignedUrl };
}

function getR2Endpoint() {
  return `https://${config.r2.accountId}.r2.cloudflarestorage.com`;
}

function parseStoragePath(storagePath: string) {
  if (storagePath.startsWith("local://")) {
    return {
      provider: "local" as const,
      key: storagePath.replace("local://", ""),
    };
  }

  if (storagePath.startsWith("r2://")) {
    const withoutScheme = storagePath.replace("r2://", "");
    const slashIndex = withoutScheme.indexOf("/");
    if (slashIndex === -1) {
      throw new AppError("Invalid R2 storage path.", 500);
    }

    return {
      provider: "r2" as const,
      bucket: withoutScheme.slice(0, slashIndex),
      key: withoutScheme.slice(slashIndex + 1),
    };
  }

  throw new AppError("Unsupported storage path.", 500);
}

export async function storeFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
) {
  const key = `jobs/${randomUUID()}/${sanitizeFilename(originalName)}`;

  if (isR2Configured()) {
    const { S3Client, PutObjectCommand } = await getS3Module();
    const client = new S3Client({
      region: "auto",
      endpoint: getR2Endpoint(),
      credentials: {
        accessKeyId: config.r2.accessKeyId,
        secretAccessKey: config.r2.secretAccessKey,
      },
    });

    await client.send(
      new PutObjectCommand({
        Bucket: config.r2.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    );

    return {
      storagePath: `r2://${config.r2.bucketName}/${key}`,
      key,
    };
  }

  const localPath = path.join(config.storage.localDir, key);
  await fs.mkdir(path.dirname(localPath), { recursive: true });
  await fs.writeFile(localPath, buffer);

  return {
    storagePath: `local://${key}`,
    key,
    localPath,
  };
}

export async function readFileBuffer(storagePath: string) {
  const parsed = parseStoragePath(storagePath);

  if (parsed.provider === "local") {
    const localPath = path.join(config.storage.localDir, parsed.key);
    return fs.readFile(localPath);
  }

  const { S3Client, GetObjectCommand } = await getS3Module();
  const client = new S3Client({
    region: "auto",
    endpoint: getR2Endpoint(),
    credentials: {
      accessKeyId: config.r2.accessKeyId,
      secretAccessKey: config.r2.secretAccessKey,
    },
  });

  const response = await client.send(
    new GetObjectCommand({
      Bucket: parsed.bucket,
      Key: parsed.key,
    }),
  );

  const body = response.Body;
  if (!body) {
    throw new AppError("Stored file could not be read.", 404);
  }

  const bytes = await body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function openFileStream(storagePath: string) {
  const parsed = parseStoragePath(storagePath);

  if (parsed.provider === "local") {
    const localPath = path.join(config.storage.localDir, parsed.key);
    return createReadStream(localPath);
  }

  const buffer = await readFileBuffer(storagePath);
  const { Readable } = await import("stream");
  return Readable.from(buffer);
}

export async function getFileAccessUrl(storagePath: string) {
  const parsed = parseStoragePath(storagePath);

  if (parsed.provider === "local" || !isR2Configured()) {
    return null;
  }

  const { S3Client, GetObjectCommand, getSignedUrl } = await getS3Module();
  const client = new S3Client({
    region: "auto",
    endpoint: getR2Endpoint(),
    credentials: {
      accessKeyId: config.r2.accessKeyId,
      secretAccessKey: config.r2.secretAccessKey,
    },
  });

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: parsed.bucket,
      Key: parsed.key,
    }),
    { expiresIn: 60 * 15 },
  );
}