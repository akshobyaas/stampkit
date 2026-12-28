import { NextResponse } from "next/server";
import { sendSecurityNoticeEmail } from "@/lib/mailer";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import {
  consumeOtpChallenge,
  findUserByEmail,
  updateMerchantPassword,
} from "@/lib/store";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`reset-ip:${ip}`, 12, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      const msg =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        "Check your email, 6-digit code, and new password.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const normEmail = parsed.data.email.trim().toLowerCase();
    const user = await findUserByEmail(normEmail);
    if (!user || user.isDemo) {
      return NextResponse.json(
        { error: "Code expired or invalid. Request a new code." },
        { status: 400 }
      );
    }

    const check = await consumeOtpChallenge({
      userId: user.id,
      purpose: "password_reset",
      targetEmail: user.email,
      code: parsed.data.code,
    });
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    await updateMerchantPassword(user.id, parsed.data.newPassword);

    sendSecurityNoticeEmail({
      to: user.email,
      name: user.name,
      summary: "Your StampKit password was just reset using a 6-digit email code.",
    }).catch(() => {});

    return NextResponse.json({
      ok: true,
      message: "Password updated. You can sign in now.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reset password." },
      { status: 500 }
    );
  }
}
