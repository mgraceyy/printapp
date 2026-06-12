import { validateFileBuffer } from "../lib/file-validation";
import { config } from "../config";
import { countPages } from "./page-count";
import { createJobFromMessenger } from "./jobs";
import { storeFile } from "./storage";

const GRAPH_API_VERSION = "v21.0";
const PROCESSED_MID_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PROCESSED_MIDS = 5000;

const processedMids = new Map<string, number>();

interface MessengerAttachment {
  type: string;
  payload?: {
    url?: string;
  };
}

interface MessengerEvent {
  sender?: { id?: string };
  message?: {
    mid?: string;
    attachments?: MessengerAttachment[];
  };
}

interface MessengerWebhookBody {
  object?: string;
  entry?: Array<{
    messaging?: MessengerEvent[];
  }>;
}

function pruneProcessedMids() {
  const cutoff = Date.now() - PROCESSED_MID_TTL_MS;

  for (const [mid, timestamp] of processedMids) {
    if (timestamp < cutoff) {
      processedMids.delete(mid);
    }
  }

  if (processedMids.size <= MAX_PROCESSED_MIDS) {
    return;
  }

  const sorted = [...processedMids.entries()].sort((a, b) => a[1] - b[1]);
  const excess = processedMids.size - MAX_PROCESSED_MIDS;

  for (let i = 0; i < excess; i += 1) {
    processedMids.delete(sorted[i][0]);
  }
}

function markMidProcessed(mid: string) {
  processedMids.set(mid, Date.now());
  pruneProcessedMids();
}

function isMidProcessed(mid: string) {
  const timestamp = processedMids.get(mid);
  if (!timestamp) return false;

  if (Date.now() - timestamp > PROCESSED_MID_TTL_MS) {
    processedMids.delete(mid);
    return false;
  }

  return true;
}

function fallbackCustomerName(psid: string) {
  return `Messenger User ${psid.slice(-6)}`;
}

function parseFilenameFromDisposition(disposition: string | null) {
  if (!disposition) return null;

  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i);
  if (!match) return null;

  try {
    return decodeURIComponent(match[1].replace(/"/g, ""));
  } catch {
    return match[1].replace(/"/g, "");
  }
}

function inferFilename(url: string, mimeType: string, mid: string) {
  const urlPath = new URL(url).pathname;
  const basename = urlPath.split("/").pop();

  if (basename && basename.includes(".")) {
    return basename;
  }

  if (mimeType === "application/pdf") {
    return `messenger-${mid}.pdf`;
  }

  if (mimeType === "image/png") {
    return `messenger-${mid}.png`;
  }

  return `messenger-${mid}.jpg`;
}

export async function fetchMessengerProfile(psid: string): Promise<string> {
  const token = config.meta.pageAccessToken;
  if (!token) {
    return fallbackCustomerName(psid);
  }

  try {
    const url = new URL(`https://graph.facebook.com/${GRAPH_API_VERSION}/${psid}`);
    url.searchParams.set("fields", "first_name,last_name");
    url.searchParams.set("access_token", token);

    const response = await fetch(url);
    if (!response.ok) {
      return fallbackCustomerName(psid);
    }

    const data = (await response.json()) as {
      first_name?: string;
      last_name?: string;
    };

    const name = [data.first_name, data.last_name].filter(Boolean).join(" ");
    return name || fallbackCustomerName(psid);
  } catch {
    return fallbackCustomerName(psid);
  }
}

export async function downloadMessengerAttachment(attachmentUrl: string) {
  const token = config.meta.pageAccessToken;
  if (!token) {
    throw new Error("META_PAGE_ACCESS_TOKEN is not configured.");
  }

  const downloadUrl = new URL(attachmentUrl);
  downloadUrl.searchParams.set("access_token", token);

  const response = await fetch(downloadUrl);
  if (!response.ok) {
    throw new Error(`Failed to download Messenger attachment (${response.status}).`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const mimeType =
    response.headers.get("content-type")?.split(";")[0]?.trim() ??
    "application/octet-stream";

  const filename =
    parseFilenameFromDisposition(response.headers.get("content-disposition")) ??
    inferFilename(attachmentUrl, mimeType, "file");

  return { buffer, mimeType, filename };
}

async function processAttachment(
  psid: string,
  customerName: string,
  attachment: MessengerAttachment,
  dedupeKey: string,
) {
  if (!["file", "image"].includes(attachment.type)) {
    return;
  }

  if (isMidProcessed(dedupeKey)) {
    console.log(`Skipping duplicate Messenger attachment ${dedupeKey}`);
    return;
  }

  const attachmentUrl = attachment.payload?.url;
  if (!attachmentUrl) {
    return;
  }

  const downloaded = await downloadMessengerAttachment(attachmentUrl);
  const { mimeType, fileType } = validateFileBuffer(
    downloaded.buffer,
    downloaded.filename,
    downloaded.mimeType,
  );
  const pageCount = await countPages(downloaded.buffer, fileType);
  const stored = await storeFile(downloaded.buffer, downloaded.filename, mimeType);

  const job = await createJobFromMessenger({
    facebookPsid: psid,
    customerName,
    filename: downloaded.filename,
    fileType,
    storagePath: stored.storagePath,
    pageCount,
  });

  markMidProcessed(dedupeKey);

  console.log(
    `Messenger job created: ${job.id} for ${customerName} (${psid}) from ${dedupeKey}`,
  );
}

async function processMessagingEvent(event: MessengerEvent) {
  const psid = event.sender?.id;
  const message = event.message;
  const mid = message?.mid;

  if (!psid || !message || !mid) {
    return;
  }

  const attachments = message.attachments ?? [];
  if (attachments.length === 0) {
    return;
  }

  const customerName = await fetchMessengerProfile(psid);

  for (const [index, attachment] of attachments.entries()) {
    const dedupeKey = `${mid}:${index}`;

    try {
      await processAttachment(psid, customerName, attachment, dedupeKey);
    } catch (error) {
      console.error(`Failed to process Messenger attachment ${dedupeKey}:`, error);
    }
  }
}

export async function processMessengerWebhook(body: MessengerWebhookBody) {
  if (body.object !== "page") {
    return;
  }

  for (const entry of body.entry ?? []) {
    for (const event of entry.messaging ?? []) {
      try {
        await processMessagingEvent(event);
      } catch (error) {
        console.error("Failed to process Messenger event:", error);
      }
    }
  }
}