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
    const message =
      error instanceof Error ? error.message : "Upload failed.";
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
