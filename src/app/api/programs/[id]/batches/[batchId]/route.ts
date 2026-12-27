import { NextResponse } from "next/server";
import { canManageProgram, getServerSession } from "@/lib/auth";
import {
  deleteUnclaimedBatchCards,
  findProgram,
  getProgramBatch,
  readDb,
  toPublicProgram,
} from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; batchId: string }> }
) {
  const { id, batchId } = await context.params;
  const session = await getServerSession();
  const result = await getProgramBatch(id, batchId);
  if (!result) {
    return NextResponse.json({ error: "Batch not found" }, { status: 404 });
  }
  if (!canManageProgram(result.program, session)) {
    return NextResponse.json(
      { error: "Sign in as the owner to access this batch." },
      { status: 403 }
    );
  }
  return NextResponse.json({
    program: toPublicProgram(result.program),
    batch: result.batch,
    cards: result.cards,
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; batchId: string }> }
) {
  const { id, batchId } = await context.params;
  const session = await getServerSession();
  const db = await readDb();
  const program = findProgram(db, id);
  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }
  if (!canManageProgram(program, session)) {
    return NextResponse.json(
      { error: "Sign in as the owner to clean this batch." },
      { status: 403 }
    );
  }
  const result = await deleteUnclaimedBatchCards(id, batchId);
  if (!result) {
    return NextResponse.json({ error: "Batch not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, ...result });
}
