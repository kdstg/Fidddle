import { put } from "@vercel/blob";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

export const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25MB

export class StorageConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}

export function isValidPdfBuffer(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  const headerSlice = buffer.subarray(0, 1024).toString("latin1");
  return headerSlice.includes("%PDF-");
}

export function computeSha256(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export function sanitizePdfFilename(filename: string): string {
  const base = filename
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_");
  if (base.toLowerCase().endsWith(".pdf")) {
    return base;
  }
  return `${base || "document"}.pdf`;
}

export async function uploadPdfBuffer(
  buffer: Buffer,
  filename: string
): Promise<{ url: string; hash: string }> {
  const hash = computeSha256(buffer);
  const cleanName = sanitizePdfFilename(filename);
  const uniqueName = `${Date.now()}-${cleanName}`;

  if (
    process.env.BLOB_READ_WRITE_TOKEN ||
    process.env.BLOB_STORE_ID ||
    process.env.VERCEL
  ) {
    const blob = await put(`documents/${uniqueName}`, buffer, {
      access: "public",
      contentType: "application/pdf",
      addRandomSuffix: true,
    });
    return { url: blob.url, hash };
  }

  if (process.env.NODE_ENV !== "production") {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, uniqueName), buffer);
    return { url: `/uploads/${uniqueName}`, hash };
  }

  throw new StorageConfigError(
    "Cloud file storage is not configured. Set BLOB_READ_WRITE_TOKEN in your environment variables."
  );
}
