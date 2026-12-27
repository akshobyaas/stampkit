import { NextResponse } from "next/server";
import { attachSessionCookie, toPublicUser } from "@/lib/auth";
import { ensureDemoMerchant } from "@/lib/store";

export async function POST(req: Request) {
  try {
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
