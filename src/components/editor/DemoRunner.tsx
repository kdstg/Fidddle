"use client";

import React, { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, FileText, Upload } from "lucide-react";
import { SignatureField } from "@/types/document";
import type { SenderConfirmPayload } from "./SenderWorkspace";
import { Button } from "@/components/ui/Button";
import { FidddleLogo } from "@/components/ui/FidddleLogo";
import { useToast } from "@/components/ui/ToastProvider";
import { exportSignedPdf } from "@/utils/pdfExporter";

const SenderWorkspace = dynamic(
  () => import("./SenderWorkspace").then((mod) => mod.SenderWorkspace),
  { ssr: false }
);

const RecipientWorkspace = dynamic(
  () => import("./RecipientWorkspace").then((mod) => mod.RecipientWorkspace),
  { ssr: false }
);

type DemoStep = "upload" | "sender" | "recipient" | "completed";

export const DemoRunner: React.FC = () => {
  const toast = useToast();
  const [step, setStep] = useState<DemoStep>("upload");
  const [docFile, setDocFile] = useState<File | string | null>(null);
  const [docName, setDocName] = useState<string>("Fidddle-Sample-Agreement.pdf");
  const [senderName, setSenderName] = useState<string>("Document Sender");
  const [recipientName, setRecipientName] = useState<string>("Demo Signer");
  const [placedFields, setPlacedFields] = useState<SignatureField[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File) => {
    setDocFile(file);
    setDocName(file.name);
    setPlacedFields([]);
    setStep("sender");
  };

  const handleUseSampleDoc = async () => {
    try {
      const res = await fetch("/api/documents/sample");
      if (!res.ok) throw new Error("Failed to load sample PDF.");
      const blob = await res.blob();
      const sampleFile = new File([blob], "Fidddle-Sample-Agreement.pdf", {
        type: "application/pdf",
      });
      handleFileChange(sampleFile);
    } catch {
      toast.error("Could not load sample PDF.");
    }
  };

  const handleSenderConfirm = (payload: SenderConfirmPayload) => {
    setPlacedFields(payload.fields);
    setSenderName(payload.senderName);
    setRecipientName(payload.recipientName);
    setStep("recipient");
  };

  const handleRecipientComplete = (signedFields: SignatureField[]) => {
    setPlacedFields(signedFields);
    setStep("completed");
  };

  const handleDownload = async () => {
    try {
      const result = await exportSignedPdf(docFile, placedFields, docName, {
        signerName: recipientName,
        signedAt: new Date().toISOString(),
      });
      toast.success(`Downloaded ${result.filename}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not export PDF.";
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#F8F9FC] text-[#111318] flex flex-col justify-between p-4 sm:p-8 select-none">
      {/* Top Bar */}
      <header className="w-full max-w-[1040px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[rgba(17,19,24,0.68)] hover:text-[#111318] transition-colors"
          >
            <ArrowLeft size={15} strokeWidth={1.75} />
            <span>Home</span>
          </Link>
          <FidddleLogo className="w-[90px] h-auto text-[#111318]" />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#EAEBF3] border border-[rgba(17,19,24,0.06)]">
          {(
            [
              { id: "upload" as DemoStep, label: "1. Select" },
              { id: "sender" as DemoStep, label: "2. Place" },
              { id: "recipient" as DemoStep, label: "3. Sign" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={
                (item.id === "sender" && !docFile) ||
                (item.id === "recipient" && placedFields.length === 0)
              }
              onClick={() => setStep(item.id)}
              className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                step === item.id
                  ? "bg-white text-[#111318] shadow-sm"
                  : "text-[rgba(17,19,24,0.60)] hover:text-[#111318]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center py-8">
        {step === "upload" && (
          <div className="w-full max-w-[520px] fid-paper-card rounded-[24px] p-6 sm:p-8 flex flex-col items-center text-center gap-5">
            <input
              type="file"
              ref={fileInputRef}
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFileChange(e.target.files[0]);
              }}
            />

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#1D4ED8]">
                Local Sandbox
              </span>
              <h1 className="text-[22px] font-medium text-[#111318] tracking-[-0.015em]">
                Test the end-to-end flow
              </h1>
              <p className="text-[14px] text-[rgba(17,19,24,0.60)]">
                Place fields as a sender, sign as a recipient, and download the
                flattened PDF without saving to the database.
              </p>
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.[0]) {
                  handleFileChange(e.dataTransfer.files[0]);
                }
              }}
              className="w-full h-[170px] rounded-[18px] border border-dashed border-[rgba(17,19,24,0.20)] hover:border-[#1D4ED8] bg-[#F4F5FA]/60 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-colors p-5"
            >
              <div className="w-11 h-11 rounded-full bg-white border border-[rgba(17,19,24,0.08)] flex items-center justify-center text-[#111318]/75">
                <Upload size={18} strokeWidth={1.75} />
              </div>
              <div className="space-y-0.5">
                <p className="text-[14px] font-medium text-[#111318]">
                  Click or drop a PDF file
                </p>
                <p className="text-[12px] text-[rgba(17,19,24,0.48)]">
                  Runs completely in-browser
                </p>
              </div>
            </div>

            <Button
              variant="stone"
              size="lg"
              onClick={handleUseSampleDoc}
              icon={<FileText size={16} strokeWidth={1.75} />}
              className="w-full"
            >
              Use Sample Agreement PDF
            </Button>
          </div>
        )}

        {step === "completed" && (
          <div className="w-full max-w-[480px] fid-paper-card rounded-[24px] p-7 sm:p-8 flex flex-col items-center text-center gap-5">
            <div className="w-12 h-12 rounded-full bg-[rgba(21,128,61,0.10)] text-[#15803D] flex items-center justify-center">
              <CheckCircle2 size={24} strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h2 className="text-[20px] font-medium text-[#111318] tracking-[-0.015em]">
                Document Executed
              </h2>
              <p className="text-[14px] text-[rgba(17,19,24,0.60)]">
                Signatures and fields are ready to be flattened into{" "}
                <span className="font-medium text-[#111318]">{docName}</span>.
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              onClick={handleDownload}
              icon={<Download size={16} strokeWidth={1.75} />}
              className="w-full"
            >
              Download Signed PDF
            </Button>

            <div className="flex items-center gap-2 w-full">
              <Button
                variant="stone"
                size="md"
                onClick={() => setStep("upload")}
                className="flex-1"
              >
                New Document
              </Button>
              <Button
                variant="paper"
                size="md"
                onClick={() => setStep("recipient")}
                className="flex-1"
              >
                Back to Signer
              </Button>
            </div>
          </div>
        )}
      </main>

      {step === "sender" && (
        <SenderWorkspace
          file={docFile}
          documentName={docName}
          initialFields={placedFields}
          onConfirm={handleSenderConfirm}
          onClose={() => setStep("upload")}
        />
      )}

      {step === "recipient" && (
        <RecipientWorkspace
          file={docFile}
          documentName={docName}
          senderName={senderName}
          recipientName={recipientName}
          initialFields={placedFields}
          onCompleteDocument={handleRecipientComplete}
          onClose={() => setStep("sender")}
        />
      )}

      <footer className="text-center text-[12px] text-[rgba(17,19,24,0.48)]">
        Fidddle Sandbox Mode
      </footer>
    </div>
  );
};
