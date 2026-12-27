import { NextResponse } from "next/server";
import { getServerSession, isAdminSession } from "@/lib/auth";
import { deleteProgram } from "@/lib/store";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!isAdminSession(session)) {
    return NextResponse.json({ error: "Admin access only." }, { status: 403 });
  }

  const { id } = await context.params;
  const ok = await deleteProgram(id);
  if (!ok) {
    return NextResponse.json({ error: "Program not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, id });
}
