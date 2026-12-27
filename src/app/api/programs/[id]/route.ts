import { NextResponse } from "next/server";
import { canManageProgram, getServerSession } from "@/lib/auth";
import {
  deleteProgram,
  findProgram,
  readDb,
  toPublicProgram,
  updateProgram,
} from "@/lib/store";
import { programDesignSchema } from "@/lib/validation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getServerSession();
  const db = await readDb();
  const program = findProgram(db, id);
  if (!program) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  const allowed = canManageProgram(program, session);
  const cards = allowed
    ? db.cards
        .filter((c) => c.programId === program.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    : [];
  const events = allowed
    ? db.events.filter((e) => e.programId === program.id).slice(0, 40)
    : [];

  return NextResponse.json({
    program: toPublicProgram(program, allowed ? db : undefined),
    cards,
    events,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSession();
    const existingDb = await readDb();
    const existing = findProgram(existingDb, id);
    if (!existing) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }
    if (!canManageProgram(existing, session)) {
      return NextResponse.json(
        { error: "Sign in as the owner of this program to edit it." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const clearStaffPin = Boolean(body?.clearStaffPin);
    const parsed = programDesignSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid update payload",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updateProgram(id, { ...parsed.data, clearStaffPin });
    if (!updated) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }
    const db = await readDb();
    return NextResponse.json({ program: toPublicProgram(updated, db) });
  } catch {
    return NextResponse.json(
      { error: "Failed to update program" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getServerSession();
  const db = await readDb();
  const target = findProgram(db, id);
  if (!target) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }
  if (!canManageProgram(target, session)) {
    return NextResponse.json(
      { error: "Sign in as the owner of this program to delete it." },
      { status: 403 }
    );
  }
  const ok = await deleteProgram(id);
  if (!ok) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
