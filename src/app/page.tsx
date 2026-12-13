"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { LandingPage } from "@/components/landing/LandingPage";
import type { SenderConfirmPayload } from "@/components/editor/SenderWorkspace";
import { SignLinkModal } from "@/components/modals/SignLinkModal";
import { DocumentDetailModal } from "@/components/modals/DocumentDetailModal";
import { useToast } from "@/components/ui/ToastProvider";

const SenderWorkspace = dynamic(
  () =>
    import("@/components/editor/SenderWorkspace").then(
      (mod) => mod.SenderWorkspace
    ),
  { ssr: false }
);

const DocumentPreviewModal = dynamic(
  () =>
    import("@/components/modals/DocumentPreviewModal").then(
      (mod) => mod.DocumentPreviewModal
    ),
  { ssr: false }
);
import { DocumentLog, SignatureField } from "@/types/document";
import {
  formatDocumentTimestamp,
  normalizeDocumentStatus,
  normalizeFieldType,
} from "@/lib/status";
import { exportSignedPdf } from "@/utils/pdfExporter";

interface ActiveDraft {
  file: File | string;
  title: string;
  uploadedUrl?: string;
  documentHash?: string;
}

interface ApiDocumentPayload {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  originalFile: string;
  completedFile?: string | null;
  documentHash?: string | null;
  senderName?: string;
  senderEmail?: string | null;
  recipients?: Array<{
    token?: string;
    name?: string;
    email?: string;
    signedAt?: string | null;
  }>;
  fields?: Array<{
    id: string;
    type?: string;
    page: number;
    x: number;
    y: number;
    width: number;
    height: number;
    label?: string | null;
    isSigned?: boolean;
    signatureValue?: string | null;
  }>;
}

export default function Home() {
  const toast = useToast();

  const [activeDraft, setActiveDraft] = useState<ActiveDraft | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [shareState, setShareState] = useState<{
    signingUrl: string;
    documentName: string;
    senderName: string;
    recipientEmail: string;
  } | null>(null);

  const [documents, setDocuments] = useState<DocumentLog[]>([]);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentLog | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentLog | null>(null);

  const mapApiDoc = useCallback((doc: ApiDocumentPayload): DocumentLog => {
    const rec = doc.recipients?.[0];
    const token = rec?.token || "";
    const fields: SignatureField[] = (doc.fields || []).map((f) => ({
      id: f.id,
      type: normalizeFieldType(f.type),
      page: f.page,
      x: f.x,
      y: f.y,
      width: f.width,
      height: f.height,
      label: f.label || undefined,
      isSigned: Boolean(f.isSigned),
      signatureValue: f.signatureValue || undefined,
    }));

    return {
      id: doc.id,
      title: doc.title,
      signingToken: token,
      signingUrl: token ? `/sign/${token}` : "",
      status: normalizeDocumentStatus(doc.status),
      createdAt: formatDocumentTimestamp(doc.createdAt),
      rawCreatedAt: doc.createdAt,
      originalFile: doc.originalFile,
      completedFile: doc.completedFile || null,
      documentHash: doc.documentHash || null,
      senderName: doc.senderName || "Document Sender",
      senderEmail: doc.senderEmail || null,
      recipientName: rec?.name || "Signer",
      recipientEmail: rec?.email || "",
      signedAt: rec?.signedAt || null,
      fields,
    };
  }, []);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents");
      if (!res.ok) return;
      const data = await res.json();
      const formattedDocs: DocumentLog[] = (data.documents || []).map(mapApiDoc);
      setDocuments(formattedDocs);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  }, [mapApiDoc]);

  useEffect(() => {
    let active = true;
    fetch("/api/documents")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const formattedDocs: DocumentLog[] = (data.documents || []).map(mapApiDoc);
        setDocuments(formattedDocs);
      })
      .catch((err) => {
        console.error("Failed to fetch documents:", err);
      });
    return () => {
      active = false;
    };
  }, [mapApiDoc]);

  const handleUseSamplePdf = async () => {
    try {
      const res = await fetch("/api/documents/sample");
      if (!res.ok) throw new Error("Could not load sample PDF.");
      const blob = await res.blob();
      const sampleFile = new File([blob], "Fidddle-Sample-Agreement.pdf", {
        type: "application/pdf",
      });
      setActiveDraft({
        file: sampleFile,
        title: sampleFile.name,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load sample agreement.";
      toast.error(msg);
    }
  };

  const handleConfirmDocument = async (payload: SenderConfirmPayload) => {
    if (!activeDraft) return;
    setIsSubmitting(true);

    try {
      let fileUrl = activeDraft.uploadedUrl;
      let documentHash = activeDraft.documentHash;

      if (!fileUrl) {
        if (typeof activeDraft.file === "string") {
          fileUrl = activeDraft.file;
        } else {
          const formData = new FormData();
          formData.append("file", activeDraft.file);

          const uploadRes = await fetch("/api/documents/upload", {
            method: "POST",
            body: formData,
          });
          const uploadData = await uploadRes.json();

          if (!uploadRes.ok || !uploadData.success) {
            throw new Error(uploadData.error || "Failed to upload PDF.");
          }

          fileUrl = uploadData.fileUrl || uploadData.document?.originalFile;
          documentHash = uploadData.documentHash;
        }
      }

      const docRes = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeDraft.title,
          originalFileUrl: fileUrl,
          documentHash,
          senderName: payload.senderName,
          recipientName: payload.recipientName,
          recipientEmail: payload.recipientEmail,
          fields: payload.fields,
        }),
      });

      const docData = await docRes.json();
      if (!docRes.ok || !docData.success) {
        throw new Error(docData.error || "Failed to save document.");
      }

      const newLog: DocumentLog = {
        id: docData.documentId,
        title: activeDraft.title,
        signingToken: docData.signingToken,
        signingUrl: docData.signingUrl,
        status: "pending",
        createdAt: formatDocumentTimestamp(new Date()),
        originalFile: fileUrl || "",
        documentHash: docData.documentHash || documentHash || null,
        senderName: payload.senderName,
        recipientName: payload.recipientName,
        recipientEmail: payload.recipientEmail,
        fields: payload.fields,
      };

      setDocuments((prev) => [newLog, ...prev]);
      setShareState({
        signingUrl: docData.signingUrl,
        documentName: activeDraft.title,
        senderName: payload.senderName,
        recipientEmail: payload.recipientEmail,
      });
      setActiveDraft(null);
      toast.success("Signing link generated.");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not create signing link.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeDoc = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "revoked" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to revoke document.");
      }

      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, status: "revoked" } : d))
      );
      setSelectedDoc((prev) =>
        prev && prev.id === docId ? { ...prev, status: "revoked" } : prev
      );
      toast.success("Signing link revoked.");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not revoke signing link.";
      toast.error(msg);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete document.");
      }

      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setSelectedDoc(null);
      toast.success("Document deleted.");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not delete document.";
      toast.error(msg);
    }
  };

  const handleDownloadDoc = async (doc: DocumentLog) => {
    try {
      const fileSource = doc.completedFile || doc.originalFile;
      const result = await exportSignedPdf(fileSource, doc.fields, doc.title, {
        documentHash: doc.documentHash,
        signerName: doc.recipientName,
        signedAt: doc.signedAt,
      });
      toast.success(`Downloaded ${result.filename}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to download PDF.";
      toast.error(msg);
    }
  };

  return (
    <main className="relative min-h-dvh w-full bg-[#F8F9FC]">
      <LandingPage
        onFileSelect={(selectedFile) =>
          setActiveDraft({ file: selectedFile, title: selectedFile.name })
        }
        onImportedUrlFile={({ fileUrl, title, documentHash }) =>
          setActiveDraft({
            file: fileUrl,
            title,
            uploadedUrl: fileUrl,
            documentHash,
          })
        }
        onUseSamplePdf={handleUseSamplePdf}
        documents={documents}
        isActivityOpen={isActivityOpen}
        onToggleActivity={() => {
          setIsActivityOpen((v) => !v);
          if (!isActivityOpen) fetchDocuments();
        }}
        onCloseActivity={() => setIsActivityOpen(false)}
        onSelectDoc={(doc) => {
          setSelectedDoc(doc);
          setIsActivityOpen(false);
        }}
        isWorkspaceBusy={
          Boolean(activeDraft) ||
          Boolean(shareState) ||
          Boolean(selectedDoc) ||
          Boolean(previewDoc)
        }
      />

      {activeDraft && (
        <SenderWorkspace
          file={activeDraft.file}
          documentName={activeDraft.title}
          isSubmitting={isSubmitting}
          onClose={() => setActiveDraft(null)}
          onConfirm={handleConfirmDocument}
        />
      )}

      <SignLinkModal
        isOpen={Boolean(shareState)}
        signingUrl={shareState?.signingUrl || ""}
        documentName={shareState?.documentName}
        senderName={shareState?.senderName}
        initialRecipientEmail={shareState?.recipientEmail}
        onClose={() => setShareState(null)}
      />

      <DocumentDetailModal
        isOpen={Boolean(selectedDoc)}
        doc={selectedDoc}
        onClose={() => setSelectedDoc(null)}
        onRevoke={handleRevokeDoc}
        onDelete={handleDeleteDoc}
        onPreview={(doc) => setPreviewDoc(doc)}
        onDownload={handleDownloadDoc}
      />

      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        title={previewDoc?.title || "Document"}
        fileUrl={
          previewDoc ? previewDoc.completedFile || previewDoc.originalFile : null
        }
        fields={previewDoc?.fields || []}
        onClose={() => setPreviewDoc(null)}
        onDownload={previewDoc ? () => handleDownloadDoc(previewDoc) : undefined}
      />
    </main>
  );
}
