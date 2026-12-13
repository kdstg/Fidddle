import { NextResponse } from "next/server";
import path from "path";
import {
  isValidPdfBuffer,
  MAX_PDF_BYTES,
  sanitizePdfFilename,
  StorageConfigError,
  uploadPdfBuffer,
} from "@/lib/storage";

function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (/^(10\.|192\.168\.|169\.254\.|127\.)/.test(lower)) return true;
  const match172 = lower.match(/^172\.(\d+)\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";

    if (!rawUrl) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid HTTPS PDF URL." },
        { status: 400 }
      );
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid URL format." },
        { status: 400 }
      );
    }

    if (parsed.protocol !== "https:") {
      return NextResponse.json(
        { success: false, error: "Only HTTPS URLs are allowed." },
        { status: 400 }
      );
    }

    if (isPrivateOrLocalHost(parsed.hostname)) {
      return NextResponse.json(
        { success: false, error: "Private or local network URLs are not allowed." },
        { status: 400 }
      );
    }

    const upstream = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(12000),
      headers: { Accept: "application/pdf,*/*;q=0.8" },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        {
          success: false,
          error: `Could not fetch URL (HTTP ${upstream.status}).`,
        },
        { status: 400 }
      );
    }

    const contentLengthHeader = upstream.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_PDF_BYTES) {
      return NextResponse.json(
        { success: false, error: "Remote PDF exceeds the 25MB size limit." },
        { status: 413 }
      );
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_PDF_BYTES) {
      return NextResponse.json(
        { success: false, error: "Remote PDF exceeds the 25MB size limit." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(arrayBuffer);
    if (!isValidPdfBuffer(buffer)) {
      return NextResponse.json(
        {
          success: false,
          error: "The remote URL did not return a valid PDF document.",
        },
        { status: 400 }
      );
    }

    const rawBase = path.basename(parsed.pathname) || "imported-document.pdf";
    const title = sanitizePdfFilename(decodeURIComponent(rawBase));
    const { url, hash } = await uploadPdfBuffer(buffer, title);

    return NextResponse.json({
      success: true,
      fileUrl: url,
      documentHash: hash,
      title,
    });
  } catch (error: unknown) {
    if (error instanceof StorageConfigError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Failed to import PDF from URL.";
    console.error("Import URL error:", error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
