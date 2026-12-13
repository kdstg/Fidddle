import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      {
        configured: false,
        code: "MISSING_BLOB_TOKEN",
        error: "Direct Blob upload requires BLOB_READ_WRITE_TOKEN.",
      },
      { status: 503 }
    );
  }
  return NextResponse.json({ configured: true, code: "OK" }, { status: 200 });
}

export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      {
        error: "Direct Blob upload requires BLOB_READ_WRITE_TOKEN.",
        code: "MISSING_BLOB_TOKEN",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as HandleUploadBody;

    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => {
        return {
          allowedContentTypes: ["application/pdf"],
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // Non-blocking no-op so local/preview callbacks never crash document flow
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error: unknown) {
    console.error("Blob upload token error:", error);
    const raw = error instanceof Error ? error.message : "";
    const lower = raw.toLowerCase();

    if (lower.includes("private") || lower.includes("access")) {
      return NextResponse.json(
        {
          error:
            "Vercel Blob store access mismatch. Connect a Public Vercel Blob store for Fidddle.",
          code: "BLOB_ACCESS_ERROR",
        },
        { status: 400 }
      );
    }

    if (lower.includes("token")) {
      return NextResponse.json(
        {
          error:
            "Invalid or missing BLOB_READ_WRITE_TOKEN. Check your Vercel Blob environment variables.",
          code: "INVALID_BLOB_TOKEN",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: raw && raw.length < 160 ? raw : "Could not authorize direct Blob upload.",
        code: "BLOB_UPLOAD_ERROR",
      },
      { status: 400 }
    );
  }
}
