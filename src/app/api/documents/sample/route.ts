import { NextResponse } from "next/server";
import { generateSampleAgreementPdf } from "@/lib/samplePdf";

export async function GET() {
  try {
    const pdfBytes = await generateSampleAgreementPdf();
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="Fidddle-Sample-Agreement.pdf"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Sample PDF generation failed:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate sample PDF." },
      { status: 500 }
    );
  }
}
