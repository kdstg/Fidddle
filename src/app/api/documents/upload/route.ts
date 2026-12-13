import { NextResponse } from "next/server";
import {
  isValidPdfBuffer,
  MAX_PDF_BYTES,
  StorageConfigError,
  uploadPdfBuffer,
} from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "No PDF file provided." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { success: false, error: "The selected PDF file is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: "PDF exceeds the 25MB limit. Please choose a smaller file.",
        },
        { status: 413 }
      );
    }

    const isPdfMime =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdfMime) {
      return NextResponse.json(
        { success: false, error: "Only PDF documents are supported." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!isValidPdfBuffer(buffer)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid PDF file. Header signature (%PDF-) not found.",
        },
        { status: 400 }
      );
    }

    const { url, hash } = await uploadPdfBuffer(buffer, file.name);

    return NextResponse.json({
      success: true,
      fileUrl: url,
      documentHash: hash,
      document: {
        originalFile: url,
      },
    });
  } catch (error: unknown) {
    if (error instanceof StorageConfigError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    console.error("Upload error:", error);
    const raw = error instanceof Error ? error.message : "";
    const lower = raw.toLowerCase();
    if (lower.includes("private") || lower.includes("access")) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Vercel Blob store must use Public access. Connect a Public Blob store for Fidddle.",
        },
        { status: 400 }
      );
    }
    if (lower.includes("token") || lower.includes("blob")) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Storage configuration error: check BLOB_READ_WRITE_TOKEN on this server.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: "Unable to upload PDF. Please try again.",
      },
      { status: 500 }
    );
  }
}
