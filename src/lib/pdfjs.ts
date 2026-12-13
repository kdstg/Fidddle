"use client";

import "@/lib/polyfills";
import type * as PdfJsNamespace from "pdfjs-dist/legacy/build/pdf.mjs";

export type PdfJsLib = typeof PdfJsNamespace;
export type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/legacy/build/pdf.mjs";

let cachedPromise: Promise<PdfJsLib> | null = null;

export async function loadPdfJs(): Promise<PdfJsLib> {
  if (typeof window === "undefined") {
    throw new Error("loadPdfJs can only be called in the browser.");
  }

  if (!cachedPromise) {
    cachedPromise = (async () => {
      const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const globalScope = globalThis as Record<string, unknown>;
      if (!globalScope.pdfjsWorker) {
        const workerMod = await import(
          "pdfjs-dist/legacy/build/pdf.worker.min.mjs"
        );
        globalScope.pdfjsWorker = workerMod;
      }

      return pdfjsLib;
    })().catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }

  return cachedPromise;
}

export function createPdfDocumentTask(
  pdfjs: PdfJsLib,
  source: string | Uint8Array
) {
  return pdfjs.getDocument({
    ...(typeof source === "string" ? { url: source } : { data: source }),
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    useSystemFonts: true,
  });
}
