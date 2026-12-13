import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  normalizeDocumentStatus,
  normalizeFieldType,
  normalizeRecipientStatus,
} from "@/lib/status";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    const recipient = await prisma.recipient.findUnique({
      where: { token },
      include: {
        document: {
          include: {
            fields: true,
          },
        },
      },
    });

    if (!recipient || !recipient.document) {
      return NextResponse.json(
        { error: "Invalid or expired signing link." },
        { status: 404 }
      );
    }

    const docStatus = normalizeDocumentStatus(recipient.document.status);
    const recStatus = normalizeRecipientStatus(recipient.status);

    return NextResponse.json({
      documentName: recipient.document.title,
      senderName: recipient.document.senderName,
      documentHash: recipient.document.documentHash,
      fileUrl: recipient.document.completedFile || recipient.document.originalFile,
      status: docStatus,
      isRevoked: docStatus === "revoked",
      isCompleted: docStatus === "signed" || recStatus === "signed",
      recipient: {
        name: recipient.name,
        email: recipient.email,
        status: recStatus,
        signedAt: recipient.signedAt,
      },
      fields: recipient.document.fields.map((f) => ({
        ...f,
        type: normalizeFieldType(f.type),
      })),
    });
  } catch (error) {
    console.error("Error fetching signing payload:", error);
    return NextResponse.json(
      { error: "Unable to load signing request. Please try again." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    const body = await req.json();
    const { signedFields, completedFileUrl } = body;

    const recipient = await prisma.recipient.findUnique({
      where: { token },
      include: { document: true },
    });

    if (!recipient || !recipient.document) {
      return NextResponse.json(
        { error: "Invalid recipient token." },
        { status: 404 }
      );
    }

    const docStatus = normalizeDocumentStatus(recipient.document.status);
    const recStatus = normalizeRecipientStatus(recipient.status);

    if (docStatus === "revoked") {
      return NextResponse.json(
        { error: "This signing link has been revoked by the sender." },
        { status: 403 }
      );
    }

    if (docStatus === "signed" || recStatus === "signed") {
      return NextResponse.json(
        { error: "This document has already been signed and sealed." },
        { status: 409 }
      );
    }

    if (Array.isArray(signedFields)) {
      for (const field of signedFields) {
        if (field?.id && field?.isSigned && field?.signatureValue) {
          await prisma.signatureField.updateMany({
            where: {
              id: String(field.id),
              documentId: recipient.documentId,
            },
            data: {
              isSigned: true,
              signatureValue: String(field.signatureValue),
            },
          });
        }
      }
    }

    await prisma.recipient.update({
      where: { id: recipient.id },
      data: {
        status: "signed",
        signedAt: new Date(),
      },
    });

    await prisma.document.update({
      where: { id: recipient.documentId },
      data: {
        status: "signed",
        completedFile:
          typeof completedFileUrl === "string" && completedFileUrl
            ? completedFileUrl
            : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Document successfully signed and sealed.",
    });
  } catch (error) {
    console.error("Error submitting signatures:", error);
    return NextResponse.json(
      { error: "Unable to save completed signature. Please try again." },
      { status: 500 }
    );
  }
}
