"use client";

import "@/lib/polyfills";
import React, { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

if (typeof window !== "undefined") {
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf-worker-wrapper.mjs";
}

export interface PageThumbnailSidebarProps {
  file?: File | string | null;
  currentPage: number;
  totalPages: number;
  onSelectPage: (page: number) => void;
  orientation?: "vertical" | "horizontal";
}

export const PageThumbnailSidebar: React.FC<PageThumbnailSidebarProps> = ({
  file,
  currentPage,
  totalPages,
  onSelectPage,
  orientation = "vertical",
}) => {
  const [loadedAsset, setLoadedAsset] = useState<{
    source: File | string;
    pdfDoc: pdfjs.PDFDocumentProxy | null;
    imageUrl: string | null;
  } | null>(null);

  const pdfDoc = file && loadedAsset?.source === file ? loadedAsset.pdfDoc : null;
  const imageUrl = file && loadedAsset?.source === file ? loadedAsset.imageUrl : null;

  useEffect(() => {
    if (!file) return;

    let cancelled = false;

    if (typeof file === "string") {
      if (
        file.endsWith(".pdf") ||
        file.includes("application/pdf") ||
        file.startsWith("/") ||
        file.startsWith("http")
      ) {
        pdfjs
          .getDocument({ url: file })
          .promise.then((doc) => {
            if (!cancelled) {
              setLoadedAsset({ source: file, pdfDoc: doc, imageUrl: null });
            }
          })
          .catch((err) => {
            console.warn("Could not load PDF in sidebar:", err);
          });
      } else {
        Promise.resolve().then(() => {
          if (!cancelled) {
            setLoadedAsset({ source: file, pdfDoc: null, imageUrl: file });
          }
        });
      }
      return () => {
        cancelled = true;
      };
    }

    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      Promise.resolve().then(() => {
        if (!cancelled) {
          setLoadedAsset({ source: file, pdfDoc: null, imageUrl: url });
        }
      });
      return () => {
        cancelled = true;
        URL.revokeObjectURL(url);
      };
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const typedArray = new Uint8Array(e.target?.result as ArrayBuffer);
      try {
        const loadedPdf = await pdfjs.getDocument({ data: typedArray }).promise;
        if (!cancelled) {
          setLoadedAsset({ source: file, pdfDoc: loadedPdf, imageUrl: null });
        }
      } catch (err) {
        console.error("Sidebar PDF parse error:", err);
      }
    };
    reader.readAsArrayBuffer(file);

    return () => {
      cancelled = true;
    };
  }, [file]);

  const pageNumbers = Array.from(
    { length: Math.max(1, totalPages) },
    (_, i) => i + 1
  );

  if (orientation === "horizontal") {
    return (
      <div className="w-full bg-[#F4F5FA] border-b border-[rgba(17,19,24,0.08)] px-3 py-2.5 flex items-center gap-2.5 overflow-x-auto fid-scrollbar shrink-0">
        {pageNumbers.map((pageNum) => {
          const isSelected = pageNum === currentPage;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onSelectPage(pageNum)}
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
            >
              <div
                className={`w-[52px] aspect-[1/1.35] bg-white rounded-[6px] overflow-hidden flex items-center justify-center transition-all ${isSelected
                  ? "ring-2 ring-[#1D4ED8] shadow-sm"
                  : "border border-[rgba(17,19,24,0.12)] opacity-80"
                  }`}
              >
                {pdfDoc ? (
                  <ThumbnailCanvas pdfDoc={pdfDoc} pageNum={pageNum} />
                ) : imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={`Page ${pageNum}`}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <span
                className={`font-mono text-[11px] tabular-nums ${isSelected
                  ? "text-[#1D4ED8] font-medium"
                  : "text-[rgba(17,19,24,0.52)]"
                  }`}
              >
                {pageNum}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <aside className="hidden md:flex w-[168px] h-full bg-[#F4F5FA]/75 border-r border-[rgba(17,19,24,0.08)] p-3.5 flex-col gap-3 overflow-y-auto fid-scrollbar shrink-0 select-none">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-sans font-medium text-[rgba(17,19,24,0.52)] tracking-[0.06em] uppercase">
          Pages
        </span>
        <span className="text-[11px] font-mono tabular-nums text-[rgba(17,19,24,0.48)]">
          {totalPages}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {pageNumbers.map((pageNum) => {
          const isSelected = pageNum === currentPage;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onSelectPage(pageNum)}
              className={`group w-full flex flex-col items-center gap-1.5 p-2 rounded-[14px] transition-colors cursor-pointer ${isSelected ? "bg-[#FFFFFF]/80" : "hover:bg-[#FFFFFF]/50"
                }`}
            >
              <div
                className={`relative w-full aspect-[1/1.38] bg-white rounded-[6px] overflow-hidden shadow-[0_1px_4px_rgba(17,19,24,0.08)] flex items-center justify-center transition-all ${isSelected
                  ? "ring-2 ring-[#1D4ED8] ring-offset-2 ring-offset-[#F4F5FA]"
                  : "border border-[rgba(17,19,24,0.08)]"
                  }`}
              >
                {pdfDoc ? (
                  <ThumbnailCanvas pdfDoc={pdfDoc} pageNum={pageNum} />
                ) : imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={`Page ${pageNum}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-2.5 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="w-1/2 h-1.5 bg-[#111318]/10 rounded" />
                      <div className="w-full h-1 bg-[#111318]/5 rounded" />
                      <div className="w-4/5 h-1 bg-[#111318]/5 rounded" />
                    </div>
                  </div>
                )}
              </div>

              <span
                className={`font-mono text-[11px] tabular-nums transition-colors ${isSelected
                  ? "text-[#1D4ED8] font-medium"
                  : "text-[rgba(17,19,24,0.52)] group-hover:text-[#111318]"
                  }`}
              >
                {pageNum}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
};

const ThumbnailCanvas: React.FC<{
  pdfDoc: pdfjs.PDFDocumentProxy;
  pageNum: number;
}> = ({ pdfDoc, pageNum }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let renderTask: pdfjs.RenderTask | null = null;
    let isCancelled = false;

    const renderThumbnail = async () => {
      try {
        if (pageNum > pdfDoc.numPages) return;
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        if (!context) return;

        const viewport = page.getViewport({ scale: 0.35 });
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        renderTask = page.render({
          canvasContext: context,
          viewport,
          canvas,
        });

        await renderTask.promise;
      } catch (err: unknown) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          err.name === "RenderingCancelledException"
        ) {
          return;
        }
        console.error("Thumbnail render error:", err);
      }
    };

    renderThumbnail();

    return () => {
      isCancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNum]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-contain pointer-events-none"
    />
  );
};
