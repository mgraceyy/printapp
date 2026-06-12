import { inflateSync } from "zlib";

export function detectColorMode(
  buffer: Buffer,
  fileType: "PDF" | "IMAGE",
): "BW" | "COLOR" {
  return fileType === "IMAGE" ? detectImageColor(buffer) : detectPdfColor(buffer);
}

// ─── Image ────────────────────────────────────────────────────────────────────

function detectImageColor(buffer: Buffer): "BW" | "COLOR" {
  // JPEG: FF D8
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return detectJpegColor(buffer);
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return detectPngColor(buffer);
  }
  return "COLOR";
}

function detectJpegColor(buffer: Buffer): "BW" | "COLOR" {
  // Scan for SOF (Start of Frame) markers: C0-C3, C5-C7, C9-CB, CD-CF
  // Structure after FF <SOF>: 2B length, 1B precision, 2B height, 2B width, 1B components
  for (let i = 0; i < buffer.length - 9; i++) {
    if (buffer[i] !== 0xff) continue;
    const m = buffer[i + 1];
    const isSOF =
      (m >= 0xc0 && m <= 0xc3) ||
      (m >= 0xc5 && m <= 0xc7) ||
      (m >= 0xc9 && m <= 0xcb) ||
      (m >= 0xcd && m <= 0xcf);
    if (isSOF) {
      const components = buffer[i + 9];
      return components === 1 ? "BW" : "COLOR";
    }
  }
  return "COLOR";
}

function detectPngColor(buffer: Buffer): "BW" | "COLOR" {
  // IHDR color type is at byte 25:
  // 8B signature + 4B chunk-length + 4B "IHDR" + 4B width + 4B height + 1B bit-depth + 1B color-type
  if (buffer.length < 26) return "COLOR";
  const colorType = buffer[25];
  // 0 = grayscale, 4 = grayscale+alpha → BW
  return colorType === 0 || colorType === 4 ? "BW" : "COLOR";
}

// ─── PDF ──────────────────────────────────────────────────────────────────────

const GRAY_THRESHOLD = 0.05;

function hasNonGrayRgb(r: number, g: number, b: number): boolean {
  return (
    Math.abs(r - g) > GRAY_THRESHOLD ||
    Math.abs(g - b) > GRAY_THRESHOLD ||
    Math.abs(r - b) > GRAY_THRESHOLD
  );
}

function containsColorOps(text: string): boolean {
  // "r g b rg" sets fill color; "r g b RG" sets stroke color
  const re = /([0-9]*\.?[0-9]+)\s+([0-9]*\.?[0-9]+)\s+([0-9]*\.?[0-9]+)\s+[rR][gG]\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (hasNonGrayRgb(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]))) {
      return true;
    }
  }
  return false;
}

function detectPdfColor(buffer: Buffer): "BW" | "COLOR" {
  const raw = buffer.toString("latin1");

  // CMYK is virtually never used for pure B&W documents
  if (/\/DeviceCMYK\b/.test(raw)) return "COLOR";

  // Embedded color image XObjects declare their color space in the (uncompressed)
  // object dictionary — DeviceRGB here means a real color raster image
  if (/\/ColorSpace\s*\/DeviceRGB\b/.test(raw)) return "COLOR";
  if (/\/CS\s*\/DeviceRGB\b/.test(raw)) return "COLOR";

  // Check uncompressed content streams for non-gray operators
  if (containsColorOps(raw)) return "COLOR";

  // Decompress FlateDecode streams and check those too
  // zlib header bytes: 78 01 (low), 78 9C (default), 78 DA (best)
  const streamMarker = Buffer.from("stream");
  const endMarker = Buffer.from("\nendstream");
  let pos = 0;
  let checked = 0;

  while (checked < 20 && pos < buffer.length) {
    const streamStart = buffer.indexOf(streamMarker, pos);
    if (streamStart === -1) break;

    let dataStart = streamStart + 6;
    if (buffer[dataStart] === 0x0d) dataStart++; // \r
    if (buffer[dataStart] === 0x0a) dataStart++; // \n

    const streamEnd = buffer.indexOf(endMarker, dataStart);
    if (streamEnd === -1) {
      pos = dataStart;
      continue;
    }

    const chunk = buffer.slice(dataStart, streamEnd);
    if (
      chunk.length > 2 &&
      chunk[0] === 0x78 &&
      (chunk[1] === 0x01 || chunk[1] === 0x9c || chunk[1] === 0xda)
    ) {
      try {
        const text = inflateSync(chunk).toString("latin1");
        if (containsColorOps(text)) return "COLOR";
      } catch {
        // Corrupt or non-zlib stream — skip
      }
      checked++;
    }

    pos = streamEnd + endMarker.length;
  }

  return "BW";
}
