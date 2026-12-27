import { NextResponse } from "next/server";
import { getServerSession, isAdminSession } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  return NextResponse.json(
    {
      user: {
        id: session.userId,
        email: session.email,
        name: session.name,
        isAdmin: isAdminSession(session),
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
