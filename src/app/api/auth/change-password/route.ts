import { NextResponse } from "next/server";
import { getServerSession, verifyPassword } from "@/lib/auth";
import { sendSecurityNoticeEmail } from "@/lib/mailer";
import { checkRateLimitAsync } from "@/lib/rateLimit";
import { findUserById, updateMerchantPassword } from "@/lib/store";
import { changePasswordSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const rl = await checkRateLimitAsync(`chg-pw:${session.userId}`, 10, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const user = await findUserById(session.userId);
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
    if (user.isDemo) {
      return NextResponse.json(
        { error: "The demo account password cannot be changed." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      const msg =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        "Enter a valid current and new password.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    await updateMerchantPassword(user.id, parsed.data.newPassword);

    sendSecurityNoticeEmail({
      to: user.email,
      name: user.name,
      summary: "Your StampKit account password was just changed.",
    }).catch(() => {});

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not change password." },
      { status: 500 }
    );
  }
}
