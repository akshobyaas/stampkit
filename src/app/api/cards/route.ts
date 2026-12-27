import { NextResponse } from "next/server";
import { createCustomerCard, toPublicProgram } from "@/lib/store";
import { createCardSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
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
