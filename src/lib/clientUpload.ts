import { upload } from "@vercel/blob/client";

export async function computeFileSha256(
  file: File
): Promise<string | undefined> {
  try {
    if (typeof window !== "undefined" && window.crypto?.subtle) {
      const buf = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // crypto.subtle can throw in insecure HTTP contexts; fall back gracefully
  }
  return undefined;
}

function sanitizeClientFilename(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_");
  return clean.toLowerCase().endsWith(".pdf") ? clean : `${clean || "document"}.pdf`;
}

export async function uploadPdfFromClient(file: File): Promise<{
  fileUrl: string;
  documentHash?: string;
}> {
  const documentHash = await computeFileSha256(file);
  const safeName = sanitizeClientFilename(file.name);

  try {
    const blob = await upload(`documents/${Date.now()}-${safeName}`, file, {
      access: "public",
      handleUploadUrl: "/api/documents/blob-upload",
      contentType: "application/pdf",
      multipart: file.size > 4 * 1024 * 1024,
    });

    return {
      fileUrl: blob.url,
      documentHash,
    };
  } catch (directErr: unknown) {
    // Distinguish missing BLOB_READ_WRITE_TOKEN (e.g. local dev) from real Blob errors
    let missingToken = false;
    try {
      const probe = await fetch("/api/documents/blob-upload", { method: "GET" });
      if (probe.status === 503) {
        const probeData = await probe.json().catch(() => null);
        if (probeData?.code === "MISSING_BLOB_TOKEN") {
          missingToken = true;
        }
      }
    } catch {
      // If probe itself fails due to offline/network, throw original error below
    }

    if (!missingToken) {
      const msg =
        directErr instanceof Error && directErr.message
          ? directErr.message
          : "Direct Blob upload failed. Ensure your Vercel Blob store is Public and BLOB_READ_WRITE_TOKEN is valid.";
      throw new Error(msg);
    }
  }

  // Fallback to FormData server upload (local dev or small files)
  const formData = new FormData();
  formData.append("file", file);

  const uploadRes = await fetch("/api/documents/upload", {
    method: "POST",
    body: formData,
  });

  if (uploadRes.status === 413) {
    throw new Error(
      "This PDF is over 4.5 MB. Connect a Public Vercel Blob store with BLOB_READ_WRITE_TOKEN to upload files up to 25 MB."
    );
  }

  const uploadData = await uploadRes.json().catch(() => null);

  if (!uploadRes.ok || !uploadData?.success) {
    throw new Error(uploadData?.error || "Failed to upload PDF.");
  }

  return {
    fileUrl: uploadData.fileUrl || uploadData.document?.originalFile,
    documentHash: uploadData.documentHash || documentHash,
  };
}
