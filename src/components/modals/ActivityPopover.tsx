"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, FileText, Upload, X } from "lucide-react";
import { DocumentLog, DocumentStatus } from "@/types/document";
import { normalizeDocumentStatus } from "@/lib/status";

export interface ActivityPopoverProps {
  isOpen: boolean;
  documents: DocumentLog[];
  onClose: () => void;
  onSelectDoc: (doc: DocumentLog) => void;
  onUploadFirst?: () => void;
}

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function StatusPill({ status }: { status?: string | null }) {
  const normalized: DocumentStatus = normalizeDocumentStatus(status);
  const styles: Record<DocumentStatus, { label: string; classes: string }> = {
    signed: {
      label: "Signed",
      classes:
        "bg-[rgba(21,128,61,0.10)] text-[#15803D] border border-[rgba(21,128,61,0.20)]",
    },
    pending: {
      label: "Pending",
      classes:
        "bg-[rgba(180,83,9,0.10)] text-[#B45309] border border-[rgba(180,83,9,0.20)]",
    },
    revoked: {
      label: "Revoked",
      classes:
        "bg-[rgba(220,38,38,0.10)] text-[#DC2626] border border-[rgba(220,38,38,0.20)]",
    },
    draft: {
      label: "Draft",
      classes:
        "bg-[rgba(100,116,139,0.10)] text-[#64748B] border border-[rgba(100,116,139,0.20)]",
    },
  };

  const current = styles[normalized];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-[-0.01em] shrink-0 ${current.classes}`}
    >
      {current.label}
    </span>
  );
}

export const ActivityPopover: React.FC<ActivityPopoverProps> = ({
  isOpen,
  documents,
  onClose,
  onSelectDoc,
  onUploadFirst,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        !(e.target as HTMLElement)?.closest("[data-activity-trigger]")
      ) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isOpen, onClose]);

  const listContent =
    documents.length === 0 ? (
      <div className="p-6 text-center flex flex-col items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-[#F4F5FA] border border-[rgba(17,19,24,0.08)] flex items-center justify-center text-[#111318]/55">
          <FileText size={18} strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-[14px] font-medium text-[#111318]">
            No documents yet
          </p>
          <p className="text-[13px] text-[rgba(17,19,24,0.58)]">
            Agreements you send from this browser appear here privately.
          </p>
        </div>
        {onUploadFirst && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onUploadFirst();
            }}
            className="mt-1 inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-[#111318] text-white text-[13px] font-medium hover:bg-[#1E222B] transition-colors cursor-pointer"
          >
            <Upload size={14} strokeWidth={1.75} />
            <span>Upload your first PDF</span>
          </button>
        )}
      </div>
    ) : (
      <div className="flex flex-col gap-1 max-h-[58dvh] md:max-h-[380px] overflow-y-auto fid-scrollbar p-1.5">
        {documents.map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => onSelectDoc(doc)}
            className="w-full min-h-[64px] flex items-center justify-between gap-3 px-3.5 py-3 rounded-[14px] hover:bg-[#F4F5FA]/70 active:bg-[#F4F5FA] transition-colors text-left cursor-pointer group"
          >
            <div className="min-w-0 flex-1 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="font-sans font-medium text-[14px] text-[#111318] truncate">
                  {doc.title}
                </span>
                <StatusPill status={doc.status} />
              </div>
              <div className="flex items-center gap-2 text-[12px] text-[rgba(17,19,24,0.52)]">
                <span className="font-mono tabular-nums truncate">
                  {doc.createdAt}
                </span>
                {doc.recipientName && doc.recipientName !== "Signer" && (
                  <span className="truncate">· {doc.recipientName}</span>
                )}
              </div>
            </div>
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              className="text-[rgba(17,19,24,0.38)] group-hover:text-[#111318] transition-colors shrink-0"
            />
          </button>
        ))}
      </div>
    );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobile Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: FID_EASE }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[#111318]/20 backdrop-blur-[2px] md:hidden"
          />

          {/* Mobile Bottom Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.3, ease: FID_EASE }}
            className="fixed inset-x-0 bottom-0 z-50 md:hidden bg-[#FFFFFF] border-t border-[rgba(17,19,24,0.08)] rounded-t-[24px] shadow-[0_-12px_40px_rgba(17,19,24,0.12)] pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex flex-col items-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-[rgba(17,19,24,0.14)]" />
            </div>
            <div className="flex items-center justify-between px-5 py-3">
              <h2 className="text-[15px] font-medium text-[#111318] tracking-[-0.01em]">
                Workspace Activity
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close activity"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#111318]/60 hover:bg-[#F4F5FA] cursor-pointer"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <div className="px-2 pb-2">{listContent}</div>
          </motion.div>

          {/* Desktop Floating Glass Popover */}
          <motion.div
            ref={popoverRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.24, ease: FID_EASE }}
            className="hidden md:block absolute right-0 top-[56px] z-50 w-[380px] fid-glass-overlay rounded-[22px] overflow-hidden select-none"
          >
            <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
              <span className="text-[13px] font-medium text-[#111318] tracking-[-0.01em]">
                Workspace Activity
              </span>
              <span className="text-[12px] font-mono tabular-nums text-[rgba(17,19,24,0.48)]">
                {documents.length} {documents.length === 1 ? "doc" : "docs"}
              </span>
            </div>
            {listContent}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
