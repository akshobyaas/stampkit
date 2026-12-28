import { NextResponse } from "next/server";
import { canManageProgram, getServerSession } from "@/lib/auth";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import {
  addStampsToCard,
  findCard,
  findProgram,
  readDb,
  toPublicProgram,
  verifyStaffPin,
} from "@/lib/store";
import { stampActionSchema } from "@/lib/validation";

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = getClientIp(req);
    const { token } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = stampActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stamp payload" },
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

    // Rate-limit PIN/stamp attempts per program + IP to stop 4-digit PIN brute-forcing
    const rl = await checkRateLimitAsync(`stamp:${program.id}:${ip}`, 40, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many stamp attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const isOwner = canManageProgram(program, session);
    const pinAllowed =
      Boolean(program.staffPinHash) &&
      verifyStaffPin(program, parsed.data.staffPin);

    // Private programs require either an authenticated owner/admin OR a valid staff PIN
    if (!isOwner && !pinAllowed) {
      return NextResponse.json(
        {
          error: program.staffPinHash
            ? "Valid 4-digit staff PIN or owner sign-in required"
            : "Sign in as the shop owner to stamp cards",
        },
        { status: 401 }
      );
    }

    const result = await addStampsToCard(
      card.token,
      parsed.data.amount,
      parsed.data.note
    );
    if (!result) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    return NextResponse.json({
      card: result.card,
      program: toPublicProgram(result.program),
      event: result.event,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to stamp card" },
      { status: 500 }
    );
  }
}
