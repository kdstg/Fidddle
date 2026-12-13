"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, Sparkles, Trash2, Undo2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

export interface SignatureCaptureModalProps {
  isOpen: boolean;
  title?: string;
  savedSignature?: string | null;
  onClose: () => void;
  onSave: (signatureDataUrl: string) => void;
}

type TabKey = "draw" | "type" | "upload";
type InkColor = "#111318" | "#1D4ED8";
type TypeStyle = "editorial" | "script" | "mono";

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: InkColor;
  points: Point[];
}

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SignatureCaptureModal: React.FC<SignatureCaptureModalProps> = ({
  isOpen,
  title = "Adopt your signature",
  savedSignature,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>("draw");
  const [inkColor, setInkColor] = useState<InkColor>("#111318");
  const [typedText, setTypedText] = useState("");
  const [typeStyle, setTypeStyle] = useState<TypeStyle>("editorial");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const isDrawingRef = useRef(false);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = stage.getBoundingClientRect();
    const dpr =
      typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 3) : 1;

    if (
      canvas.width !== Math.round(rect.width * dpr) ||
      canvas.height !== Math.round(rect.height * dpr)
    ) {
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const drawStroke = (stroke: Stroke) => {
      if (stroke.points.length === 0) return;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (stroke.points.length === 1) {
        const p = stroke.points[0];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
      }
      const last = stroke.points[stroke.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    };

    for (const stroke of strokesRef.current) {
      drawStroke(stroke);
    }
    if (activeStrokeRef.current) {
      drawStroke(activeStrokeRef.current);
    }
  }, []);

  // Measure drawing stage cleanly via ResizeObserver for DPR sub-pixel alignment
  useEffect(() => {
    if (!isOpen || activeTab !== "draw") return;
    const stage = stageRef.current;
    if (!stage) return;

    redrawCanvas();
    const ro = new ResizeObserver(() => redrawCanvas());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [isOpen, activeTab, redrawCanvas]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getLocalPoint(e);
    activeStrokeRef.current = { color: inkColor, points: [pt] };
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getLocalPoint(e);
    activeStrokeRef.current.points.push(pt);
    redrawCanvas();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (activeStrokeRef.current && activeStrokeRef.current.points.length > 0) {
      strokesRef.current.push(activeStrokeRef.current);
      setStrokeCount(strokesRef.current.length);
    }
    activeStrokeRef.current = null;
    redrawCanvas();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  };

  const handleReset = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawCanvas();
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadedImage((e.target?.result as string) || null);
    };
    reader.readAsDataURL(file);
  };

  const canSave =
    (activeTab === "draw" && strokeCount > 0) ||
    (activeTab === "type" && typedText.trim().length > 0) ||
    (activeTab === "upload" && Boolean(uploadedImage));

  const handleSave = () => {
    if (activeTab === "draw") {
      const canvas = canvasRef.current;
      if (!canvas || strokeCount === 0) return;
      onSave(canvas.toDataURL("image/png"));
      onClose();
      return;
    }

    if (activeTab === "type") {
      const trimmed = typedText.trim();
      if (!trimmed) return;
      const offscreen = document.createElement("canvas");
      offscreen.width = 640;
      offscreen.height = 200;
      const ctx = offscreen.getContext("2d");
      if (!ctx) return;

      const fontMap: Record<TypeStyle, string> = {
        editorial: "italic 54px Georgia, 'Times New Roman', serif",
        script: "italic 58px 'Brush Script MT', 'Segoe Script', cursive, Georgia, serif",
        mono: "500 40px ui-monospace, SFMono-Regular, Menlo, monospace",
      };

      ctx.font = fontMap[typeStyle];
      ctx.fillStyle = inkColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(trimmed, offscreen.width / 2, offscreen.height / 2, 600);
      onSave(offscreen.toDataURL("image/png"));
      onClose();
      return;
    }

    if (activeTab === "upload" && uploadedImage) {
      onSave(uploadedImage);
      onClose();
    }
  };

  const previewTypeClass: Record<TypeStyle, string> = {
    editorial: "font-serif italic text-[30px] sm:text-[36px]",
    script: "font-brand italic text-[34px] sm:text-[40px]",
    mono: "font-mono font-medium text-[22px] sm:text-[26px] tracking-tight",
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: FID_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-[65] bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-4 select-none"
        >
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.28, ease: FID_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-5 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
          >
            <div className="flex justify-center sm:hidden -mt-1">
              <div className="w-10 h-1 rounded-full bg-[rgba(17,19,24,0.14)]" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[19px] font-medium text-[#111318] tracking-[-0.015em]">
                {title}
              </h2>
              <IconButton
                variant="stone"
                size="md"
                label="Close signature pad"
                onClick={onClose}
                icon={<X size={18} strokeWidth={1.75} />}
              />
            </div>

            {/* Optional 1-Tap Reuse Saved Signature Banner */}
            {savedSignature && (
              <div className="fid-recessed-tile rounded-[16px] p-2.5 pl-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-20 bg-white rounded-[10px] border border-[rgba(17,19,24,0.08)] p-1 flex items-center justify-center shrink-0">
                    <img
                      src={savedSignature}
                      alt="Saved signature"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <span className="text-[12px] text-[rgba(17,19,24,0.68)] truncate">
                    Saved in this browser
                  </span>
                </div>
                <Button
                  variant="paper"
                  size="sm"
                  icon={<Sparkles size={13} strokeWidth={1.75} />}
                  onClick={() => {
                    onSave(savedSignature);
                    onClose();
                  }}
                >
                  Use saved
                </Button>
              </div>
            )}

            {/* Segmented Tab Track + Ink Color Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-full bg-[#EAEBF3] border border-[rgba(17,19,24,0.06)]">
                {(["draw", "type", "upload"] as const).map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`relative px-4 py-1.5 rounded-full text-[13px] font-medium capitalize transition-colors cursor-pointer ${
                        isActive
                          ? "text-[#111318]"
                          : "text-[rgba(17,19,24,0.58)] hover:text-[#111318]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sig-tab-pill"
                          transition={{ duration: 0.24, ease: FID_EASE }}
                          className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(17,19,24,0.08)]"
                        />
                      )}
                      <span className="relative z-10">{tab}</span>
                    </button>
                  );
                })}
              </div>

              {activeTab !== "upload" && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] text-[rgba(17,19,24,0.52)] mr-1">
                    Ink
                  </span>
                  {(
                    [
                      { color: "#111318" as InkColor, label: "Carbon ink" },
                      { color: "#1D4ED8" as InkColor, label: "Archival blue" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.color}
                      type="button"
                      aria-label={item.label}
                      onClick={() => setInkColor(item.color)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                        inkColor === item.color
                          ? "ring-2 ring-offset-2 ring-[#111318]/40 scale-105"
                          : "opacity-75 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: item.color }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Active Workspace Stage */}
            <div className="fid-recessed-tile rounded-[18px] p-4 flex flex-col gap-3">
              {activeTab === "draw" && (
                <>
                  <div
                    ref={stageRef}
                    className="relative w-full h-[180px] bg-white rounded-[14px] border border-[rgba(17,19,24,0.08)] overflow-hidden"
                  >
                    <canvas
                      ref={canvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="w-full h-full block cursor-crosshair touch-none"
                    />
                    <div className="pointer-events-none absolute inset-x-6 bottom-7 border-b border-dashed border-[rgba(17,19,24,0.14)]" />
                    {strokeCount === 0 && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px] text-[rgba(17,19,24,0.40)]">
                        Draw your signature here
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="paper"
                        size="sm"
                        disabled={strokeCount === 0}
                        onClick={handleReset}
                        icon={<RotateCcw size={13} strokeWidth={1.75} />}
                      >
                        Clear
                      </Button>
                      <Button
                        variant="paper"
                        size="sm"
                        disabled={strokeCount === 0}
                        onClick={handleUndo}
                        icon={<Undo2 size={13} strokeWidth={1.75} />}
                      >
                        Undo
                      </Button>
                    </div>

                    <Button
                      variant="accent"
                      size="md"
                      disabled={!canSave}
                      onClick={handleSave}
                    >
                      Save Signature
                    </Button>
                  </div>
                </>
              )}

              {activeTab === "type" && (
                <>
                  <div className="w-full min-h-[150px] bg-white rounded-[14px] border border-[rgba(17,19,24,0.08)] p-4 flex flex-col items-center justify-center gap-3">
                    <input
                      type="text"
                      value={typedText}
                      onChange={(e) => setTypedText(e.target.value)}
                      placeholder="Type your full name"
                      className={`w-full bg-transparent text-center focus:outline-none placeholder:text-[rgba(17,19,24,0.32)] placeholder:font-sans placeholder:not-italic placeholder:text-[16px] ${previewTypeClass[typeStyle]}`}
                      style={{ color: inkColor }}
                      autoFocus
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: "editorial" as TypeStyle, label: "Serif" },
                          { id: "script" as TypeStyle, label: "Script" },
                          { id: "mono" as TypeStyle, label: "Mono" },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setTypeStyle(st.id)}
                          className={`min-h-[34px] px-3 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                            typeStyle === st.id
                              ? "bg-[#111318] text-white"
                              : "bg-white text-[#111318]/70 border border-[rgba(17,19,24,0.08)] hover:text-[#111318]"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <Button
                      variant="accent"
                      size="md"
                      disabled={!canSave}
                      onClick={handleSave}
                    >
                      Save Signature
                    </Button>
                  </div>
                </>
              )}

              {activeTab === "upload" && (
                <>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files?.[0]) {
                        handleFileUpload(e.dataTransfer.files[0]);
                      }
                    }}
                    className="w-full h-[180px] bg-white rounded-[14px] border border-dashed border-[rgba(17,19,24,0.18)] hover:border-[#1D4ED8] flex flex-col items-center justify-center gap-2 cursor-pointer p-4 transition-colors"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleFileUpload(e.target.files[0]);
                          e.target.value = "";
                        }
                      }}
                    />

                    {uploadedImage ? (
                      <img
                        src={uploadedImage}
                        alt="Uploaded signature"
                        className="max-h-[140px] max-w-full object-contain"
                      />
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-full bg-[#F4F5FA] flex items-center justify-center text-[#111318]/70">
                          <Upload size={18} strokeWidth={1.75} />
                        </div>
                        <p className="text-[13px] font-medium text-[#111318]">
                          Tap to upload image or drag &amp; drop
                        </p>
                        <p className="text-[12px] text-[rgba(17,19,24,0.48)]">
                          PNG, JPG, or WebP
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      variant="paper"
                      size="sm"
                      disabled={!uploadedImage}
                      onClick={() => setUploadedImage(null)}
                      icon={<Trash2 size={13} strokeWidth={1.75} />}
                    >
                      Discard
                    </Button>
                    <Button
                      variant="accent"
                      size="md"
                      disabled={!canSave}
                      onClick={handleSave}
                    >
                      Save Signature
                    </Button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
