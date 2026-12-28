import { NextResponse } from "next/server";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { claimCustomerCard, toPublicProgram } from "@/lib/store";
import { claimCardSchema } from "@/lib/validation";

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`claim:${ip}`, 20, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many claim attempts. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const { token } = await context.params;
    const body = await req.json();
    const parsed = claimCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please enter your name to claim this card",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await claimCustomerCard(token, parsed.data);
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
      { error: "Failed to claim card" },
      { status: 500 }
    );
  }
}
