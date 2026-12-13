"use client";

import React, { useState } from "react";
import { GlassContainer } from "@/components/ui/GlassContainer";
import { Button } from "@/components/ui/Button";
import { ArrowRight, Check, Download, Lock, ShieldCheck, X } from "lucide-react";

export interface ConsentDisclosureModalProps {
  isOpen: boolean;
  senderName?: string;
  senderCompany?: string;
  documentHash?: string;
  onProceed: () => void;
  onSaveOffline: () => void;
  onDecline: () => void;
}

export const ConsentDisclosureModal: React.FC<ConsentDisclosureModalProps> = ({
  isOpen,
  senderName = "Document Sender",
  senderCompany = "Fidddle",
  documentHash,
  onProceed,
  onSaveOffline,
  onDecline,
}) => {
  const [hasConsented, setHasConsented] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#111318]/30 backdrop-blur-[4px]">
      <GlassContainer
        variant="modal"
        className="w-full max-w-[540px] rounded-t-[24px] sm:rounded-[24px] p-6 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[#1D4ED8]">
            <ShieldCheck size={18} strokeWidth={1.75} />
            <span className="text-[11px] font-sans font-medium tracking-wider uppercase">
              Electronic Record Disclosure
            </span>
          </div>
          <h2 className="text-[20px] font-sans font-medium text-[#111318] tracking-[-0.015em]">
            Electronic Signature &amp; Record Consent
          </h2>
          <p className="text-[13px] font-sans text-[rgba(17,19,24,0.58)]">
            Sent by <span className="text-[#111318] font-medium">{senderName}</span> ·{" "}
            {senderCompany}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <p className="text-[13px] font-sans text-[rgba(17,19,24,0.68)] leading-relaxed">
            By proceeding, you agree to execute this agreement electronically under
            the ESIGN Act and eIDAS standards. Your signatures are flattened onto
            the PDF record upon completion.
          </p>

          <button
            type="button"
            onClick={() => setHasConsented(!hasConsented)}
            className={`flex items-start gap-3.5 p-4 rounded-[16px] border text-left cursor-pointer select-none transition-colors ${
              hasConsented
                ? "bg-[rgba(29,78,216,0.06)] border-[#1D4ED8]"
                : "bg-[#F4F5FA]/60 border-[rgba(17,19,24,0.08)] hover:border-[rgba(17,19,24,0.18)]"
            }`}
          >
            <div
              className={`mt-0.5 w-5 h-5 rounded-[6px] shrink-0 flex items-center justify-center border transition-colors ${
                hasConsented
                  ? "bg-[#1D4ED8] border-[#1D4ED8] text-white"
                  : "border-[rgba(17,19,24,0.3)] bg-white"
              }`}
            >
              {hasConsented && <Check size={13} strokeWidth={2.5} />}
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-medium text-[#111318]">
                I agree to use electronic records and signatures
              </span>
              <span className="text-[12px] text-[rgba(17,19,24,0.52)]">
                My digital consent is legally binding for this agreement.
              </span>
            </div>
          </button>
        </div>

        {documentHash && (
          <div className="flex items-center gap-2 p-2.5 rounded-[12px] bg-[#F4F5FA] border border-[rgba(17,19,24,0.08)]">
            <Lock size={13} strokeWidth={1.75} className="text-[rgba(17,19,24,0.48)] shrink-0" />
            <span className="text-[11px] font-mono tabular-nums text-[rgba(17,19,24,0.60)] truncate">
              SHA-256: {documentHash}
            </span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-2">
            <Button
              variant="cancel"
              size="sm"
              icon={<X size={14} strokeWidth={1.75} />}
              onClick={onDecline}
            >
              Decline
            </Button>
            <Button
              variant="stone"
              size="sm"
              icon={<Download size={14} strokeWidth={1.75} />}
              onClick={onSaveOffline}
            >
              Save Offline
            </Button>
          </div>

          <Button
            variant="accent"
            size="md"
            disabled={!hasConsented}
            icon={<ArrowRight size={15} strokeWidth={1.75} />}
            onClick={onProceed}
          >
            Proceed to Sign
          </Button>
        </div>
      </GlassContainer>
    </div>
  );
};
