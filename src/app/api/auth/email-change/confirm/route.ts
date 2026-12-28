import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  getServerSession,
  toPublicUser,
} from "@/lib/auth";
import { sendSecurityNoticeEmail } from "@/lib/mailer";
import { checkRateLimitAsync } from "@/lib/rateLimit";
import {
  consumeOtpChallenge,
  findUserById,
  updateMerchantEmail,
} from "@/lib/store";
import { confirmEmailChangeSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const rl = await checkRateLimitAsync(`email-chg-confirm:${session.userId}`, 10, 10 * 60_000);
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
        { error: "The demo account email cannot be changed." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = confirmEmailChangeSchema.safeParse(body);
    if (!parsed.success) {
      const msg =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        "Enter the new email and 6-digit code.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const normNew = parsed.data.newEmail.trim().toLowerCase();
    const check = await consumeOtpChallenge({
      userId: user.id,
      purpose: "email_change",
      targetEmail: normNew,
      code: parsed.data.code,
    });
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const updated = await updateMerchantEmail(user.id, normNew);
    if (!updated) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
    if ("error" in updated) {
      return NextResponse.json(
        { error: updated.error },
        { status: updated.status }
      );
    }

    sendSecurityNoticeEmail({
      to: updated.oldEmail,
      name: updated.user.name,
      summary: `Your StampKit login email was changed to ${updated.user.email}.`,
    }).catch(() => {});

    const publicUser = toPublicUser(updated.user);
    const res = NextResponse.json({
      ok: true,
      user: publicUser,
      message: `Email updated to ${publicUser.email}.`,
    });
    attachSessionCookie(res, publicUser, req);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Could not confirm email change." },
      { status: 500 }
    );
  }
}
