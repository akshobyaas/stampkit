import nodemailer, { type Transporter } from "nodemailer";

export type MailSendResult =
  | { sent: true; messageId: string }
  | { sent: false; reason: "not_configured" | "error"; error?: string };

const DEFAULT_GMAIL_USER = "mailsfromstampkit@gmail.com";

declare global {
  var __stampkitMailer: Transporter | undefined;
}

function getMailConfig(): { user: string; pass: string } | null {
  const user = (process.env.GMAIL_USER?.trim() || DEFAULT_GMAIL_USER).toLowerCase();
  const rawPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();
  if (!user || !rawPass) return null;
  return { user, pass: rawPass };
}

export function isMailConfigured(): boolean {
  return getMailConfig() !== null;
}

function getTransporter(): { transporter: Transporter; user: string } | null {
  const cfg = getMailConfig();
  if (!cfg) return null;
  if (!globalThis.__stampkitMailer) {
    globalThis.__stampkitMailer = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
  }
  return { transporter: globalThis.__stampkitMailer, user: cfg.user };
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderEmailShell({
  title,
  preheader,
  bodyHtml,
}: {
  title: string;
  preheader: string;
  bodyHtml: string;
}): string {
  const safeTitle = escapeHtml(title);
  const safePreheader = escapeHtml(preheader);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;padding:0;background:#E1E7E7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#141615;">
    <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#FFFFFF;border:2px solid #141615;">
            <tr>
              <td style="padding:20px 28px;border-bottom:2px solid #141615;background:#141615;">
                <span style="font-size:18px;font-weight:900;letter-spacing:0.06em;color:#FFFFFF;text-transform:uppercase;">STAMP<span style="color:#B81104;">KIT</span></span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;font-weight:800;color:#141615;">${safeTitle}</h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;border-top:1px solid #E1E7E7;font-size:12px;line-height:1.5;color:#555A58;">
                Sent by StampKit &middot; <a href="https://stampkit-one.vercel.app" style="color:#B81104;text-decoration:none;font-weight:600;">stampkit-one.vercel.app</a><br />
                Questions? Reply directly to mailsfromstampkit@gmail.com.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendMail({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<MailSendResult> {
  const ctx = getTransporter();
  if (!ctx) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[mailer] GMAIL_APP_PASSWORD not set; skipped email to ${to}: "${subject}"`);
    }
    return { sent: false, reason: "not_configured" };
  }

  try {
    const info = await ctx.transporter.sendMail({
      from: `"StampKit" <${ctx.user}>`,
      replyTo: ctx.user,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error("[mailer] Failed to send email:", err instanceof Error ? err.message : "unknown");
    return {
      sent: false,
      reason: "error",
      error: err instanceof Error ? err.message : "Failed to send email",
    };
  }
}

export async function sendWelcomeEmail({
  to,
  name,
}: {
  to: string;
  name: string;
}): Promise<MailSendResult> {
  const safeName = escapeHtml(name.trim() || "there");
  const subject = "Welcome to StampKit";
  const text = [
    `Hi ${name.trim() || "there"},`,
    "",
    "Welcome to StampKit! Your merchant account is ready.",
    "",
    "You can now create Digital QR / NFC loyalty cards or print-ready sheets (3.5 x 2 in & ATM CR80) for free.",
    "Open your dashboard: https://stampkit-one.vercel.app/dashboard",
    "",
    "— Akshobya, StampKit",
  ].join("\n");

  const html = renderEmailShell({
    title: `Welcome, ${name.trim() || "there"}`,
    preheader: "Your StampKit merchant account is ready.",
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Your StampKit merchant account is live. You can build <strong>Digital QR / NFC</strong> loyalty cards or <strong>printable sheets</strong> (3.5&Prime; &times; 2&Prime; and ATM CR80) right away.</p>
      <p style="margin:22px 0;">
        <a href="https://stampkit-one.vercel.app/dashboard" style="display:inline-block;background:#B81104;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border:2px solid #141615;">Open dashboard</a>
      </p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#555A58;">Need help setting up your first card or print sheet? Just reply to this email, ${safeName}.</p>
    `,
  });

  return sendMail({ to, subject, text, html });
}

export async function sendOtpEmail({
  to,
  name,
  code,
  purpose,
}: {
  to: string;
  name: string;
  code: string;
  purpose: "password_reset" | "email_change";
}): Promise<MailSendResult> {
  const isReset = purpose === "password_reset";
  const subject = isReset
    ? `${code} is your StampKit password reset code`
    : `${code} is your StampKit email verification code`;
  const heading = isReset ? "Reset your password" : "Verify your new email";
  const lead = isReset
    ? "Use this 6-digit code to set a new password for your StampKit account:"
    : "Use this 6-digit code to confirm changing your StampKit login email to this address:";

  const text = [
    `Hi ${name.trim() || "there"},`,
    "",
    lead,
    "",
    `    ${code}`,
    "",
    "This code expires in 10 minutes. Do not share it with anyone.",
    "If you didn't request this, you can safely ignore this email.",
  ].join("\n");

  const html = renderEmailShell({
    title: heading,
    preheader: `Your StampKit verification code is ${code}.`,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hi ${escapeHtml(name.trim() || "there")},</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">${escapeHtml(lead)}</p>
      <div style="margin:0 0 20px;padding:18px;background:#E1E7E7;border:2px solid #141615;text-align:center;">
        <span style="font-size:32px;font-weight:900;letter-spacing:0.28em;color:#141615;">${escapeHtml(code)}</span>
      </div>
      <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#555A58;">This code expires in <strong>10 minutes</strong> and works once.</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#555A58;">If you didn&rsquo;t request this, you can safely ignore this email &mdash; your account stays untouched.</p>
    `,
  });

  return sendMail({ to, subject, text, html });
}

export async function sendSecurityNoticeEmail({
  to,
  name,
  summary,
}: {
  to: string;
  name: string;
  summary: string;
}): Promise<MailSendResult> {
  const subject = "Security notice on your StampKit account";
  const text = [
    `Hi ${name.trim() || "there"},`,
    "",
    summary,
    "",
    "If this was you, no action is needed.",
    "If you didn't do this, reply immediately to mailsfromstampkit@gmail.com.",
  ].join("\n");

  const html = renderEmailShell({
    title: "Account updated",
    preheader: summary,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hi ${escapeHtml(name.trim() || "there")},</p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">${escapeHtml(summary)}</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#555A58;">If this was you, no action is needed. If you did not make this change, reply immediately to <strong>mailsfromstampkit@gmail.com</strong>.</p>
    `,
  });

  return sendMail({ to, subject, text, html });
}
