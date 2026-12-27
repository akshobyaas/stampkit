import { NextResponse } from "next/server";
import { findCard, findProgram, readDb, toPublicProgram } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = await readDb();
  const card = findCard(db, token);
  if (!card) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  const program = findProgram(db, card.programId);
  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }
  const events = db.events.filter((e) => e.cardId === card.id).slice(0, 20);
  return NextResponse.json({
    card,
    program: toPublicProgram(program),
    events,
  });
}
