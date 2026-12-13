"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Copy, ExternalLink, Mail, Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useToast } from "@/components/ui/ToastProvider";

const EMAIL_DELIVERY_PAUSED = true;

export interface SignLinkModalProps {
  isOpen: boolean;
  signingUrl: string;
  documentName?: string;
  senderName?: string;
  initialRecipientEmail?: string;
  onClose: () => void;
}

const FID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SignLinkModal: React.FC<SignLinkModalProps> = ({
  isOpen,
  signingUrl,
  documentName = "Document",
  senderName = "Document Sender",
  initialRecipientEmail = "",
  onClose,
}) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState(initialRecipientEmail);
  const [prevInitialEmail, setPrevInitialEmail] = useState(initialRecipientEmail);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [isPausedModalOpen, setIsPausedModalOpen] = useState(false);

  if (initialRecipientEmail !== prevInitialEmail) {
    setPrevInitialEmail(initialRecipientEmail);
    setEmail(initialRecipientEmail);
    setEmailSent(false);
    setCopied(false);
    setIsPausedModalOpen(false);
  }

  const handleClose = () => {
    setIsPausedModalOpen(false);
    setEmailSent(false);
    setCopied(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPausedModalOpen) {
          setIsPausedModalOpen(false);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const fullUrl =
    typeof window !== "undefined" && signingUrl
      ? new URL(signingUrl, window.location.origin).toString()
      : signingUrl;

  const handleCopy = async () => {
    if (!fullUrl) return;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast.success("Signing link copied to clipboard.");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Could not copy link. Please copy it manually.");
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (EMAIL_DELIVERY_PAUSED) {
      setIsPausedModalOpen(true);
      return;
    }

    if (!email.trim()) {
      toast.error("Enter a recipient email address.");
      return;
    }

    setIsSendingEmail(true);
    try {
      const res = await fetch("/api/documents/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          signingUrl: fullUrl,
          documentName,
          senderName,
        }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setEmailSent(true);
        toast.success(`Signing request sent to ${email.trim()}.`);
      } else if (data?.configured === false || res.status === 503) {
        toast.info(
          data?.error ||
            "Email delivery is not configured on this server. Share the copied link directly."
        );
      } else {
        toast.error(data?.error || "Failed to send email.");
      }
    } catch {
      toast.error("Network error while sending email.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: FID_EASE }}
          onClick={handleClose}
          className="fixed inset-0 z-50 bg-[#111318]/30 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-6 select-none"
        >
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: FID_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] fid-paper-card rounded-t-[24px] sm:rounded-[24px] p-5 sm:p-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
          >
            <div className="flex justify-center sm:hidden -mt-1">
              <div className="w-10 h-1 rounded-full bg-[rgba(17,19,24,0.14)]" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[rgba(21,128,61,0.10)] text-[#15803D]">
                  Ready to Sign
                </span>
                <h2 className="font-sans font-medium text-[20px] text-[#111318] tracking-[-0.015em]">
                  Signing link created
                </h2>
                <p className="text-[13px] text-[rgba(17,19,24,0.58)] truncate max-w-[380px]">
                  {documentName}
                </p>
              </div>

              <IconButton
                variant="stone"
                size="md"
                label="Close"
                onClick={handleClose}
                icon={<X size={18} strokeWidth={1.75} />}
              />
            </div>

            {/* Copyable Link Box */}
            <div className="fid-recessed-tile rounded-[18px] p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex-1 min-w-0 px-2.5 py-2 bg-[#FFFFFF] border border-[rgba(17,19,24,0.08)] rounded-[12px]">
                <span className="block font-mono text-[13px] text-[#111318]/80 truncate select-all">
                  {fullUrl}
                </span>
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={handleCopy}
                icon={
                  copied ? (
                    <Check size={16} strokeWidth={2} />
                  ) : (
                    <Copy size={16} strokeWidth={1.75} />
                  )
                }
              >
                {copied ? "Copied" : "Copy Link"}
              </Button>
            </div>

            {/* Optional Email Delivery */}
            <form
              onSubmit={handleSendEmail}
              noValidate
              className="rounded-[18px] border border-[rgba(17,19,24,0.08)] bg-[#EEF0F7] p-4 flex flex-col gap-3"
            >
              <div className="flex items-center gap-2 text-[13px] font-medium text-[#111318]">
                <Mail size={15} strokeWidth={1.75} className="text-[#111318]/65" />
                <span>Send link via email (optional)</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="recipient@company.com"
                  className="flex-1 min-h-[44px] px-3.5 rounded-[14px] bg-[#FFFFFF] border border-[rgba(17,19,24,0.10)] text-[14px] text-[#111318] placeholder:text-[rgba(17,19,24,0.40)] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
                <Button
                  type="submit"
                  variant="paper"
                  size="md"
                  disabled={!EMAIL_DELIVERY_PAUSED && (isSendingEmail || emailSent)}
                  icon={
                    emailSent ? (
                      <Check size={15} strokeWidth={2} className="text-[#15803D]" />
                    ) : (
                      <Send size={15} strokeWidth={1.75} />
                    )
                  }
                >
                  {emailSent
                    ? "Sent"
                    : isSendingEmail
                      ? "Sending..."
                      : "Send Email"}
                </Button>
              </div>
            </form>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <a
                href={fullUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors min-h-[40px]"
              >
                <span>Open signing view</span>
                <ExternalLink size={14} strokeWidth={1.75} />
              </a>

              <Button variant="stone" size="md" onClick={handleClose}>
                Done
              </Button>
            </div>
          </motion.div>

          {/* Elevated Email Delivery Paused Notice Modal */}
          <AnimatePresence>
            {isPausedModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: FID_EASE }}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPausedModalOpen(false);
                }}
                className="fixed inset-0 z-[60] bg-[#111318]/35 backdrop-blur-[4px] flex items-end sm:items-center justify-center sm:p-6"
              >
                <motion.div
                  initial={{ y: 20, opacity: 0, scale: 0.98 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 20, opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.28, ease: FID_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[460px] bg-[#FFFFFF] border border-[rgba(17,19,24,0.08)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_16px_rgba(17,19,24,0.08),0_24px_48px_-12px_rgba(17,19,24,0.16)] rounded-t-[24px] sm:rounded-[24px] p-5 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-5"
                >
                  <div className="flex justify-center sm:hidden -mt-1">
                    <div className="w-10 h-1 rounded-full bg-[rgba(17,19,24,0.14)]" />
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[rgba(180,83,9,0.10)] text-[#B45309] border border-[rgba(180,83,9,0.20)]">
                        High Volume
                      </span>
                      <h3 className="font-sans font-medium text-[19px] text-[#111318] tracking-[-0.015em]">
                        Email invites are temporarily paused
                      </h3>
                      <p className="text-[14px] text-[rgba(17,19,24,0.68)] leading-relaxed">
                        Due to a surge in traffic, direct email delivery is briefly
                        unavailable. Copy your signing link below and share it
                        directly with your recipient.
                      </p>
                    </div>

                    <IconButton
                      variant="stone"
                      size="md"
                      label="Close notice"
                      onClick={() => setIsPausedModalOpen(false)}
                      icon={<X size={18} strokeWidth={1.75} />}
                    />
                  </div>

                  {/* Recessed #F4F5FA Link Box + Primary #111318 Copy Link Button */}
                  <div className="bg-[#F4F5FA] border border-[rgba(17,19,24,0.08)] rounded-[16px] p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="flex-1 min-w-0 px-3 py-2 bg-[#FFFFFF] border border-[rgba(17,19,24,0.08)] rounded-[12px]">
                      <span className="block font-mono text-[13px] text-[#111318]/80 truncate select-all">
                        {fullUrl}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="min-h-[44px] px-5 rounded-full bg-[#111318] hover:bg-[#1E222B] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(17,19,24,0.08),0_8px_20px_-6px_rgba(17,19,24,0.22)]"
                    >
                      {copied ? (
                        <Check size={16} strokeWidth={2} />
                      ) : (
                        <Copy size={16} strokeWidth={1.75} />
                      )}
                      <span>{copied ? "Copied" : "Copy Link"}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsPausedModalOpen(false)}
                      className="min-h-[40px] px-3 rounded-full inline-flex items-center gap-1.5 text-[13px] font-medium text-[rgba(17,19,24,0.68)] hover:text-[#111318] hover:bg-[#F4F5FA] transition-colors cursor-pointer"
                    >
                      <ArrowLeft size={14} strokeWidth={1.75} />
                      <span>Back</span>
                    </button>

                    <Button
                      variant="stone"
                      size="md"
                      onClick={() => setIsPausedModalOpen(false)}
                    >
                      Close
                    </Button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
