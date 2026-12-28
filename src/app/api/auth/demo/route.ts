import { NextResponse } from "next/server";
import { attachSessionCookie, toPublicUser } from "@/lib/auth";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { ensureDemoMerchant } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`demo:${ip}`, 20, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many demo sign-in attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }
    const demo = await ensureDemoMerchant();
    const publicUser = toPublicUser(demo);
    const res = NextResponse.json({ user: publicUser });
    attachSessionCookie(res, publicUser, req);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to start demo session" },
      { status: 500 }
    );
  }
}
