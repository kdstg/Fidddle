export type FieldType = "signature" | "initials" | "date" | "text";

export type DocumentStatus = "draft" | "pending" | "signed" | "revoked";

export type RecipientStatus = "pending" | "signed";

export interface SignatureField {
  id: string;
  type: FieldType;
  page: number;
  x: number;      // 0..100 percentage relative to page width
  y: number;      // 0..100 percentage relative to page height
  width: number;  // 0..100 percentage relative to page width
  height: number; // 0..100 percentage relative to page height
  label?: string;
  isSigned?: boolean;
  signatureValue?: string;
}

export interface DocumentLog {
  id: string;
  title: string;
  signingUrl: string;
  signingToken?: string;
  status: DocumentStatus;
  createdAt: string;
  rawCreatedAt?: string;
  originalFile: string;
  completedFile?: string | null;
  documentHash?: string | null;
  senderName?: string;
  senderEmail?: string | null;
  recipientName?: string;
  recipientEmail?: string;
  signedAt?: string | null;
  fields: SignatureField[];
}
