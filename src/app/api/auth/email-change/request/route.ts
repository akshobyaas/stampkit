import { NextResponse } from "next/server";
import { getServerSession, verifyPassword } from "@/lib/auth";
import { isMailConfigured, sendOtpEmail } from "@/lib/mailer";
import { checkRateLimitAsync } from "@/lib/rateLimit";
import { createOtpChallenge, findUserByEmail, findUserById } from "@/lib/store";
import { requestEmailChangeSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const rl = await checkRateLimitAsync(`email-chg-req:${session.userId}`, 5, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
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

    const user = await findUserById(session.userId);
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
    if (user.isDemo) {
      return NextResponse.json(
        { error: "The demo account email cannot be changed." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = requestEmailChangeSchema.safeParse(body);
    if (!parsed.success) {
      const msg =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        "Enter a valid new email and current password.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const normNew = parsed.data.newEmail.trim().toLowerCase();
    if (normNew === user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "That is already your current email address." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(normNew);
    if (existing) {
      return NextResponse.json(
        { error: "That email is already registered to another account." },
        { status: 409 }
      );
    }

    const { code } = await createOtpChallenge({
      userId: user.id,
      purpose: "email_change",
      targetEmail: normNew,
    });

    const sent = await sendOtpEmail({
      to: normNew,
      name: user.name,
      code,
      purpose: "email_change",
    });

    if (!sent.sent) {
      return NextResponse.json(
        { error: "Could not send verification code right now. Try again shortly." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `We sent a 6-digit verification code to ${normNew}.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not start email change." },
      { status: 500 }
    );
  }
}
