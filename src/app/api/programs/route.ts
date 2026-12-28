import { NextResponse } from "next/server";
import { getServerSession, isDemoProgram } from "@/lib/auth";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { createProgram, readDb, toPublicProgram } from "@/lib/store";
import { programDesignSchema } from "@/lib/validation";

export async function GET() {
  const session = await getServerSession();
  const db = await readDb();
  const visible = db.programs.filter((p) =>
    session ? p.ownerId === session.userId || isDemoProgram(p) : isDemoProgram(p)
  );
  const programs = visible.map((p) => toPublicProgram(p, db));
  return NextResponse.json({ programs, signedIn: Boolean(session) });
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`program-create:${ip}`, 20, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many programs created. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Sign in to publish your loyalty program." },
        { status: 401 }
      );
    }
    const body = await req.json();
    const parsed = programDesignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid program configuration",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = await createProgram({
      ...parsed.data,
      ownerId: session.userId,
    });
    const db = await readDb();
    return NextResponse.json(
      { program: toPublicProgram(created, db) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create program" },
      { status: 500 }
    );
  }
}
