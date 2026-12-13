import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getWorkspaceId } from "@/lib/session";
import { normalizeDocumentStatus } from "@/lib/status";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, context: RouteContext) {
  try {
    const workspaceId = await getWorkspaceId();
    if (!workspaceId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized workspace session." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const existing = await prisma.document.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Document not found." },
        { status: 404 }
      );
    }

    if (existing.ownerId !== workspaceId) {
      return NextResponse.json(
        { success: false, error: "Forbidden." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const nextStatus = normalizeDocumentStatus(body?.status);

    const updated = await prisma.document.update({
      where: { id },
      data: { status: nextStatus },
    });

    return NextResponse.json({
      success: true,
      document: {
        ...updated,
        status: normalizeDocumentStatus(updated.status),
      },
    });
  } catch (error: unknown) {
    console.error("Error updating document:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update document.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  try {
    const workspaceId = await getWorkspaceId();
    if (!workspaceId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized workspace session." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const existing = await prisma.document.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Document not found." },
        { status: 404 }
      );
    }

    if (existing.ownerId !== workspaceId) {
      return NextResponse.json(
        { success: false, error: "Forbidden." },
        { status: 403 }
      );
    }

    await prisma.document.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting document:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete document.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
