import { NextResponse } from "next/server";
import { canManageProgram, getServerSession } from "@/lib/auth";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import {
  findCard,
  findCardByToken,
  findProgram,
  readDb,
  toPublicProgram,
} from "@/lib/store";

export async function GET(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(req);
  const rl = await checkRateLimitAsync(`card-get:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${rl.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { token } = await context.params;
  const session = await getServerSession();
  const db = await readDb();

  // Public callers must present the secret card token; owners/demo may look up by shortCode/id
  const cardByToken = findCardByToken(db, token);
  const cardAny = cardByToken || findCard(db, token);
  if (!cardAny) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  const program = findProgram(db, cardAny.programId);
  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  const isOwner = canManageProgram(program, session);
  if (!cardByToken && !isOwner) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const events = db.events.filter((e) => e.cardId === cardAny.id).slice(0, 20);
  const safeCard = isOwner
    ? cardAny
    : {
        ...cardAny,
        customerPhone: "",
        customerEmail: "",
      };

  return NextResponse.json({
    card: safeCard,
    program: toPublicProgram(program),
    events,
  });
}
