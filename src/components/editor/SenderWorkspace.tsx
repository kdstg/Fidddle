"use client";

import React, { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  Minus,
  PenTool,
  Plus,
  Send,
  Stamp,
  Type,
  X,
} from "lucide-react";
import { FieldType, SignatureField } from "@/types/document";
import { DocumentCanvas } from "./DocumentCanvas";
import { PageThumbnailSidebar } from "./PageThumbnailSidebar";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useToast } from "@/components/ui/ToastProvider";

export interface SenderConfirmPayload {
  fields: SignatureField[];
  senderName: string;
  recipientName: string;
  recipientEmail: string;
}

export interface SenderWorkspaceProps {
  file?: File | string | null;
  documentName?: string;
  initialFields?: SignatureField[];
  isSubmitting?: boolean;
  onConfirm?: (payload: SenderConfirmPayload) => Promise<void> | void;
  onClose?: () => void;
}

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

const FIELD_TOOLS: Array<{
  type: FieldType;
  label: string;
  icon: React.ReactNode;
}> = [
  { type: "signature", label: "Signature", icon: <PenTool size={15} strokeWidth={1.75} /> },
  { type: "initials", label: "Initials", icon: <Stamp size={15} strokeWidth={1.75} /> },
  { type: "date", label: "Date", icon: <Calendar size={15} strokeWidth={1.75} /> },
  { type: "text", label: "Text", icon: <Type size={15} strokeWidth={1.75} /> },
];

export const SenderWorkspace: React.FC<SenderWorkspaceProps> = ({
  file,
  documentName = "Agreement.pdf",
  initialFields = [],
  isSubmitting = false,
  onConfirm,
  onClose,
}) => {
  const toast = useToast();
  const isDesktop = useIsDesktop();
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [fields, setFields] = useState<SignatureField[]>(initialFields);
  const [activeFieldIndex, setActiveFieldIndex] = useState<number | null>(null);
  const [placingFieldType, setPlacingFieldType] = useState<FieldType | null>(null);
  const [showMobilePages, setShowMobilePages] = useState(false);

  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");

  const handleZoomOut = () => setZoomLevel((prev) => Math.max(60, prev - 15));
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(200, prev + 15));
  const handleZoomFit = () => setZoomLevel(100);

  const handleFieldDelete = (fieldId: string) => {
    const filtered = fields.filter((f) => f.id !== fieldId);
    setFields(filtered);
    setActiveFieldIndex(filtered.length > 0 ? 0 : null);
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

  const handleSelectField = (index: number) => {
    setActiveFieldIndex(index);
    if (fields[index]) setCurrentPage(fields[index].page);
  };

  const handleRequestClose = () => {
    if (fields.length > 0 && !confirmDiscardOpen) {
      setConfirmDiscardOpen(true);
      return;
    }
    onClose?.();
  };

  const handleSubmitShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fields.length === 0) {
      toast.info("Place at least one field on the PDF before sending.");
      return;
    }
    await onConfirm?.({
      fields,
      senderName: senderName.trim() || "Document Sender",
      recipientName: recipientName.trim() || "Signer",
      recipientEmail: recipientEmail.trim(),
    });
    setIsShareModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#F8F9FC] text-[#111318] flex flex-col overflow-hidden select-none">
      {/* Top Studio Bar */}
      <header className="bg-[#FFFFFF] border-b border-[rgba(17,19,24,0.08)] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 shrink-0 z-20">
        {/* Left: Close + Title */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {confirmDiscardOpen ? (
            <div className="inline-flex items-center gap-1.5 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-full pl-3 pr-1.5 py-1">
              <span className="text-[12px] font-medium text-[#DC2626] whitespace-nowrap">
                Discard draft?
              </span>
              <button
                type="button"
                onClick={() => onClose?.()}
                className="min-h-[30px] px-2.5 rounded-full bg-[#DC2626] text-white text-[12px] font-medium cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
                className="min-h-[30px] px-2 rounded-full text-[12px] font-medium text-[#111318]/70 hover:bg-black/5 cursor-pointer"
              >
                Keep
              </button>
            </div>
          ) : (
            <IconButton
              variant="stone"
              size="md"
              label="Close editor"
              onClick={handleRequestClose}
              icon={<ArrowLeft size={18} strokeWidth={1.75} />}
            />
          )}

          <div className="min-w-0 flex flex-col">
            <h1
              className="font-sans font-medium text-[14px] sm:text-[15px] text-[#111318] truncate tracking-[-0.01em]"
              title={documentName}
            >
              {documentName}
            </h1>
            <span className="text-[11px] font-mono tabular-nums text-[rgba(17,19,24,0.48)]">
              Page {currentPage} / {totalPages} · {fields.length}{" "}
              {fields.length === 1 ? "field" : "fields"}
            </span>
          </div>
        </div>

        {/* Center: Desktop Zoom Controls */}
        <div className="hidden lg:flex items-center gap-1.5 bg-[#F4F5FA] rounded-full p-1 border border-[rgba(17,19,24,0.06)]">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111318]/75 hover:bg-white transition-colors cursor-pointer"
          >
            <Minus size={14} strokeWidth={1.75} />
          </button>
          <span className="font-mono text-[12px] tabular-nums text-[#111318] min-w-[44px] text-center">
            {zoomLevel}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#111318]/75 hover:bg-white transition-colors cursor-pointer"
          >
            <Plus size={14} strokeWidth={1.75} />
          </button>
          {zoomLevel !== 100 && (
            <button
              type="button"
              onClick={handleZoomFit}
              className="px-2.5 h-8 rounded-full text-[11px] font-medium text-[#111318]/70 hover:bg-white transition-colors cursor-pointer"
            >
              Fit
            </button>
          )}
        </div>

        {/* Right: Primary Focal Cobalt CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="accent"
            size="md"
            disabled={fields.length === 0 || isSubmitting}
            onClick={() => setIsShareModalOpen(true)}
            icon={<Send size={15} strokeWidth={1.75} />}
          >
            <span className="hidden sm:inline">
              {isSubmitting ? "Creating..." : "Send & Get Link"}
            </span>
            <span className="sm:hidden">
              {isSubmitting ? "..." : "Send"}
            </span>
          </Button>
        </div>
      </header>

      {/* Mobile Collapsible Thumbnail Strip */}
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

        <main className="flex-1 min-w-0 h-full relative flex flex-col overflow-hidden">
          {/* Active Placement Banner */}
          <AnimatePresence>
            {placingFieldType && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: FID_EASE }}
                className="absolute top-3 left-1/2 -translate-x-1/2 z-30 fid-glass-overlay rounded-full pl-4 pr-2 py-1.5 flex items-center gap-2.5 max-w-[calc(100%-2rem)]"
              >
                <span className="w-2 h-2 rounded-full bg-[#1D4ED8] shrink-0" />
                <span className="text-[12px] sm:text-[13px] font-medium text-[#111318] truncate">
                  Tap or drag on page to place{" "}
                  <span className="capitalize">{placingFieldType}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPlacingFieldType(null)}
                  aria-label="Cancel field placement"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#111318]/60 hover:bg-[#F4F5FA] cursor-pointer shrink-0"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <DocumentCanvas
            mode="sender"
            file={file}
            currentPage={currentPage}
            zoomLevel={zoomLevel}
            fields={fields}
            activeFieldIndex={activeFieldIndex}
            placingFieldType={placingFieldType}
            onFieldSelect={handleSelectField}
            onFieldsChange={setFields}
            onFieldDelete={handleFieldDelete}
            onTotalPagesChange={setTotalPages}
            onFinishPlacingBlock={() => setPlacingFieldType(null)}
          />
        </main>
      </div>

      {/* Bottom Floating Field Placement Toolbar */}
      <footer className="bg-[#FFFFFF] border-t border-[rgba(17,19,24,0.08)] px-3 sm:px-6 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-2 shrink-0 z-20">
        {/* Field Tools */}
        <div className="flex items-center gap-1.5 overflow-x-auto fid-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setShowMobilePages((v) => !v)}
            className={`md:hidden min-h-[40px] px-3 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
              showMobilePages
                ? "bg-[#111318] text-white"
                : "bg-[#F4F5FA] text-[#111318]"
            }`}
          >
            <Layers size={14} strokeWidth={1.75} />
            <span>Pages</span>
          </button>

          {FIELD_TOOLS.map((tool) => {
            const isActive = placingFieldType === tool.type;
            return (
              <button
                key={tool.type}
                type="button"
                onClick={() =>
                  setPlacingFieldType(isActive ? null : tool.type)
                }
                className={`min-h-[40px] px-3.5 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#1D4ED8] text-white shadow-[0_2px_10px_rgba(29,78,216,0.28)]"
                    : "bg-[#F4F5FA] text-[#111318] hover:bg-[#EAEBF3]"
                }`}
              >
                {tool.icon}
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Field Navigation */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <span className="font-mono text-[12px] tabular-nums text-[rgba(17,19,24,0.58)] px-1">
            {fields.length} {fields.length === 1 ? "block" : "blocks"}
          </span>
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
      </footer>

      {/* Prepare & Share Drawer / Modal */}
      <AnimatePresence>
        {isShareModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: FID_EASE }}
            onClick={() => setIsShareModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-6"
          >
            <motion.div
              initial={{ y: 24, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 24, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: FID_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-6 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-[19px] font-medium text-[#111318] tracking-[-0.015em]">
                    Prepare signing link
                  </h2>
                  <p className="text-[13px] text-[rgba(17,19,24,0.58)]">
                    Add optional sender &amp; signer details, or generate an instant
                    link right away.
                  </p>
                </div>
                <IconButton
                  variant="stone"
                  size="md"
                  label="Close"
                  onClick={() => setIsShareModalOpen(false)}
                  icon={<X size={18} strokeWidth={1.75} />}
                />
              </div>

              <form onSubmit={handleSubmitShare} className="flex flex-col gap-3.5">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[rgba(17,19,24,0.68)]">
                    Your name (shown to signer)
                  </label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                    className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.10)] text-[14px] text-[#111318] placeholder:text-[rgba(17,19,24,0.40)] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-medium text-[rgba(17,19,24,0.68)]">
                      Recipient name (optional)
                    </label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.10)] text-[14px] text-[#111318] placeholder:text-[rgba(17,19,24,0.40)] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-medium text-[rgba(17,19,24,0.68)]">
                      Recipient email (optional)
                    </label>
                    <input
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="alex@company.com"
                      className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.10)] text-[14px] text-[#111318] placeholder:text-[rgba(17,19,24,0.40)] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="stone"
                    size="md"
                    onClick={() => setIsShareModalOpen(false)}
                  >
                    Back to Editor
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    size="md"
                    disabled={isSubmitting}
                    icon={<Send size={15} strokeWidth={1.75} />}
                  >
                    {isSubmitting ? "Generating..." : "Create Signing Link"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
