export async function countPages(buffer: Buffer, fileType: "PDF" | "IMAGE"): Promise<number> {
  if (fileType === "IMAGE") {
    return 1;
  }

  try {
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const pages = pdf.getPageCount();
    return pages > 0 ? pages : 1;
  } catch {
    const match = buffer.toString("latin1").match(/\/Type\s*\/Page\b/g);
    return match && match.length > 0 ? match.length : 1;
  }
}