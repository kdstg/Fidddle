"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Calendar, Loader2, PenTool, RefreshCw, Stamp, Type, X } from "lucide-react";
import { FieldType, SignatureField } from "@/types/document";
import {
  createPdfDocumentTask,
  loadPdfJs,
  type PDFDocumentProxy,
  type RenderTask,
} from "@/lib/pdfjs";

export type { SignatureField };

export interface DocumentCanvasProps {
  mode: "sender" | "recipient";
  file?: File | string | null;
  currentPage: number;
  zoomLevel: number;
  fields: SignatureField[];
  activeFieldIndex?: number | null;
  placingFieldType?: FieldType | null;
  onFieldSelect?: (index: number) => void;
  onSignFieldClick?: (fieldId: string) => void;
  onFieldsChange?: (fields: SignatureField[]) => void;
  onTotalPagesChange?: (pages: number) => void;
  onFieldDelete?: (fieldId: string) => void;
  onFinishPlacingBlock?: () => void;
}

const DEFAULT_FIELD_SIZE: Record<
  FieldType,
  { width: number; height: number; label: string }
> = {
  signature: { width: 26, height: 7.5, label: "Signature" },
  initials: { width: 13, height: 6.5, label: "Initials" },
  date: { width: 18, height: 5.2, label: "Date Signed" },
  text: { width: 24, height: 5.5, label: "Text Field" },
};

function FieldIcon({
  type,
  size = 13,
}: {
  type: FieldType;
  size?: number;
}) {
  switch (type) {
    case "initials":
      return <Stamp size={size} strokeWidth={1.75} />;
    case "date":
      return <Calendar size={size} strokeWidth={1.75} />;
    case "text":
      return <Type size={size} strokeWidth={1.75} />;
    case "signature":
    default:
      return <PenTool size={size} strokeWidth={1.75} />;
  }
}

export const DocumentCanvas: React.FC<DocumentCanvasProps> = ({
  mode,
  file,
  currentPage,
  zoomLevel,
  fields,
  activeFieldIndex,
  placingFieldType = null,
  onFieldSelect,
  onSignFieldClick,
  onFieldsChange,
  onTotalPagesChange,
  onFieldDelete,
  onFinishPlacingBlock,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const docWrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [loadedAsset, setLoadedAsset] = useState<{
    source: File | string;
    pdfDoc: PDFDocumentProxy | null;
    imageUrl: string | null;
    error: string | null;
  } | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [pageDimensions, setPageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(800);

  const pdfDoc = file && loadedAsset?.source === file ? loadedAsset.pdfDoc : null;
  const imageUrl = file && loadedAsset?.source === file ? loadedAsset.imageUrl : null;
  const loadError = file && loadedAsset?.source === file ? loadedAsset.error : null;
  const pdfError = loadError || renderError;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({
    startX: 0,
    startY: 0,
    fieldX: 0,
    fieldY: 0,
  });
  const [resizeOffset, setResizeOffset] = useState({
    startX: 0,
    startY: 0,
    fieldW: 0,
    fieldH: 0,
  });

  const [isDrawingBox, setIsDrawingBox] = useState(false);
  const [boxStart, setBoxStart] = useState<{ x: number; y: number } | null>(null);
  const [boxCurrent, setBoxCurrent] = useState<{ x: number; y: number } | null>(
    null
  );

  // Measure viewport container width so mobile auto-fits PDF sheet
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setContainerWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load PDF or image file
  useEffect(() => {
    if (!file) {
      onTotalPagesChange?.(1);
      return;
    }

    let cancelled = false;

    if (typeof file === "string") {
      if (
        file.endsWith(".pdf") ||
        file.includes("application/pdf") ||
        file.startsWith("/") ||
        file.startsWith("http")
      ) {
        loadPdfJs()
          .then((pdfjs) => createPdfDocumentTask(pdfjs, file).promise)
          .then((doc) => {
            if (cancelled) return;
            setLoadedAsset({
              source: file,
              pdfDoc: doc,
              imageUrl: null,
              error: null,
            });
            setRenderError(null);
            onTotalPagesChange?.(doc.numPages);
          })
          .catch((err) => {
            console.warn("Could not load PDF in main canvas:", err);
            if (cancelled) return;
            const msg =
              err instanceof Error && err.message
                ? err.message
                : "Could not load this PDF document.";
            setLoadedAsset({
              source: file,
              pdfDoc: null,
              imageUrl: null,
              error: msg,
            });
          });
      } else {
        Promise.resolve().then(() => {
          if (cancelled) return;
          setLoadedAsset({
            source: file,
            pdfDoc: null,
            imageUrl: file,
            error: null,
          });
          setRenderError(null);
          onTotalPagesChange?.(1);
        });
      }
      return () => {
        cancelled = true;
      };
    }

    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      Promise.resolve().then(() => {
        if (cancelled) return;
        setLoadedAsset({
          source: file,
          pdfDoc: null,
          imageUrl: url,
          error: null,
        });
        setRenderError(null);
        onTotalPagesChange?.(1);
      });
      return () => {
        cancelled = true;
        URL.revokeObjectURL(url);
      };
    }

    (async () => {
      try {
        const buffer = await file.arrayBuffer();
        if (cancelled) return;
        const bytes = new Uint8Array(buffer);
        const pdfjs = await loadPdfJs();
        const loadedPdf = await createPdfDocumentTask(pdfjs, bytes).promise;
        if (cancelled) return;
        setLoadedAsset({
          source: file,
          pdfDoc: loadedPdf,
          imageUrl: null,
          error: null,
        });
        setRenderError(null);
        onTotalPagesChange?.(loadedPdf.numPages);
      } catch (err) {
        console.error("Main canvas PDF parse error:", err);
        if (cancelled) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : "Unable to read this PDF file.";
        setLoadedAsset({
          source: file,
          pdfDoc: null,
          imageUrl: null,
          error: msg,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, retryNonce]);

  // Render active PDF page sharply using DPR (capped on mobile Safari to avoid canvas OOM)
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let renderTask: RenderTask | null = null;
    let cancelled = false;

    const renderPage = async () => {
      try {
        setIsRenderingPage(true);
        const page = await pdfDoc.getPage(currentPage);
        if (cancelled || !canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const unscaledViewport = page.getViewport({ scale: 1.0 });
        setPageDimensions({
          width: unscaledViewport.width,
          height: unscaledViewport.height,
        });

        const isMobile =
          typeof window !== "undefined" && window.innerWidth < 768;
        const dpr =
          typeof window !== "undefined"
            ? Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2.5)
            : 1.5;
        let renderScale = isMobile
          ? Math.min(1.5, dpr * 1.25)
          : Math.max(2.0, dpr * 1.5);

        const maxPixels = isMobile ? 3_500_000 : 16_000_000;
        const baseArea = unscaledViewport.width * unscaledViewport.height;
        if (baseArea > 0 && baseArea * renderScale * renderScale > maxPixels) {
          renderScale = Math.max(0.5, Math.sqrt(maxPixels / baseArea));
        }

        const viewport = page.getViewport({ scale: renderScale });

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
        });

        await renderTask.promise;
        if (!cancelled) {
          setRenderError(null);
          setIsRenderingPage(false);
        }
      } catch (err: unknown) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          err.name === "RenderingCancelledException"
        ) {
          return;
        }
        console.error("Main canvas render error:", err);
        if (!cancelled) {
          const msg =
            err instanceof Error && err.message
              ? err.message
              : "Unable to render this PDF page.";
          setRenderError(msg);
          setIsRenderingPage(false);
        }
      }
    };

    renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, currentPage, retryNonce]);

  // Keyboard delete support in sender mode
  useEffect(() => {
    if (mode !== "sender" || activeFieldIndex == null || !onFieldDelete) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        const f = fields[activeFieldIndex];
        if (f) {
          e.preventDefault();
          onFieldDelete(f.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, activeFieldIndex, fields, onFieldDelete]);

  // Scroll active field into view when navigating via prev/next or Next Field button
  useEffect(() => {
    if (activeFieldIndex == null || !docWrapperRef.current) return;
    const active = fields[activeFieldIndex];
    if (!active || active.page !== currentPage) return;
    const el = docWrapperRef.current.querySelector(
      `[data-field-id="${active.id}"]`
    );
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    }
  }, [activeFieldIndex, currentPage, fields]);

  const handlePagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!placingFieldType || mode !== "sender") return;
    if (!docWrapperRef.current) return;

    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = docWrapperRef.current.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
    );
    const y = Math.max(
      0,
      Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
    );

    setBoxStart({ x, y });
    setBoxCurrent({ x, y });
    setIsDrawingBox(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!docWrapperRef.current) return;
    const rect = docWrapperRef.current.getBoundingClientRect();

    if (draggingId) {
      const deltaXPercent = ((e.clientX - dragOffset.startX) / rect.width) * 100;
      const deltaYPercent =
        ((e.clientY - dragOffset.startY) / rect.height) * 100;

      const updated = fields.map((f) => {
        if (f.id !== draggingId) return f;
        const newX = Math.max(
          0,
          Math.min(100 - f.width, dragOffset.fieldX + deltaXPercent)
        );
        const newY = Math.max(
          0,
          Math.min(100 - f.height, dragOffset.fieldY + deltaYPercent)
        );
        return {
          ...f,
          x: Math.round(newX * 10) / 10,
          y: Math.round(newY * 10) / 10,
        };
      });
      onFieldsChange?.(updated);
      return;
    }

    if (resizingId) {
      const deltaXPercent =
        ((e.clientX - resizeOffset.startX) / rect.width) * 100;
      const deltaYPercent =
        ((e.clientY - resizeOffset.startY) / rect.height) * 100;

      const updated = fields.map((f) => {
        if (f.id !== resizingId) return f;
        const newW = Math.max(
          9,
          Math.min(100 - f.x, resizeOffset.fieldW + deltaXPercent)
        );
        const newH = Math.max(
          3.8,
          Math.min(100 - f.y, resizeOffset.fieldH + deltaYPercent)
        );
        return {
          ...f,
          width: Math.round(newW * 10) / 10,
          height: Math.round(newH * 10) / 10,
        };
      });
      onFieldsChange?.(updated);
      return;
    }

    if (isDrawingBox && boxStart) {
      const x = Math.max(
        0,
        Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
      );
      const y = Math.max(
        0,
        Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)
      );
      setBoxCurrent({ x, y });
    }
  };

  const handlePointerUp = () => {
    setDraggingId(null);
    setResizingId(null);

    if (isDrawingBox && boxStart && boxCurrent && placingFieldType) {
      const minX = Math.min(boxStart.x, boxCurrent.x);
      const maxX = Math.max(boxStart.x, boxCurrent.x);
      const minY = Math.min(boxStart.y, boxCurrent.y);
      const maxY = Math.max(boxStart.y, boxCurrent.y);

      let width = maxX - minX;
      let height = maxY - minY;
      let x = minX;
      let y = minY;

      const defaults = DEFAULT_FIELD_SIZE[placingFieldType];

      if (width < 3 || height < 1.5) {
        x = Math.max(
          0,
          Math.min(100 - defaults.width, boxStart.x - defaults.width / 2)
        );
        y = Math.max(
          0,
          Math.min(100 - defaults.height, boxStart.y - defaults.height / 2)
        );
        width = defaults.width;
        height = defaults.height;
      }

      const typeCount =
        fields.filter((f) => f.type === placingFieldType).length + 1;

      const newField: SignatureField = {
        id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: placingFieldType,
        page: currentPage,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        width: Math.round(width * 10) / 10,
        height: Math.round(height * 10) / 10,
        label:
          typeCount > 1 ? `${defaults.label} ${typeCount}` : defaults.label,
        isSigned: false,
      };

      const updated = [...fields, newField];
      onFieldsChange?.(updated);
      onFieldSelect?.(updated.length - 1);
      onFinishPlacingBlock?.();

      setIsDrawingBox(false);
      setBoxStart(null);
      setBoxCurrent(null);
    }
  };

  const currentPageFields = fields.filter((f) => f.page === currentPage);

  // Base width auto-fits available container width cleanly on mobile and tablet
  const baseWidth = pageDimensions ? pageDimensions.width : 612;
  const baseHeight = pageDimensions ? pageDimensions.height : 792;
  const horizontalPadding = containerWidth < 640 ? 24 : 64;
  const fitWidth = Math.min(
    Math.max(260, containerWidth - horizontalPadding),
    Math.max(baseWidth, 680)
  );
  const scaleFactor = zoomLevel / 100;
  const displayWidth = fitWidth * scaleFactor;
  const displayHeight = (baseHeight / baseWidth) * displayWidth;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-start justify-center overflow-auto fid-scrollbar p-3 sm:p-8 select-none"
    >
      <div
        ref={docWrapperRef}
        onPointerDown={handlePagePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative bg-[#FFFFFF] shadow-[0_2px_6px_rgba(17,19,24,0.06),0_16px_40px_-10px_rgba(17,19,24,0.12)] border border-[rgba(17,19,24,0.08)] rounded-[4px] my-auto shrink-0 transition-[box-shadow] duration-150 ${
          zoomLevel <= 100 ? "max-w-full" : ""
        } ${
          placingFieldType
            ? "cursor-crosshair ring-2 ring-[#1D4ED8] touch-none"
            : ""
        }`}
        style={{
          width: `${displayWidth}px`,
          height: `${displayHeight}px`,
        }}
      >
        {pdfError ? (
          <div className="w-full h-full bg-[#FFFFFF] p-6 sm:p-10 flex flex-col items-center justify-center text-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[rgba(220,38,38,0.10)] text-[#DC2626] flex items-center justify-center">
              <AlertCircle size={20} strokeWidth={1.75} />
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="text-[14px] font-medium text-[#111318]">
                Could not display PDF
              </p>
              <p className="text-[12px] text-[rgba(17,19,24,0.60)] break-words">
                {pdfError}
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
        ) : pdfDoc ? (
          <>
            <canvas
              ref={canvasRef}
              className="w-full h-full block rounded-[4px] pointer-events-none"
            />
            {isRenderingPage && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
                <div className="fid-glass-overlay rounded-full px-3.5 py-2 flex items-center gap-2 text-[12px] font-medium text-[#111318]">
                  <Loader2
                    size={14}
                    strokeWidth={1.75}
                    className="animate-spin text-[#1D4ED8]"
                  />
                  <span>Rendering page...</span>
                </div>
              </div>
            )}
          </>
        ) : imageUrl ? (
          <img
            src={imageUrl}
            alt="Document Page"
            className="w-full h-full object-contain block rounded-[4px] pointer-events-none"
          />
        ) : (
          <div className="w-full h-full bg-white p-8 sm:p-12 flex flex-col justify-between text-[#111318]/30 pointer-events-none">
            <div className="space-y-4">
              <div className="w-1/3 h-4 bg-[#111318]/10 rounded" />
              <div className="w-full h-2 bg-[#111318]/5 rounded" />
              <div className="w-full h-2 bg-[#111318]/5 rounded" />
              <div className="w-4/5 h-2 bg-[#111318]/5 rounded" />
            </div>
            <div className="text-center font-mono text-[12px] text-[#111318]/35">
              Document Page {currentPage}
            </div>
          </div>
        )}

        {/* Live Marquee Box */}
        {isDrawingBox && boxStart && boxCurrent && placingFieldType && (
          <div
            style={{
              left: `${Math.min(boxStart.x, boxCurrent.x)}%`,
              top: `${Math.min(boxStart.y, boxCurrent.y)}%`,
              width: `${Math.abs(boxCurrent.x - boxStart.x)}%`,
              height: `${Math.abs(boxCurrent.y - boxStart.y)}%`,
            }}
            className="absolute border-2 border-dashed border-[#1D4ED8] bg-[#1D4ED8]/10 rounded-[8px] pointer-events-none z-30 flex items-center justify-center"
          >
            <div className="flex items-center gap-1.5 text-[#1D4ED8] font-sans font-medium text-[11px]">
              <FieldIcon type={placingFieldType} size={13} />
              <span className="hidden sm:inline">
                {DEFAULT_FIELD_SIZE[placingFieldType].label}
              </span>
            </div>
          </div>
        )}

        {/* Field Overlays */}
        {currentPageFields.map((field) => {
          const globalIndex = fields.findIndex((f) => f.id === field.id);
          const isSelected = activeFieldIndex === globalIndex;
          const fieldType = field.type || "signature";

          return (
            <div
              key={field.id}
              data-field-id={field.id}
              onPointerDown={(e) => {
                if (placingFieldType) return;
                e.stopPropagation();
                if (mode === "sender") {
                  (e.currentTarget as HTMLElement).setPointerCapture(
                    e.pointerId
                  );
                  onFieldSelect?.(globalIndex);
                  setDraggingId(field.id);
                  setDragOffset({
                    startX: e.clientX,
                    startY: e.clientY,
                    fieldX: field.x,
                    fieldY: field.y,
                  });
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (mode === "recipient" && onSignFieldClick) {
                  onFieldSelect?.(globalIndex);
                  onSignFieldClick(field.id);
                }
              }}
              style={{
                left: `${field.x}%`,
                top: `${field.y}%`,
                width: `${field.width}%`,
                height: `${field.height}%`,
              }}
              className={`absolute rounded-[8px] flex items-center justify-center transition-colors overflow-visible ${mode === "sender" ? "touch-none" : ""
                } ${field.isSigned
                  ? "border border-[#15803D]/55 bg-[#15803D]/[0.05] hover:bg-[#15803D]/[0.09] cursor-pointer z-10"
                  : isSelected
                    ? "border-2 border-[#1D4ED8] bg-[#1D4ED8]/[0.10] shadow-[0_6px_18px_rgba(29,78,216,0.16)] cursor-grab active:cursor-grabbing z-20"
                    : "border-[1.5px] border-dashed border-[#1D4ED8]/75 bg-[#1D4ED8]/[0.06] hover:bg-[#1D4ED8]/[0.11] cursor-pointer z-10"
                }`}
            >
              {field.isSigned && field.signatureValue ? (
                fieldType === "date" || fieldType === "text" ? (
                  <div className="w-full h-full flex items-center px-2 overflow-hidden pointer-events-none">
                    <span className="font-sans font-medium text-[11px] sm:text-[13px] text-[#111318] truncate">
                      {field.signatureValue}
                    </span>
                  </div>
                ) : (
                  <img
                    src={field.signatureValue}
                    alt={field.label || "Signature"}
                    className="w-full h-full object-contain p-1 pointer-events-none"
                  />
                )
              ) : (
                <div className="flex items-center gap-1.5 w-full h-full px-2 overflow-hidden pointer-events-none">
                  <div className="w-5 h-5 rounded-full bg-[#1D4ED8]/12 text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <FieldIcon type={fieldType} size={11} />
                  </div>
                  <div className="flex flex-col overflow-hidden min-w-0">
                    <span className="font-sans font-medium text-[11px] text-[#1D4ED8] truncate leading-tight">
                      {field.label || DEFAULT_FIELD_SIZE[fieldType].label}
                    </span>
                    <span className="font-sans text-[10px] text-[#1D4ED8]/75 truncate hidden sm:block">
                      {mode === "sender"
                        ? "Drag to move"
                        : fieldType === "date"
                          ? "Tap to stamp date"
                          : fieldType === "text"
                            ? "Tap to enter text"
                            : "Tap to sign"}
                    </span>
                  </div>
                </div>
              )}

              {/* Sender Delete Control with generous 36px touch wrapper */}
              {mode === "sender" && isSelected && onFieldDelete && (
                <button
                  type="button"
                  aria-label="Delete field"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onFieldDelete(field.id);
                  }}
                  className="absolute -top-4 -right-4 w-9 h-9 flex items-center justify-center cursor-pointer z-30 group"
                >
                  <span className="w-6 h-6 rounded-full bg-[#DC2626] group-hover:bg-[#B91C1C] text-white flex items-center justify-center shadow-md transition-transform group-active:scale-95">
                    <X size={13} strokeWidth={2.25} />
                  </span>
                </button>
              )}

              {/* Sender Resize Handle with 44x44 touch hit zone */}
              {mode === "sender" && isSelected && (
                <div
                  role="button"
                  aria-label="Resize field"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as HTMLElement).setPointerCapture(
                      e.pointerId
                    );
                    setResizingId(field.id);
                    setResizeOffset({
                      startX: e.clientX,
                      startY: e.clientY,
                      fieldW: field.width,
                      fieldH: field.height,
                    });
                  }}
                  className="absolute -bottom-4 -right-4 w-11 h-11 flex items-center justify-center cursor-nwse-resize z-30 touch-none group"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-[#1D4ED8] border-2 border-white shadow-sm group-hover:scale-125 transition-transform" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
