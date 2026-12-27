import { NextResponse } from "next/server";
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
    const { token } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = redeemActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid redeem payload" },
        { status: 400 }
      );
    }

    const db = await readDb();
    const card = findCard(db, token);
    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    const program = findProgram(db, card.programId);
    if (!program) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }
    if (!verifyStaffPin(program, parsed.data.staffPin)) {
      return NextResponse.json(
        { error: "Valid 4-digit staff PIN required" },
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
