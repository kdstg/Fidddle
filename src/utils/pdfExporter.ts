import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { SignatureField } from "@/types/document";

export interface ExportPdfOptions {
  documentHash?: string | null;
  signerName?: string | null;
  signedAt?: string | null;
}

export interface ExportPdfResult {
  bytes: Uint8Array;
  filename: string;
}

function buildDownloadFilename(outputFilename: string, isSigned: boolean): string {
  const base = outputFilename.replace(/\.pdf$/i, "").trim() || "document";
  const safeBase = base.replace(/[^a-zA-Z0-9._ -]/g, "_");
  return isSigned ? `${safeBase}-signed.pdf` : `${safeBase}.pdf`;
}

export async function buildFlattenedPdfBytes(
  file: File | string,
  fields: SignatureField[],
  options?: ExportPdfOptions
): Promise<Uint8Array> {
  let pdfBytes: ArrayBuffer;

  if (typeof file === "string") {
    const response = await fetch(file);
    if (!response.ok) {
      throw new Error(`Unable to fetch PDF (${response.status})`);
    }
    pdfBytes = await response.arrayBuffer();
  } else {
    pdfBytes = await file.arrayBuffer();
  }

  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const field of fields) {
    if (!field.isSigned || !field.signatureValue) continue;

    const pageIndex = field.page - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const { width: pageW, height: pageH } = page.getSize();

    const boxWidth = (field.width / 100) * pageW;
    const boxHeight = (field.height / 100) * pageH;
    const boxX = (field.x / 100) * pageW;
    const boxY = pageH - (field.y / 100) * pageH - boxHeight;

    const fieldType = field.type || "signature";

    if (fieldType === "date" || fieldType === "text") {
      const text = field.signatureValue.trim();
      if (!text) continue;
      const fontSize = Math.max(8, Math.min(14, boxHeight * 0.48));
      const textWidth = helvetica.widthOfTextAtSize(text, fontSize);
      const scaleAdjust =
        textWidth > boxWidth - 8 && textWidth > 0
          ? (boxWidth - 8) / textWidth
          : 1;
      const finalSize = Math.max(7, fontSize * scaleAdjust);

      page.drawText(text, {
        x: boxX + 4,
        y: boxY + Math.max(3, (boxHeight - finalSize) / 2),
        size: finalSize,
        font: helvetica,
        color: rgb(0.08, 0.08, 0.075),
        maxWidth: Math.max(20, boxWidth - 8),
      });
    } else {
      // Embed signature or initials PNG preserving aspect ratio inside the bounding box
      const isJpeg =
        field.signatureValue.startsWith("data:image/jpeg") ||
        field.signatureValue.startsWith("data:image/jpg");
      const embedded = isJpeg
        ? await pdfDoc.embedJpg(field.signatureValue)
        : await pdfDoc.embedPng(field.signatureValue);

      const dims = embedded.scale(1);
      const imgAspect = dims.width / Math.max(1, dims.height);
      const boxAspect = boxWidth / Math.max(1, boxHeight);

      let drawW = boxWidth;
      let drawH = boxHeight;
      if (imgAspect > boxAspect) {
        drawW = boxWidth;
        drawH = boxWidth / imgAspect;
      } else {
        drawH = boxHeight;
        drawW = boxHeight * imgAspect;
      }

      const drawX = boxX + (boxWidth - drawW) / 2;
      const drawY = boxY + (boxHeight - drawH) / 2;

      page.drawImage(embedded, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });
    }
  }

  // Subtle archival verification footer on the last page when signed fields exist
  const hasSignedField = fields.some((f) => f.isSigned && f.signatureValue);
  if (hasSignedField && pages.length > 0 && (options?.documentHash || options?.signerName)) {
    const lastPage = pages[pages.length - 1];
    const parts = ["Sealed with Fidddle"];
    if (options?.signerName) parts.push(`Signer: ${options.signerName}`);
    if (options?.signedAt) {
      const d = new Date(options.signedAt);
      if (!Number.isNaN(d.getTime())) {
        parts.push(`Executed: ${d.toISOString()}`);
      }
    }
    if (options?.documentHash) {
      parts.push(`SHA-256: ${options.documentHash.slice(0, 16)}...`);
    }
    lastPage.drawText(parts.join("  •  "), {
      x: 24,
      y: 14,
      size: 7.5,
      font: helvetica,
      color: rgb(0.45, 0.44, 0.42),
    });
  }

  return pdfDoc.save();
}

export async function exportSignedPdf(
  file: File | string | null,
  fields: SignatureField[],
  outputFilename: string = "Document.pdf",
  options?: ExportPdfOptions
): Promise<ExportPdfResult> {
  if (!file) {
    throw new Error("No document file available to export.");
  }

  const modifiedPdfBytes = await buildFlattenedPdfBytes(file, fields, options);
  const hasSignedField = fields.some((f) => f.isSigned && f.signatureValue);
  const downloadName = buildDownloadFilename(outputFilename, hasSignedField);

  const blob = new Blob([new Uint8Array(modifiedPdfBytes)], {
    type: "application/pdf",
  });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = downloadName;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

  return { bytes: modifiedPdfBytes, filename: downloadName };
}
