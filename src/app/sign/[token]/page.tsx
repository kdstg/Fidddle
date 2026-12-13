import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { RecipientSigningClient } from "@/components/editor/RecipientSigningClient";
import {
  normalizeDocumentStatus,
  normalizeFieldType,
  normalizeRecipientStatus,
} from "@/lib/status";
import { SignatureField } from "@/types/document";

interface PageProps {
  params: Promise<{
    token: string;
  }>;
}

export default async function SignPage({ params }: PageProps) {
  const { token } = await params;

  if (!token) {
    notFound();
  }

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
    notFound();
  }

  const docStatus = normalizeDocumentStatus(recipient.document.status);
  const recStatus = normalizeRecipientStatus(recipient.status);
  const effectiveStatus =
    docStatus === "revoked"
      ? "revoked"
      : docStatus === "signed" || recStatus === "signed"
      ? "signed"
      : "pending";

  const formattedFields: SignatureField[] = recipient.document.fields.map(
    (field) => ({
      id: field.id,
      type: normalizeFieldType(field.type),
      page: field.page,
      x: field.x,
      y: field.y,
      width: field.width,
      height: field.height,
      label: field.label || undefined,
      isSigned: field.isSigned,
      signatureValue: field.signatureValue || undefined,
    })
  );

  return (
    <RecipientSigningClient
      file={recipient.document.completedFile || recipient.document.originalFile}
      documentName={recipient.document.title}
      senderName={recipient.document.senderName || "Document Sender"}
      recipientName={recipient.name || "Signer"}
      documentHash={recipient.document.documentHash}
      initialStatus={effectiveStatus}
      signedAt={recipient.signedAt ? recipient.signedAt.toISOString() : null}
      initialFields={formattedFields}
      onCompleteDocument={async (signedFields) => {
        "use server";

        const current = await prisma.recipient.findUnique({
          where: { token },
          include: { document: true },
        });

        if (!current || !current.document) {
          throw new Error("Signing link no longer exists.");
        }

        const latestDocStatus = normalizeDocumentStatus(current.document.status);
        const latestRecStatus = normalizeRecipientStatus(current.status);

        if (latestDocStatus === "revoked") {
          throw new Error("This signing link has been revoked by the sender.");
        }

        if (latestDocStatus === "signed" || latestRecStatus === "signed") {
          throw new Error("This document has already been sealed.");
        }

        for (const field of signedFields) {
          await prisma.signatureField.updateMany({
            where: {
              id: field.id,
              documentId: current.documentId,
            },
            data: {
              isSigned: Boolean(field.isSigned),
              signatureValue: field.signatureValue || null,
            },
          });
        }

        await prisma.recipient.update({
          where: { id: current.id },
          data: {
            status: "signed",
            signedAt: new Date(),
          },
        });

        await prisma.document.update({
          where: { id: current.documentId },
          data: {
            status: "signed",
          },
        });
      }}
    />
  );
}
