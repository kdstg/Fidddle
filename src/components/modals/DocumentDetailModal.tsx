"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Ban,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  HelpCircle,
  Link2,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { DocumentLog } from "@/types/document";
import { StatusPill } from "@/components/modals/ActivityPopover";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useToast } from "@/components/ui/ToastProvider";

export interface DocumentDetailModalProps {
  isOpen: boolean;
  doc: DocumentLog | null;
  onClose: () => void;
  onRevoke: (docId: string) => Promise<void> | void;
  onDelete: (docId: string) => Promise<void> | void;
  onPreview: (doc: DocumentLog) => void;
  onDownload: (doc: DocumentLog) => Promise<void> | void;
}

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DocumentDetailModal: React.FC<DocumentDetailModalProps> = ({
  isOpen,
  doc,
  onClose,
  onRevoke,
  onDelete,
  onPreview,
  onDownload,
}) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"revoke" | "delete" | null>(
    null
  );
  const [isBusy, setIsBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const handleClose = () => {
    setConfirmAction(null);
    setShowHelp(false);
    setCopied(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cleanUrl =
    doc && typeof window !== "undefined"
      ? doc.signingUrl.startsWith("http")
        ? doc.signingUrl
        : `${window.location.origin}${doc.signingUrl.startsWith("/") ? "" : "/"
        }${doc.signingUrl}`
      : doc?.signingUrl || "";

  const handleCopy = async () => {
    if (!cleanUrl) return;
    try {
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      toast.success("Signing link copied to clipboard.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy link to clipboard.");
    }
  };

  const handleRevokeConfirmed = async () => {
    if (!doc) return;
    setIsBusy(true);
    try {
      await onRevoke(doc.id);
      setConfirmAction(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!doc) return;
    setIsBusy(true);
    try {
      await onDelete(doc.id);
      setConfirmAction(null);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && doc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: FID_EASE }}
          onClick={handleClose}
          className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-6 select-none"
        >
          <motion.div
            key={doc.id}
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: FID_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[740px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-5 sm:p-9 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-6 max-h-[92dvh] overflow-y-auto fid-scrollbar"
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center sm:hidden -mt-1">
              <div className="w-10 h-1 rounded-full bg-[rgba(17,19,24,0.14)]" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-sans text-[18px] sm:text-[20px] font-medium text-[#111318] tracking-[-0.015em] break-words">
                    {doc.title}
                  </h2>
                  <StatusPill status={doc.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[rgba(17,19,24,0.58)]">
                  <span className="font-mono tabular-nums">{doc.createdAt}</span>
                  {doc.recipientName && (
                    <span>
                      Signer:{" "}
                      <span className="text-[#111318] font-medium">
                        {doc.recipientName}
                      </span>
                      {doc.recipientEmail ? ` (${doc.recipientEmail})` : ""}
                    </span>
                  )}
                </div>

                {doc.documentHash && (
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[rgba(17,19,24,0.48)]">
                    <Shield size={12} strokeWidth={1.75} />
                    <span className="truncate max-w-[260px] sm:max-w-[440px]">
                      SHA-256: {doc.documentHash}
                    </span>
                  </div>
                )}
              </div>

              <IconButton
                variant="stone"
                size="md"
                label="Close details"
                onClick={handleClose}
                icon={<X size={18} strokeWidth={1.75} />}
              />
            </div>

            {/* Recessed Signing Link Stage */}
            <div className="fid-recessed-tile rounded-[18px] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5 flex-1">
                <div className="w-9 h-9 rounded-full bg-[#FFFFFF] border border-[rgba(17,19,24,0.08)] flex items-center justify-center text-[#111318]/70 shrink-0">
                  <Link2 size={16} strokeWidth={1.75} />
                </div>
                <span className="font-mono text-[13px] text-[#111318]/75 truncate">
                  {cleanUrl}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="paper"
                  size="sm"
                  onClick={handleCopy}
                  icon={
                    copied ? (
                      <Check size={14} strokeWidth={2} className="text-[#15803D]" />
                    ) : (
                      <Copy size={14} strokeWidth={1.75} />
                    )
                  }
                >
                  {copied ? "Copied" : "Copy Link"}
                </Button>
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-[36px] px-3.5 rounded-full bg-[#FFFFFF] text-[#111318] border border-[rgba(17,19,24,0.08)] text-[13px] font-medium hover:bg-[#EEF0F7] transition-colors gap-1.5"
                >
                  <span>Open</span>
                  <ExternalLink size={13} strokeWidth={1.75} />
                </a>
              </div>
            </div>

            {/* Help Drawer (inline, non-intrusive) */}
            <AnimatePresence>
              {showHelp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: FID_EASE }}
                  className="overflow-hidden"
                >
                  <div className="rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.08)] p-4 text-[13px] text-[rgba(17,19,24,0.72)] space-y-1.5">
                    <p>
                      <strong className="font-medium text-[#111318]">Pending:</strong>{" "}
                      Link is active and awaiting recipient signatures.
                    </p>
                    <p>
                      <strong className="font-medium text-[#111318]">Signed:</strong>{" "}
                      All fields are completed. Download flattens signatures directly onto the PDF.
                    </p>
                    <p>
                      <strong className="font-medium text-[#111318]">Revoked:</strong>{" "}
                      Signing link is deactivated immediately for recipients.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom Controls */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
              {/* Left Destructive Controls with Inline 2-Step Confirmation */}
              <div className="flex flex-wrap items-center gap-2">
                {confirmAction === "revoke" ? (
                  <div className="inline-flex items-center gap-2 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-full pl-3.5 pr-1.5 py-1">
                    <span className="text-[12px] font-medium text-[#DC2626]">
                      Revoke link?
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleRevokeConfirmed}
                      className="min-h-[30px] px-3 rounded-full bg-[#DC2626] text-white text-[12px] font-medium hover:bg-[#B91C1C] cursor-pointer disabled:opacity-50"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[30px] px-2.5 rounded-full text-[12px] font-medium text-[#111318]/70 hover:bg-black/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : confirmAction === "delete" ? (
                  <div className="inline-flex items-center gap-2 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-full pl-3.5 pr-1.5 py-1">
                    <span className="text-[12px] font-medium text-[#DC2626]">
                      Delete permanently?
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleDeleteConfirmed}
                      className="min-h-[30px] px-3 rounded-full bg-[#DC2626] text-white text-[12px] font-medium hover:bg-[#B91C1C] cursor-pointer disabled:opacity-50"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[30px] px-2.5 rounded-full text-[12px] font-medium text-[#111318]/70 hover:bg-black/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    {doc.status !== "revoked" && doc.status !== "signed" && (
                      <Button
                        variant="danger-text"
                        size="sm"
                        onClick={() => setConfirmAction("revoke")}
                        icon={<Ban size={14} strokeWidth={1.75} />}
                      >
                        Revoke Link
                      </Button>
                    )}
                    <Button
                      variant="danger-text"
                      size="sm"
                      onClick={() => setConfirmAction("delete")}
                      icon={<Trash2 size={14} strokeWidth={1.75} />}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </div>

              {/* Right Preview + Download + Help */}
              <div className="flex flex-wrap items-center gap-2 justify-end">
                <IconButton
                  variant="stone"
                  size="md"
                  label="Document status help"
                  onClick={() => setShowHelp((v) => !v)}
                  icon={<HelpCircle size={17} strokeWidth={1.75} />}
                />
                <Button
                  variant="paper"
                  size="md"
                  onClick={() => onPreview(doc)}
                  icon={<Eye size={16} strokeWidth={1.75} />}
                >
                  Preview
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => onDownload(doc)}
                  icon={<Download size={16} strokeWidth={1.75} />}
                >
                  {doc.status === "signed" ? "Download Signed PDF" : "Download PDF"}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
