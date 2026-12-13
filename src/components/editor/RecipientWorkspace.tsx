"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Layers,
  Minus,
  Plus,
  Shield,
  X,
} from "lucide-react";
import { DocumentStatus, SignatureField } from "@/types/document";
import { DocumentCanvas } from "./DocumentCanvas";
import { PageThumbnailSidebar } from "./PageThumbnailSidebar";
import { SignatureCaptureModal } from "./SignatureCaptureModal";
import { DocumentPreviewModal } from "@/components/modals/DocumentPreviewModal";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { FidddleLogo } from "@/components/ui/FidddleLogo";
import { useToast } from "@/components/ui/ToastProvider";
import { exportSignedPdf } from "@/utils/pdfExporter";

export interface RecipientWorkspaceProps {
  file?: File | string | null;
  documentName?: string;
  senderName?: string;
  recipientName?: string;
  documentHash?: string | null;
  initialStatus?: DocumentStatus;
  signedAt?: string | null;
  initialFields?: SignatureField[];
  onCompleteDocument?: (signedFields: SignatureField[]) => Promise<void> | void;
  onClose?: () => void;
}

const LOCAL_STORAGE_SIG_KEY = "fidddle_saved_user_signature";
const LEGACY_SIG_KEY = "kds_saved_user_signature";
const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(min-width: 768px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false
  );
}

export const RecipientWorkspace: React.FC<RecipientWorkspaceProps> = ({
  file,
  documentName = "Agreement.pdf",
  senderName = "Document Sender",
  recipientName = "Signer",
  documentHash,
  initialStatus = "pending",
  signedAt: initialSignedAt,
  initialFields = [],
  onCompleteDocument,
  onClose,
}) => {
  const toast = useToast();
  const isDesktop = useIsDesktop();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [fields, setFields] = useState<SignatureField[]>(initialFields);
  const [activeFieldIndex, setActiveFieldIndex] = useState<number | null>(null);
  const [showMobilePages, setShowMobilePages] = useState(false);

  const [status, setStatus] = useState<DocumentStatus>(initialStatus);
  const [completedAt, setCompletedAt] = useState<string | null>(
    initialSignedAt || null
  );

  // Signature / Text / Date modals
  const [isSigModalOpen, setIsSigModalOpen] = useState(false);
  const [targetFieldId, setTargetFieldId] = useState<string | null>(null);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);

  const [textModalField, setTextModalField] = useState<SignatureField | null>(
    null
  );
  const [textDraft, setTextDraft] = useState("");

  const [isConfirmSealOpen, setIsConfirmSealOpen] = useState(false);
  const [isSealing, setIsSealing] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") return;
      const stored =
        localStorage.getItem(LOCAL_STORAGE_SIG_KEY) ||
        localStorage.getItem(LEGACY_SIG_KEY);
      if (stored) setSavedSignature(stored);
    });
    return () => {
      active = false;
    };
  }, []);

  const totalBlocks = fields.length;
  const completedBlocks = fields.filter((f) => f.isSigned).length;
  const isDocumentFullySigned = totalBlocks > 0 && completedBlocks === totalBlocks;

  const updateFieldValue = (fieldId: string, value: string) => {
    setFields((prev) =>
      prev.map((f) =>
        f.id === fieldId ? { ...f, isSigned: true, signatureValue: value } : f
      )
    );
  };

  const handleSignFieldClick = (fieldId: string) => {
    const target = fields.find((f) => f.id === fieldId);
    if (!target) return;

    const fieldType = target.type || "signature";

    if (fieldType === "date") {
      const formattedToday = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });
      if (!target.isSigned) {
        updateFieldValue(fieldId, formattedToday);
        toast.success(`Stamped date: ${formattedToday}`);
      } else {
        setTextModalField(target);
        setTextDraft(target.signatureValue || formattedToday);
      }
      return;
    }

    if (fieldType === "text") {
      setTextModalField(target);
      setTextDraft(target.signatureValue || "");
      return;
    }

    setTargetFieldId(fieldId);
    setIsSigModalOpen(true);
  };

  const handleSaveModalSignature = (sigDataUrl: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_SIG_KEY, sigDataUrl);
    }
    setSavedSignature(sigDataUrl);
    if (targetFieldId) {
      updateFieldValue(targetFieldId, sigDataUrl);
    }
  };

  const handleSaveTextField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textModalField) return;
    const trimmed = textDraft.trim();
    if (!trimmed) {
      toast.error("Please enter a value.");
      return;
    }
    updateFieldValue(textModalField.id, trimmed);
    setTextModalField(null);
    setTextDraft("");
  };

  const handleNextUnsignedField = () => {
    if (fields.length === 0) return;
    const nextUnsignedIdx = fields.findIndex((f) => !f.isSigned);
    const idx =
      nextUnsignedIdx !== -1
        ? nextUnsignedIdx
        : activeFieldIndex === null || activeFieldIndex >= fields.length - 1
          ? 0
          : activeFieldIndex + 1;

    setActiveFieldIndex(idx);
    const field = fields[idx];
    if (field) {
      setCurrentPage(field.page);
      handleSignFieldClick(field.id);
    }
  };

  const handlePrevBlock = () => {
    if (fields.length === 0) return;
    const nextIdx =
      activeFieldIndex === null || activeFieldIndex <= 0
        ? fields.length - 1
        : activeFieldIndex - 1;
    setActiveFieldIndex(nextIdx);
    if (fields[nextIdx]) setCurrentPage(fields[nextIdx].page);
  };

  const handleNextBlock = () => {
    if (fields.length === 0) return;
    const nextIdx =
      activeFieldIndex === null || activeFieldIndex >= fields.length - 1
        ? 0
        : activeFieldIndex + 1;
    setActiveFieldIndex(nextIdx);
    if (fields[nextIdx]) setCurrentPage(fields[nextIdx].page);
  };

  const handleSealDocument = async () => {
    if (!isDocumentFullySigned) return;
    setIsSealing(true);
    try {
      await onCompleteDocument?.(fields);
      setCompletedAt(new Date().toISOString());
      setStatus("signed");
      setIsConfirmSealOpen(false);
      toast.success("Document signed and sealed.");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save signature.";
      toast.error(msg);
    } finally {
      setIsSealing(false);
    }
  };

  const handleDownloadSigned = async () => {
    if (!file) {
      toast.error("No PDF file is attached to this document.");
      return;
    }
    setIsDownloading(true);
    try {
      const result = await exportSignedPdf(file, fields, documentName, {
        documentHash,
        signerName: recipientName,
        signedAt: completedAt,
      });
      toast.success(`Downloaded ${result.filename}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not export signed PDF.";
      toast.error(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  // STATE 1: REVOKED LINK
  if (status === "revoked") {
    return (
      <div className="min-h-dvh w-full bg-[#F8F9FC] text-[#111318] flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[480px] fid-paper-card rounded-[24px] p-7 sm:p-9 text-center flex flex-col items-center gap-5">
          <div className="w-12 h-12 rounded-full bg-[rgba(220,38,38,0.10)] text-[#DC2626] flex items-center justify-center">
            <Ban size={22} strokeWidth={1.75} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-[20px] font-medium text-[#111318] tracking-[-0.015em]">
              Signing link revoked
            </h1>
            <p className="text-[14px] text-[rgba(17,19,24,0.64)] leading-relaxed">
              This signing request for{" "}
              <span className="font-medium text-[#111318]">{documentName}</span>{" "}
              was deactivated by the sender and is no longer accepting signatures.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-[#111318] text-white text-[14px] font-medium hover:bg-[#1E222B] transition-colors"
          >
            Return to Fidddle
          </Link>
        </div>
      </div>
    );
  }

  // STATE 2: ALREADY SIGNED / SEALED RECEIPT
  if (status === "signed") {
    const formattedDate = completedAt
      ? new Date(completedAt).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
      : "Completed";

    return (
      <div className="min-h-dvh w-full bg-[#F8F9FC] text-[#111318] flex flex-col items-center justify-center p-4 sm:p-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: FID_EASE }}
          className="w-full max-w-[540px] fid-paper-card rounded-[24px] p-6 sm:p-9 flex flex-col gap-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[rgba(21,128,61,0.10)] text-[#15803D] flex items-center justify-center shrink-0">
                <CheckCircle2 size={22} strokeWidth={1.75} />
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#15803D]">
                  Agreement Sealed
                </span>
                <h1 className="text-[19px] font-medium text-[#111318] tracking-[-0.015em] break-words">
                  {documentName}
                </h1>
              </div>
            </div>
            {onClose && (
              <IconButton
                variant="stone"
                size="md"
                label="Close"
                onClick={onClose}
                icon={<X size={18} strokeWidth={1.75} />}
              />
            )}
          </div>

          <div className="fid-recessed-tile rounded-[18px] p-4 space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[rgba(17,19,24,0.58)]">Signed by</span>
              <span className="font-medium text-[#111318]">{recipientName}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[rgba(17,19,24,0.58)]">Sender</span>
              <span className="font-medium text-[#111318]">{senderName}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[rgba(17,19,24,0.58)]">Timestamp</span>
              <span className="font-mono tabular-nums text-[#111318]">
                {formattedDate}
              </span>
            </div>
            {documentHash && (
              <div className="pt-1 flex items-center justify-between gap-3">
                <span className="text-[rgba(17,19,24,0.58)] inline-flex items-center gap-1">
                  <Shield size={12} strokeWidth={1.75} />
                  SHA-256
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[rgba(17,19,24,0.68)] truncate max-w-[240px]">
                  {documentHash}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <Button
              variant="paper"
              size="lg"
              onClick={() => setIsPreviewOpen(true)}
              icon={<Eye size={16} strokeWidth={1.75} />}
              className="flex-1"
            >
              Preview
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={isDownloading}
              onClick={handleDownloadSigned}
              icon={<Download size={16} strokeWidth={1.75} />}
              className="flex-1"
            >
              {isDownloading ? "Exporting..." : "Download Signed PDF"}
            </Button>
          </div>
        </motion.div>

        <DocumentPreviewModal
          isOpen={isPreviewOpen}
          title={documentName}
          fileUrl={file || null}
          fields={fields}
          onClose={() => setIsPreviewOpen(false)}
          onDownload={handleDownloadSigned}
        />
      </div>
    );
  }

  // STATE 3: ACTIVE SIGNING STUDIO
  return (
    <div className="fixed inset-0 z-40 bg-[#F8F9FC] text-[#111318] flex flex-col overflow-hidden select-none">
      {/* Top Bar */}
      <header className="bg-[#FFFFFF] border-b border-[rgba(17,19,24,0.08)] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {onClose ? (
            <IconButton
              variant="stone"
              size="md"
              label="Back"
              onClick={onClose}
              icon={<X size={18} strokeWidth={1.75} />}
            />
          ) : (
            <FidddleLogo className="w-[84px] h-auto text-[#111318] shrink-0 hidden sm:block" />
          )}

          <div className="min-w-0 flex flex-col">
            <h1
              className="font-sans font-medium text-[14px] sm:text-[15px] text-[#111318] truncate tracking-[-0.01em]"
              title={documentName}
            >
              {documentName}
            </h1>
            <span className="text-[12px] text-[rgba(17,19,24,0.52)] truncate">
              From {senderName}
            </span>
          </div>
        </div>

        {/* Center Desktop Zoom */}
        <div className="hidden lg:flex items-center gap-1.5 bg-[#F4F5FA] rounded-full p-1 border border-[rgba(17,19,24,0.06)]">
          <button
            type="button"
            onClick={() => setZoomLevel((p) => Math.max(60, p - 15))}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111318]/75 hover:bg-white cursor-pointer"
          >
            <Minus size={14} strokeWidth={1.75} />
          </button>
          <span className="font-mono text-[12px] tabular-nums text-[#111318] min-w-[44px] text-center">
            {zoomLevel}%
          </span>
          <button
            type="button"
            onClick={() => setZoomLevel((p) => Math.min(200, p + 15))}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111318]/75 hover:bg-white cursor-pointer"
          >
            <Plus size={14} strokeWidth={1.75} />
          </button>
        </div>

        {/* Progress Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F4F5FA] border border-[rgba(17,19,24,0.06)] shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${isDocumentFullySigned ? "bg-[#15803D]" : "bg-[#B45309]"
              }`}
          />
          <span className="font-mono text-[12px] tabular-nums text-[#111318]">
            {completedBlocks} of {totalBlocks}
          </span>
        </div>
      </header>

      {/* Mobile Pages Strip */}
      <AnimatePresence>
        {showMobilePages && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: FID_EASE }}
            className="md:hidden overflow-hidden z-10"
          >
            <PageThumbnailSidebar
              file={file}
              currentPage={currentPage}
              totalPages={totalPages}
              onSelectPage={(p) => {
                setCurrentPage(p);
                setShowMobilePages(false);
              }}
              orientation="horizontal"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Drafting Body */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {isDesktop && (
          <PageThumbnailSidebar
            file={file}
            currentPage={currentPage}
            totalPages={totalPages}
            onSelectPage={setCurrentPage}
          />
        )}

        <main className="flex-1 min-w-0 h-full relative overflow-hidden">
          <DocumentCanvas
            mode="recipient"
            file={file}
            currentPage={currentPage}
            zoomLevel={zoomLevel}
            fields={fields}
            activeFieldIndex={activeFieldIndex}
            onFieldSelect={setActiveFieldIndex}
            onSignFieldClick={handleSignFieldClick}
            onTotalPagesChange={setTotalPages}
          />
        </main>
      </div>

      {/* Bottom Action Bar */}
      <footer className="bg-[#FFFFFF] border-t border-[rgba(17,19,24,0.08)] px-3 sm:px-6 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowMobilePages((v) => !v)}
            className={`md:hidden min-h-[40px] px-3 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${showMobilePages
              ? "bg-[#111318] text-white"
              : "bg-[#F4F5FA] text-[#111318]"
              }`}
          >
            <Layers size={14} strokeWidth={1.75} />
            <span className="font-mono tabular-nums">
              {currentPage}/{totalPages}
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5">
            <IconButton
              variant="stone"
              size="md"
              label="Previous field"
              disabled={fields.length === 0}
              onClick={handlePrevBlock}
              icon={<ChevronLeft size={16} strokeWidth={1.75} />}
            />
            <IconButton
              variant="stone"
              size="md"
              label="Next field"
              disabled={fields.length === 0}
              onClick={handleNextBlock}
              icon={<ChevronRight size={16} strokeWidth={1.75} />}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isDocumentFullySigned && (
            <Button
              variant="primary"
              size="md"
              disabled={fields.length === 0}
              onClick={handleNextUnsignedField}
              icon={<ArrowRight size={15} strokeWidth={1.75} />}
            >
              {completedBlocks === 0 ? "Start Signing" : "Next Field"}
            </Button>
          )}

          <Button
            variant="accent"
            size="md"
            disabled={!isDocumentFullySigned}
            onClick={() => setIsConfirmSealOpen(true)}
            icon={<Check size={16} strokeWidth={2} />}
          >
            <span className="hidden sm:inline">Finish &amp; Seal Document</span>
            <span className="sm:hidden">Seal</span>
          </Button>
        </div>
      </footer>

      {/* Signature Capture Modal */}
      <SignatureCaptureModal
        isOpen={isSigModalOpen}
        title={
          fields.find((f) => f.id === targetFieldId)?.type === "initials"
            ? "Adopt your initials"
            : "Adopt your signature"
        }
        savedSignature={savedSignature}
        onClose={() => setIsSigModalOpen(false)}
        onSave={handleSaveModalSignature}
      />

      {/* Text / Date Edit Modal */}
      <AnimatePresence>
        {textModalField && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: FID_EASE }}
            onClick={() => setTextModalField(null)}
            className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-4"
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: FID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[440px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-medium text-[#111318]">
                  {textModalField.label ||
                    (textModalField.type === "date" ? "Date Signed" : "Enter Text")}
                </h2>
                <IconButton
                  variant="stone"
                  size="md"
                  label="Close"
                  onClick={() => setTextModalField(null)}
                  icon={<X size={16} strokeWidth={1.75} />}
                />
              </div>

              <form onSubmit={handleSaveTextField} className="flex flex-col gap-3">
                <input
                  type="text"
                  value={textDraft}
                  onChange={(e) => setTextDraft(e.target.value)}
                  placeholder={
                    textModalField.type === "date"
                      ? "e.g. Dec 13, 2026"
                      : "Type value..."
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.12)] text-[14px] text-[#111318] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  autoFocus
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="stone"
                    size="md"
                    onClick={() => setTextModalField(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="accent" size="md">
                    Apply
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightweight ESIGN Consent Confirmation */}
      <AnimatePresence>
        {isConfirmSealOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: FID_EASE }}
            onClick={() => setIsConfirmSealOpen(false)}
            className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-4"
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: FID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[460px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-6 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-4"
            >
              <div className="space-y-1.5">
                <h2 className="text-[19px] font-medium text-[#111318] tracking-[-0.015em]">
                  Seal &amp; complete agreement
                </h2>
                <p className="text-[13px] text-[rgba(17,19,24,0.64)] leading-relaxed">
                  By sealing this document, you agree that your electronic
                  signatures and entries are legally binding under the ESIGN Act.
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="stone"
                  size="md"
                  disabled={isSealing}
                  onClick={() => setIsConfirmSealOpen(false)}
                >
                  Review Again
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  disabled={isSealing}
                  onClick={handleSealDocument}
                  icon={<Check size={16} strokeWidth={2} />}
                >
                  {isSealing ? "Sealing..." : "Agree & Seal PDF"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
