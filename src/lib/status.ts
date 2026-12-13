import { DocumentStatus, FieldType, RecipientStatus } from "@/types/document";

export function normalizeDocumentStatus(status?: string | null): DocumentStatus {
  const s = (status || "").trim().toLowerCase();
  switch (s) {
    case "draft":
      return "draft";
    case "signed":
    case "completed":
      return "signed";
    case "revoked":
      return "revoked";
    case "pending":
    case "waiting":
    default:
      return "pending";
  }
}

export function normalizeRecipientStatus(status?: string | null): RecipientStatus {
  const s = (status || "").trim().toLowerCase();
  if (s === "signed" || s === "completed") {
    return "signed";
  }
  return "pending";
}

export function normalizeFieldType(type?: string | null): FieldType {
  const t = (type || "").trim().toLowerCase();
  if (t === "initials" || t === "date" || t === "text") {
    return t;
  }
  return "signature";
}

export function formatDocumentTimestamp(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${time} · ${date}`;
}
