import { NextResponse } from "next/server";
import { canManageProgram, getServerSession } from "@/lib/auth";
import {
  createPrintBatch,
  findProgram,
  listProgramBatches,
  readDb,
  toPublicProgram,
} from "@/lib/store";
import { createBatchSchema } from "@/lib/validation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getServerSession();
  const result = await listProgramBatches(id);
  if (!result) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }
  if (!canManageProgram(result.program, session)) {
    return NextResponse.json(
      { error: "Sign in as the owner to view print batches." },
      { status: 403 }
    );
  }
  return NextResponse.json({
    program: toPublicProgram(result.program),
    batches: result.batches,
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSession();
    const db = await readDb();
    const program = findProgram(db, id);
    if (!program) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }
    if (!canManageProgram(program, session)) {
      return NextResponse.json(
        { error: "Sign in as the owner to generate print batches." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid batch configuration",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await createPrintBatch(id, parsed.data);
    if (!result) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        program: toPublicProgram(result.program),
        batch: result.batch,
        cards: result.cards,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create print batch" },
      { status: 500 }
    );
  }
}
