import { NextResponse } from "next/server";
import { canManageProgram, getServerSession } from "@/lib/auth";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import {
  findCard,
  findProgram,
  readDb,
  redeemCardReward,
  toPublicProgram,
  verifyStaffPin,
} from "@/lib/store";
import { redeemActionSchema } from "@/lib/validation";

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = getClientIp(req);
    const { token } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = redeemActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid redeem payload" },
        { status: 400 }
      );
    }

    const session = await getServerSession();
    const db = await readDb();
    const card = findCard(db, token);
    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    const program = findProgram(db, card.programId);
    if (!program) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    // Rate-limit redeem/PIN attempts per program + IP to stop 4-digit PIN brute-forcing
    const rl = await checkRateLimitAsync(`redeem:${program.id}:${ip}`, 25, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many redeem attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const isOwner = canManageProgram(program, session);
    const pinAllowed =
      Boolean(program.staffPinHash) &&
      verifyStaffPin(program, parsed.data.staffPin);

    if (!isOwner && !pinAllowed) {
      return NextResponse.json(
        {
          error: program.staffPinHash
            ? "Valid 4-digit staff PIN or owner sign-in required"
            : "Sign in as the shop owner to redeem rewards",
        },
        { status: 401 }
      );
    }

    const result = await redeemCardReward(card.token, parsed.data.note);
    if (!result) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      card: result.card,
      program: toPublicProgram(result.program),
      event: result.event,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to redeem reward" },
      { status: 500 }
    );
  }
}
