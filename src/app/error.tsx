"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, RefreshCw } from "lucide-react";
import { FidddleLogo } from "@/components/ui/FidddleLogo";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <div className="min-h-dvh w-full bg-[#F8F9FC] text-[#111318] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[480px] fid-paper-card rounded-[24px] p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <FidddleLogo className="w-[100px] h-auto text-[#111318]" />
          <div className="w-10 h-10 rounded-full bg-[rgba(220,38,38,0.10)] text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle size={18} strokeWidth={1.75} />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[20px] font-medium text-[#111318] tracking-[-0.015em]">
            Something went wrong
          </h1>
          <p className="text-[14px] text-[rgba(17,19,24,0.68)] leading-relaxed">
            Fidddle hit an unexpected issue while rendering this page. Reloading
            usually resolves temporary browser or network interruptions.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 rounded-full bg-[#111318] text-white text-[14px] font-medium hover:bg-[#1E222B] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer flex-1"
          >
            <RefreshCw size={15} strokeWidth={1.75} />
            <span>Reload Page</span>
          </button>

          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] px-5 rounded-full bg-[#F4F5FA] text-[#111318] border border-[rgba(17,19,24,0.08)] text-[14px] font-medium hover:bg-[#EAEBF3] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            Try Again
          </button>

          <Link
            href="/"
            className="min-h-[44px] px-4 rounded-full text-[13px] font-medium text-[rgba(17,19,24,0.68)] hover:text-[#111318] inline-flex items-center justify-center"
          >
            Home
          </Link>
        </div>

        <details className="rounded-[14px] bg-[#EEF0F7] border border-[rgba(17,19,24,0.08)] px-4 py-3 text-[12px] group">
          <summary className="cursor-pointer font-medium text-[rgba(17,19,24,0.68)] flex items-center justify-between list-none select-none">
            <span>Technical details</span>
            <ChevronDown
              size={14}
              strokeWidth={1.75}
              className="transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2.5 pt-2.5 border-t border-[rgba(17,19,24,0.08)] font-mono text-[11px] text-[rgba(17,19,24,0.72)] space-y-1 break-words">
            <div>
              <span className="text-[rgba(17,19,24,0.48)]">name: </span>
              {error?.name || "Error"}
            </div>
            <div>
              <span className="text-[rgba(17,19,24,0.48)]">message: </span>
              {error?.message || "Unknown runtime error"}
            </div>
            {error?.digest && (
              <div>
                <span className="text-[rgba(17,19,24,0.48)]">digest: </span>
                {error.digest}
              </div>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
