"use client";

import "@/lib/polyfills";
import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { X } from "lucide-react";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message: string, kind: ToastKind) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const value: ToastContextValue = {
    success: useCallback((msg: string) => push(msg, "success"), [push]),
    error: useCallback((msg: string) => push(msg, "error"), [push]),
    info: useCallback((msg: string) => push(msg, "info"), [push]),
  };

  const dotColor = (kind: ToastKind) => {
    switch (kind) {
      case "success":
        return "bg-[#15803D]";
      case "error":
        return "bg-[#DC2626]";
      default:
        return "bg-[#1D4ED8]";
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <ToastContext.Provider value={value}>
        {children}

        <div
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 w-full max-w-[min(420px,calc(100vw-32px))] pointer-events-none"
        >
          <AnimatePresence mode="popLayout">
            {toasts.map((item) => (
              <motion.div
                key={item.id}
                role="status"
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.24, ease: FID_EASE }}
                className="pointer-events-auto fid-glass-overlay w-full sm:w-auto max-w-[min(420px,calc(100vw-32px))] rounded-[20px] pl-4 pr-2.5 py-2.5 flex items-center gap-2.5"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${dotColor(item.kind)}`}
                  aria-hidden="true"
                />
                <span className="text-[13px] font-medium text-[#111318] leading-snug break-words whitespace-normal line-clamp-3 min-w-0 flex-1">
                  {item.message}
                </span>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#111318]/45 hover:text-[#111318] hover:bg-[#111318]/5 transition-colors shrink-0 cursor-pointer"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </ToastContext.Provider>
    </MotionConfig>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
