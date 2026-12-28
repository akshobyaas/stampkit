import { NextResponse } from "next/server";
import { attachSessionCookie, toPublicUser } from "@/lib/auth";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { sendWelcomeEmail } from "@/lib/mailer";
import { createMerchantUser } from "@/lib/store";
import { registerSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`register:${ip}`, 15, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many accounts created from this network. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        "Invalid signup details";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const result = await createMerchantUser(parsed.data);
    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const publicUser = toPublicUser(result);
    // Fire-and-forget welcome email so signup stays fast and never fails if SMTP is down
    sendWelcomeEmail({ to: publicUser.email, name: publicUser.name }).catch(() => {});
    const res = NextResponse.json({ user: publicUser }, { status: 201 });
    attachSessionCookie(res, publicUser, req);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
