import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function generateSampleAgreementPdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([612, 792]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.08, 0.08, 0.075);
  const muted = rgb(0.38, 0.37, 0.35);
  const hairline = rgb(0.86, 0.85, 0.82);

  let y = 720;

  page.drawText("FIDDDLE ARCHIVAL SAMPLE", {
    x: 64,
    y,
    size: 9,
    font: fontBold,
    color: rgb(0.11, 0.31, 0.85),
  });
  y -= 28;

  page.drawText("Mutual Consulting & Non-Disclosure Agreement", {
    x: 64,
    y,
    size: 20,
    font: fontBold,
    color: ink,
  });
  y -= 20;

  page.drawText("Effective Date: December 2026  •  Reference: FID-SAMPLE-01", {
    x: 64,
    y,
    size: 10,
    font: fontRegular,
    color: muted,
  });
  y -= 18;

  page.drawLine({
    start: { x: 64, y },
    end: { x: 548, y },
    thickness: 0.75,
    color: hairline,
  });
  y -= 28;

  const paragraphs = [
    "1. Purpose & Scope. This Agreement governs the confidential exchange of product specifications, architectural designs, and commercial proposals between the Disclosing Party and the Receiving Party for the purpose of evaluating a collaborative engagement.",
    "2. Confidentiality Obligations. Each party agrees to safeguard Confidential Information using the same degree of care it uses to protect its own proprietary materials, and not less than reasonable care, for a period of three (3) years from disclosure.",
    "3. Electronic Execution. Both parties consent to executing this Agreement electronically. Digital signatures affixed hereto carry the same legal weight and enforceability as handwritten signatures under applicable electronic signature laws.",
    "4. Entire Agreement. This document constitutes the complete understanding between the parties regarding the subject matter herein and supersedes all prior discussions.",
  ];

  for (const para of paragraphs) {
    const words = para.split(" ");
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (fontRegular.widthOfTextAtSize(test, 10.5) > 484) {
        page.drawText(line, { x: 64, y, size: 10.5, font: fontRegular, color: ink });
        y -= 16;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) {
      page.drawText(line, { x: 64, y, size: 10.5, font: fontRegular, color: ink });
      y -= 28;
    }
  }

  y -= 36;
  page.drawLine({
    start: { x: 64, y },
    end: { x: 548, y },
    thickness: 0.75,
    color: hairline,
  });
  y -= 34;

  // Two clean signature blocks at the bottom
  page.drawText("SIGNER / RECIPIENT ACKNOWLEDGEMENT", {
    x: 64,
    y,
    size: 8.5,
    font: fontBold,
    color: muted,
  });

  y -= 66;
  page.drawLine({
    start: { x: 64, y },
    end: { x: 290, y },
    thickness: 0.75,
    color: muted,
  });
  page.drawText("Authorized Signature", {
    x: 64,
    y: y - 14,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  page.drawLine({
    start: { x: 336, y },
    end: { x: 548, y },
    thickness: 0.75,
    color: muted,
  });
  page.drawText("Date Signed", {
    x: 336,
    y: y - 14,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  y -= 56;
  page.drawLine({
    start: { x: 64, y },
    end: { x: 290, y },
    thickness: 0.75,
    color: muted,
  });
  page.drawText("Full Name & Title", {
    x: 64,
    y: y - 14,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  return pdfDoc.save();
}
