"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Link2,
  Lock,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { DocumentLog } from "@/types/document";
import { ActivityPopover } from "@/components/modals/ActivityPopover";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { FidddleLogo, FidddleWatermark } from "@/components/ui/FidddleLogo";
import { useToast } from "@/components/ui/ToastProvider";

export interface LandingPageProps {
  onFileSelect: (file: File) => void;
  onImportedUrlFile: (payload: {
    fileUrl: string;
    title: string;
    documentHash?: string;
  }) => void;
  onUseSamplePdf: () => void;
  documents: DocumentLog[];
  isActivityOpen: boolean;
  onToggleActivity: () => void;
  onCloseActivity: () => void;
  onSelectDoc: (doc: DocumentLog) => void;
  isWorkspaceBusy?: boolean;
}

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const MAX_PDF_BYTES = 25 * 1024 * 1024;

export const LandingPage: React.FC<LandingPageProps> = ({
  onFileSelect,
  onImportedUrlFile,
  onUseSamplePdf,
  documents,
  isActivityOpen,
  onToggleActivity,
  onCloseActivity,
  onSelectDoc,
  isWorkspaceBusy = false,
}) => {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const [isDragOver, setIsDragOver] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isLearnMoreOpen, setIsLearnMoreOpen] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  const validateAndSelectFile = (selected: File) => {
    const isPdf =
      selected.type === "application/pdf" ||
      selected.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      toast.error("Only PDF files are supported.");
      return;
    }
    if (selected.size === 0) {
      toast.error("The selected PDF file is empty.");
      return;
    }
    if (selected.size > MAX_PDF_BYTES) {
      toast.error("PDF exceeds the 25MB size limit.");
      return;
    }
    onFileSelect(selected);
  };

  // Real Cmd+O / Ctrl+O shortcut when no overlay blocks it
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isWorkspaceBusy || isImportModalOpen || isLearnMoreOpen) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        fileInputRef.current?.click();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isWorkspaceBusy, isImportModalOpen, isLearnMoreOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSelectFile(e.target.files[0]);
      e.target.value = "";
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = importUrl.trim();
    if (!trimmed) {
      toast.error("Enter an HTTPS PDF URL.");
      return;
    }

    setIsImporting(true);
    try {
      const res = await fetch("/api/documents/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to import PDF from URL.");
      }
      setIsImportModalOpen(false);
      setImportUrl("");
      toast.success("PDF imported and ready for field placement.");
      onImportedUrlFile({
        fileUrl: data.fileUrl,
        title: data.title || "imported-document.pdf",
        documentHash: data.documentHash,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not import PDF URL.";
      toast.error(msg);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative min-h-dvh w-full bg-[#F8F9FC] text-[#111318] flex flex-col justify-between p-4 sm:p-8 overflow-x-hidden select-none"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Top Floating Utility Bar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="paper"
            size="md"
            onClick={() => setIsImportModalOpen(true)}
            icon={<Link2 size={16} strokeWidth={1.75} />}
            className="px-3.5 sm:px-4"
          >
            <span className="hidden sm:inline">Import URL</span>
            <span className="sm:hidden">URL</span>
          </Button>
          <Button
            variant="paper"
            size="md"
            onClick={onUseSamplePdf}
            icon={<FileText size={16} strokeWidth={1.75} />}
            className="px-3.5 sm:px-4"
          >
            <span className="hidden sm:inline">Try Sample PDF</span>
            <span className="sm:hidden">Sample</span>
          </Button>
        </div>

        {/* Single Crystal-Clear Activity Hub Trigger */}
        <div className="relative">
          <button
            type="button"
            data-activity-trigger="true"
            onClick={onToggleActivity}
            aria-expanded={isActivityOpen}
            aria-label="Open workspace activity"
            className="min-h-[44px] px-3.5 sm:px-4 rounded-full bg-[#FFFFFF] text-[#111318] border border-[rgba(17,19,24,0.08)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(17,19,24,0.04),0_6px_16px_-6px_rgba(17,19,24,0.06)] hover:bg-[#EEF0F7] inline-flex items-center gap-2 text-[14px] font-medium transition-all cursor-pointer"
          >
            <Clock size={16} strokeWidth={1.75} className="text-[#111318]/75" />
            <span className="hidden sm:inline">Activity</span>
            {documents.length > 0 && (
              <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#F4F5FA] text-[#111318] font-mono text-[11px] tabular-nums">
                {documents.length}
              </span>
            )}
          </button>

          <ActivityPopover
            isOpen={isActivityOpen}
            documents={documents}
            onClose={onCloseActivity}
            onSelectDoc={onSelectDoc}
            onUploadFirst={() => fileInputRef.current?.click()}
          />
        </div>
      </header>

      {/* Center Hero Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center py-12 px-2">
        <div className="w-full max-w-[600px] flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-3">
            <FidddleLogo className="w-[180px] sm:w-[220px] h-auto text-[#111318]" />
            <p className="font-brand text-[18px] sm:text-[21px] italic text-[rgba(17,19,24,0.72)] tracking-wide">
              Send, sign, and seal agreements in seconds.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
            <Button
              variant="primary"
              size="lg"
              onClick={() => fileInputRef.current?.click()}
              icon={<Upload size={18} strokeWidth={1.75} />}
              shortcut="⌘O"
              className="w-full sm:w-auto min-w-[210px]"
            >
              Upload PDF
            </Button>

            <Button
              variant="paper"
              size="lg"
              onClick={() => setIsLearnMoreOpen(true)}
              className="w-full sm:w-auto min-w-[160px]"
            >
              Learn More
            </Button>
          </div>

          <p className="font-sans text-[14px] text-[rgba(17,19,24,0.52)] tracking-[-0.01em]">
            Or drag &amp; drop any PDF document anywhere on this page
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[rgba(17,19,24,0.48)]">
        <div className="flex items-center gap-1.5">
          <Lock size={12} strokeWidth={1.75} />
          <span>Supports .pdf · 25MB max · Private browser workspace</span>
        </div>
        <span className="font-mono text-[11px] tabular-nums">
          Zero-login · Flattened archival PDFs
        </span>
      </footer>

      {/* Subtle Archival Ink Watermark */}
      <div className="pointer-events-none select-none absolute inset-x-0 bottom-0 overflow-hidden flex justify-center z-0">
        <FidddleWatermark className="w-[1100px] sm:w-[1512px] h-auto shrink-0 translate-y-12" />
      </div>

      {/* Fullscreen Drag-and-Drop Overlay */}
      <AnimatePresence>
        {isDragOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: FID_EASE }}
            className="fixed inset-0 z-50 bg-[#F8F9FC]/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center pointer-events-none"
          >
            <div className="w-full h-full max-w-[900px] max-h-[540px] rounded-[24px] border-2 border-dashed border-[#1D4ED8] bg-white/90 shadow-[0_24px_48px_rgba(17,19,24,0.10)] flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-[rgba(29,78,216,0.09)] text-[#1D4ED8] flex items-center justify-center">
                <Upload size={24} strokeWidth={1.75} />
              </div>
              <p className="text-[18px] font-medium text-[#111318] tracking-[-0.015em]">
                Drop your PDF to prepare for signing
              </p>
              <p className="text-[13px] text-[rgba(17,19,24,0.58)]">
                Release to open the Fidddle drafting studio
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Import from URL Modal */}
      <AnimatePresence>
        {isImportModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: FID_EASE }}
            onClick={() => setIsImportModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-6"
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: FID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-6 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-[18px] font-medium text-[#111318] tracking-[-0.015em]">
                    Import PDF from URL
                  </h2>
                  <p className="text-[13px] text-[rgba(17,19,24,0.58)]">
                    Paste a direct HTTPS link to any publicly accessible PDF.
                  </p>
                </div>
                <IconButton
                  variant="stone"
                  size="md"
                  label="Close import modal"
                  onClick={() => setIsImportModalOpen(false)}
                  icon={<X size={18} strokeWidth={1.75} />}
                />
              </div>

              <form onSubmit={handleImportSubmit} className="flex flex-col gap-4">
                <input
                  type="url"
                  required
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  placeholder="https://example.com/agreement.pdf"
                  className="w-full min-h-[46px] px-4 rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.12)] text-[14px] text-[#111318] placeholder:text-[rgba(17,19,24,0.40)] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  autoFocus
                />

                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="stone"
                    size="md"
                    onClick={() => setIsImportModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={isImporting}
                  >
                    {isImporting ? "Importing..." : "Import PDF"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Learn More Modal */}
      <AnimatePresence>
        {isLearnMoreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: FID_EASE }}
            onClick={() => setIsLearnMoreOpen(false)}
            className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-6"
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: FID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[540px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-6 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#1D4ED8]">
                    <Sparkles size={13} strokeWidth={1.75} />
                    How Fidddle Works
                  </span>
                  <h2 className="text-[20px] font-medium text-[#111318] tracking-[-0.015em]">
                    Lightweight, archival PDF execution
                  </h2>
                </div>
                <IconButton
                  variant="stone"
                  size="md"
                  label="Close"
                  onClick={() => setIsLearnMoreOpen(false)}
                  icon={<X size={18} strokeWidth={1.75} />}
                />
              </div>

              <div className="grid gap-3">
                {[
                  {
                    step: "01",
                    title: "Place fields on your PDF",
                    desc: "Add signature, initials, date, or text blocks anywhere on the page with precision drag and resize.",
                  },
                  {
                    step: "02",
                    title: "Share a private signing link",
                    desc: "Generate an instant URL or email invite. No recipient sign-up or account creation required.",
                  },
                  {
                    step: "03",
                    title: "Seal & flatten natively",
                    desc: "Completed signatures and text are embedded directly into the PDF with a SHA-256 integrity fingerprint.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="fid-recessed-tile rounded-[16px] p-4 flex items-start gap-3.5"
                  >
                    <span className="font-mono text-[12px] font-medium text-[#1D4ED8] bg-white border border-[rgba(17,19,24,0.08)] rounded-full w-8 h-8 flex items-center justify-center shrink-0 tabular-nums">
                      {item.step}
                    </span>
                    <div className="space-y-0.5">
                      <h3 className="text-[14px] font-medium text-[#111318]">
                        {item.title}
                      </h3>
                      <p className="text-[13px] text-[rgba(17,19,24,0.64)] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[rgba(17,19,24,0.52)]">
                  <CheckCircle2 size={14} strokeWidth={1.75} className="text-[#15803D]" />
                  Workspace activity stays private to your browser session
                </span>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setIsLearnMoreOpen(false);
                    fileInputRef.current?.click();
                  }}
                >
                  Upload a PDF
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
