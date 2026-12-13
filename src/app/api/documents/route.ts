import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachWorkspaceCookie,
  getOrCreateWorkspaceId,
  getWorkspaceId,
} from "@/lib/session";
import {
  normalizeDocumentStatus,
  normalizeFieldType,
  normalizeRecipientStatus,
} from "@/lib/status";

export async function GET() {
  try {
    const workspaceId = await getWorkspaceId();
    if (!workspaceId) {
      return NextResponse.json({ success: true, documents: [] }, { status: 200 });
    }

    const documents = await prisma.document.findMany({
      where: { ownerId: workspaceId },
      include: {
        recipients: true,
        fields: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const normalized = documents.map((doc) => ({
      ...doc,
      status: normalizeDocumentStatus(doc.status),
      recipients: doc.recipients.map((r) => ({
        ...r,
        status: normalizeRecipientStatus(r.status),
      })),
      fields: doc.fields.map((f) => ({
        ...f,
        type: normalizeFieldType(f.type),
      })),
    }));

    return NextResponse.json(
      { success: true, documents: normalized },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Error fetching documents:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      title,
      originalFileUrl,
      documentHash,
      senderName,
      senderEmail,
      recipientName,
      recipientEmail,
      fields,
    } = body;

    if (!title || !originalFileUrl || !Array.isArray(fields) || fields.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Document title, PDF file URL, and at least one field are required.",
        },
        { status: 400 }
      );
    }

    const { id: workspaceId, isNew } = await getOrCreateWorkspaceId();

    const document = await prisma.document.create({
      data: {
        ownerId: workspaceId,
        title: String(title),
        originalFile: String(originalFileUrl),
        documentHash: documentHash ? String(documentHash) : null,
        senderName:
          typeof senderName === "string" && senderName.trim()
            ? senderName.trim()
            : "Document Sender",
        senderEmail:
          typeof senderEmail === "string" && senderEmail.trim()
            ? senderEmail.trim()
            : null,
        status: "pending",
        recipients: {
          create: {
            name:
              typeof recipientName === "string" && recipientName.trim()
                ? recipientName.trim()
                : "Signer",
            email:
              typeof recipientEmail === "string" ? recipientEmail.trim() : "",
            status: "pending",
          },
        },
        fields: {
          create: fields.map(
            (f: {
              type?: string;
              page: number;
              x: number;
              y: number;
              width: number;
              height: number;
              label?: string;
            }) => ({
              type: normalizeFieldType(f.type),
              page: Number(f.page) || 1,
              x: Number(f.x) || 0,
              y: Number(f.y) || 0,
              width: Number(f.width) || 20,
              height: Number(f.height) || 6,
              label: f.label || "Signature",
              isSigned: false,
            })
          ),
        },
      },
      include: {
        recipients: true,
        fields: true,
      },
    });

    const recipient = document.recipients[0];

    const response = NextResponse.json({
      success: true,
      documentId: document.id,
      signingToken: recipient.token,
      signingUrl: `/sign/${recipient.token}`,
      documentHash: document.documentHash,
    });

    if (isNew) {
      attachWorkspaceCookie(response, workspaceId);
    }

    return response;
  } catch (error: unknown) {
    console.error("Error creating document:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
