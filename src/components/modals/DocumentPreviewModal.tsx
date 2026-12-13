"use client";

import "@/lib/polyfills";
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { AlertCircle, ChevronLeft, ChevronRight, Download, RefreshCw, X } from "lucide-react";
import { SignatureField } from "@/types/document";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

if (typeof window !== "undefined") {
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf-worker-wrapper.mjs";
}

export interface DocumentPreviewModalProps {
  isOpen: boolean;
  title: string;
  fileUrl: string | File | null;
  fields: SignatureField[];
  onClose: () => void;
  onDownload?: () => void;
}

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  title,
  fileUrl,
  fields,
  onClose,
  onDownload,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedDoc, setLoadedDoc] = useState<{
    source: string | File;
    doc: pdfjs.PDFDocumentProxy | null;
    error: string | null;
  } | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageDims, setPageDims] = useState<{ width: number; height: number } | null>(
    null
  );

  const pdfDoc = isOpen && fileUrl && loadedDoc?.source === fileUrl ? loadedDoc.doc : null;
  const loadError = isOpen && fileUrl && loadedDoc?.source === fileUrl ? loadedDoc.error : null;
  const displayError = loadError || renderError;

  useEffect(() => {
    if (!isOpen || !fileUrl) return;

    let cancelled = false;

    const load = async () => {
      try {
        let doc: pdfjs.PDFDocumentProxy;
        if (typeof fileUrl === "string") {
          doc = await pdfjs.getDocument({ url: fileUrl }).promise;
        } else {
          const buf = await fileUrl.arrayBuffer();
          doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
        }
        if (!cancelled) {
          setLoadedDoc({ source: fileUrl, doc, error: null });
          setRenderError(null);
          setCurrentPage(1);
          setTotalPages(doc.numPages);
        }
      } catch (err) {
        console.error("Preview PDF load error:", err);
        if (!cancelled) {
          const msg =
            err instanceof Error && err.message
              ? err.message
              : "Unable to render PDF preview for this file.";
          setLoadedDoc({
            source: fileUrl,
            doc: null,
            error: msg,
          });
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, fileUrl, retryNonce]);

  useEffect(() => {
    if (!isOpen || !pdfDoc || !canvasRef.current) return;
    let renderTask: pdfjs.RenderTask | null = null;
    let cancelled = false;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setPageDims({ width: baseViewport.width, height: baseViewport.height });

        const isMobile =
          typeof window !== "undefined" && window.innerWidth < 768;
        const dpr =
          typeof window !== "undefined"
            ? Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
            : 1;
        let renderScale = isMobile
          ? Math.min(1.5, dpr * 1.25)
          : 1.6 * dpr;

        const maxPixels = isMobile ? 3_500_000 : 16_000_000;
        const baseArea = baseViewport.width * baseViewport.height;
        if (baseArea > 0 && baseArea * renderScale * renderScale > maxPixels) {
          renderScale = Math.max(0.5, Math.sqrt(maxPixels / baseArea));
        }

        const viewport = page.getViewport({ scale: renderScale });

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        await renderTask.promise;
        if (!cancelled) setRenderError(null);
      } catch (err: unknown) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          err.name === "RenderingCancelledException"
        ) {
          return;
        }
        console.error("Preview render error:", err);
        if (!cancelled) {
          const msg =
            err instanceof Error && err.message
              ? err.message
              : "Unable to render this PDF page.";
          setRenderError(msg);
        }
      }
    };

    render();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [isOpen, pdfDoc, currentPage, retryNonce]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const pageFields = fields.filter((f) => f.page === currentPage);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: FID_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-[#111318]/35 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6"
        >
          <motion.div
            initial={{ y: 20, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: FID_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[900px] h-[92dvh] sm:h-[88dvh] bg-[#F8F9FC] border border-[rgba(17,19,24,0.10)] rounded-t-[24px] sm:rounded-[24px] shadow-[0_24px_60px_rgba(17,19,24,0.2)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="bg-[#FFFFFF] border-b border-[rgba(17,19,24,0.08)] px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.06em] text-[rgba(17,19,24,0.48)]">
                  Document Preview
                </p>
                <h3 className="text-[15px] font-medium text-[#111318] truncate tracking-[-0.01em]">
                  {title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onDownload && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={onDownload}
                    icon={<Download size={14} strokeWidth={1.75} />}
                  >
                    Download
                  </Button>
                )}
                <IconButton
                  variant="stone"
                  size="md"
                  label="Close preview"
                  onClick={onClose}
                  icon={<X size={18} strokeWidth={1.75} />}
                />
              </div>
            </header>

            {/* Canvas Body */}
            <div className="flex-1 overflow-auto fid-scrollbar p-4 sm:p-8 flex justify-center items-start">
              {displayError ? (
                <div className="fid-paper-card rounded-[20px] p-6 sm:p-8 text-center max-w-sm my-auto flex flex-col items-center gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-[rgba(220,38,38,0.10)] text-[#DC2626] flex items-center justify-center">
                    <AlertCircle size={20} strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[14px] font-medium text-[#111318]">
                      Unable to display preview
                    </p>
                    <p className="text-[12px] text-[rgba(17,19,24,0.60)] break-words">
                      {displayError}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRenderError(null);
                      setRetryNonce((n) => n + 1);
                    }}
                    className="min-h-[40px] px-4 rounded-full bg-[#111318] text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-[#1E222B] transition-colors cursor-pointer"
                  >
                    <RefreshCw size={14} strokeWidth={1.75} />
                    <span>Retry</span>
                  </button>
                </div>
              ) : (
                <div
                  className="relative bg-white shadow-[0_8px_32px_rgba(17,19,24,0.10)] border border-[rgba(17,19,24,0.08)] rounded-[6px] overflow-hidden w-full max-w-[680px]"
                  style={{
                    aspectRatio: pageDims
                      ? `${pageDims.width} / ${pageDims.height}`
                      : "612 / 792",
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    className="w-full h-full block pointer-events-none"
                  />

                  {pageFields.map((field) => (
                    <div
                      key={field.id}
                      style={{
                        left: `${field.x}%`,
                        top: `${field.y}%`,
                        width: `${field.width}%`,
                        height: `${field.height}%`,
                      }}
                      className={`absolute rounded-[6px] flex items-center justify-center overflow-hidden ${
                        field.isSigned && field.signatureValue
                          ? "border border-[#15803D]/35 bg-[#15803D]/[0.04]"
                          : "border border-dashed border-[#1D4ED8]/60 bg-[#1D4ED8]/[0.05]"
                      }`}
                    >
                      {field.isSigned && field.signatureValue ? (
                        field.type === "date" || field.type === "text" ? (
                          <span className="px-1.5 text-[11px] sm:text-[13px] font-medium text-[#111318] truncate">
                            {field.signatureValue}
                          </span>
                        ) : (
                          <img
                            src={field.signatureValue}
                            alt={field.label || "Signature"}
                            className="w-full h-full object-contain p-0.5"
                          />
                        )
                      ) : (
                        <span className="text-[10px] font-medium text-[#1D4ED8] px-1 truncate">
                          {field.label || "Pending field"}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Pagination */}
            {totalPages > 1 && (
              <footer className="bg-[#FFFFFF] border-t border-[rgba(17,19,24,0.08)] px-5 py-3 flex items-center justify-center gap-3 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <IconButton
                  variant="stone"
                  size="md"
                  label="Previous page"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  icon={<ChevronLeft size={16} strokeWidth={1.75} />}
                />
                <span className="text-[13px] font-mono tabular-nums text-[#111318]/75 px-2">
                  Page {currentPage} / {totalPages}
                </span>
                <IconButton
                  variant="stone"
                  size="md"
                  label="Next page"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  icon={<ChevronRight size={16} strokeWidth={1.75} />}
                />
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
