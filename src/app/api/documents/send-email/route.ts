import { NextResponse } from "next/server";
import sgMail from "@sendgrid/mail";
import { Resend } from "resend";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildSigningEmailHtml(
  fullUrl: string,
  documentName: string,
  senderName: string
): string {
  const safeDoc = escapeHtml(documentName);
  const safeSender = escapeHtml(senderName);
  const safeUrl = escapeHtml(fullUrl);
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 32px; background: #F8F9FC; color: #111318;">
      <div style="background: #FFFFFF; border: 1px solid rgba(17,19,24,0.08); border-radius: 20px; padding: 32px;">
        <p style="margin: 0 0 8px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(17,19,24,0.48);">Fidddle Signature Request</p>
        <h2 style="margin: 0 0 12px; font-size: 20px; font-weight: 500; color: #111318;">${safeSender} invited you to sign</h2>
        <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.55; color: rgba(17,19,24,0.68);">
          Please review and execute <strong style="color: #111318; font-weight: 500;">${safeDoc}</strong>.
        </p>
        <a href="${safeUrl}" style="display: inline-block; background: #1D4ED8; color: #FFFFFF; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 500;">
          Review &amp; Sign Document
        </a>
        <p style="margin: 24px 0 6px; font-size: 12px; color: rgba(17,19,24,0.48);">Or copy this signing link:</p>
        <p style="margin: 0; font-size: 12px; word-break: break-all; color: #1D4ED8;">${safeUrl}</p>
      </div>
    </div>
  `;
}

export async function POST(req: Request) {
  try {
    const { email, signingUrl, documentName, senderName } = await req.json();

    if (!email || typeof email !== "string" || !signingUrl || typeof signingUrl !== "string") {
      return NextResponse.json(
        { success: false, error: "Recipient email and signing URL are required." },
        { status: 400 }
      );
    }

    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const origin =
      req.headers.get("origin") ||
      (host ? `${proto}://${host}` : undefined);

    let fullUrl = signingUrl;
    try {
      fullUrl = origin
        ? new URL(signingUrl, origin).toString()
        : new URL(signingUrl).toString();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid signing URL format." },
        { status: 400 }
      );
    }

    const docLabel =
      typeof documentName === "string" && documentName.trim()
        ? documentName.trim()
        : "your document";
    const senderLabel =
      typeof senderName === "string" && senderName.trim()
        ? senderName.trim()
        : "A sender";
    const html = buildSigningEmailHtml(fullUrl, docLabel, senderLabel);
    const subject = `Signature requested: ${docLabel}`;

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const resend = new Resend(resendKey);
      const from =
        process.env.RESEND_FROM_EMAIL ||
        process.env.SENDGRID_VERIFIED_SENDER ||
        "Fidddle <onboarding@resend.dev>";

      const { error } = await resend.emails.send({
        from,
        to: email.trim(),
        subject,
        html,
      });

      if (error) {
        return NextResponse.json(
          { success: false, configured: true, error: error.message },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true, provider: "resend" });
    }

    const sgKey = process.env.SENDGRID_API_KEY;
    const sgSender = process.env.SENDGRID_VERIFIED_SENDER;
    if (sgKey && sgSender) {
      sgMail.setApiKey(sgKey);
      await sgMail.send({
        to: email.trim(),
        from: sgSender,
        subject,
        html,
      });
      return NextResponse.json({ success: true, provider: "sendgrid" });
    }

    return NextResponse.json(
      {
        success: false,
        configured: false,
        error:
          "Email delivery is not configured on this server. Copy and share the signing link directly.",
      },
      { status: 503 }
    );
  } catch (err: unknown) {
    console.error("Email send error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to send email.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
