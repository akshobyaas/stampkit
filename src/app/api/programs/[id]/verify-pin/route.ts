import { NextResponse } from "next/server";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { findProgram, readDb, verifyStaffPin } from "@/lib/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`pin:${id}:${ip}`, 15, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many PIN attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const db = await readDb();
    const program = findProgram(db, id);
    if (!program) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    const valid = verifyStaffPin(program, String(body?.pin ?? ""));
    if (!valid) {
      return NextResponse.json({ error: "Incorrect PIN" }, { status: 401 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to verify PIN" },
      { status: 500 }
    );
  }
}
