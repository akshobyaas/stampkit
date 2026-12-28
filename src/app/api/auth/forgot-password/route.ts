import { NextResponse } from "next/server";
import { isMailConfigured, sendOtpEmail } from "@/lib/mailer";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { createOtpChallenge, findUserByEmail } from "@/lib/store";
import { forgotPasswordSchema } from "@/lib/validation";

const GENERIC_OK_MSG =
  "If an account exists for that email, we sent a 6-digit reset code.";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipRl = await checkRateLimitAsync(`forgot-ip:${ip}`, 8, 10 * 60_000);
    if (!ipRl.allowed) {
      return NextResponse.json(
        { error: `Too many reset requests. Wait ${ipRl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(ipRl.retryAfterSeconds) } }
      );
    }

    if (!isMailConfigured()) {
      return NextResponse.json(
        {
          error:
            "Email sending is not configured on the server yet. Please contact mailsfromstampkit@gmail.com.",
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const normEmail = parsed.data.email.trim().toLowerCase();
    const emailRl = await checkRateLimitAsync(`forgot-email:${normEmail}`, 3, 10 * 60_000);
    if (!emailRl.allowed) {
      return NextResponse.json(
        { error: `Please wait ${emailRl.retryAfterSeconds}s before requesting another code.` },
        { status: 429, headers: { "Retry-After": String(emailRl.retryAfterSeconds) } }
      );
    }

    const user = await findUserByEmail(normEmail);
    if (!user || user.isDemo) {
      // Return generic success to prevent email enumeration
      return NextResponse.json({ ok: true, message: GENERIC_OK_MSG });
    }

    const { code } = await createOtpChallenge({
      userId: user.id,
      purpose: "password_reset",
      targetEmail: user.email,
    });

    const sent = await sendOtpEmail({
      to: user.email,
      name: user.name,
      code,
      purpose: "password_reset",
    });

    if (!sent.sent) {
      return NextResponse.json(
        { error: "Could not send reset email right now. Please try again in a minute." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, message: GENERIC_OK_MSG });
  } catch {
    return NextResponse.json(
      { error: "Could not process password reset request." },
      { status: 500 }
    );
  }
}
