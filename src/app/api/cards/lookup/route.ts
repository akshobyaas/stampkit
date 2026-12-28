import { NextResponse } from "next/server";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { findCardByPhone, readDb } from "@/lib/store";
import { lookupCardSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`lookup:${ip}`, 20, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many lookups. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = lookupCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter your full 10-digit phone number to recover your card." },
        { status: 400 }
      );
    }

    const digits = parsed.data.phone.replace(/\D/g, "");
    if (digits.length < 10) {
      return NextResponse.json(
        { error: "Enter your full 10-digit phone number to recover your card." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const card = findCardByPhone(db, parsed.data.programId, parsed.data.phone);
    if (!card) {
      return NextResponse.json(
        { error: "No loyalty card found for that phone number." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      token: card.token,
      shortCode: card.shortCode,
      customerName: card.customerName,
      stamps: card.stamps,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not look up card right now." },
      { status: 500 }
    );
  }
}
