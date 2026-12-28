import { NextResponse } from "next/server";
import { checkRateLimitAsync, getClientIp } from "@/lib/rateLimit";
import { createCustomerCard, toPublicProgram } from "@/lib/store";
import { createCardSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimitAsync(`join:${ip}`, 40, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many card sign-ups. Wait ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }
    const body = await req.json();
    const parsed = createCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please enter a valid name",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await createCustomerCard(parsed.data);
    if (!result) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        card: result.card,
        program: toPublicProgram(result.program),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create loyalty card" },
      { status: 500 }
    );
  }
}
