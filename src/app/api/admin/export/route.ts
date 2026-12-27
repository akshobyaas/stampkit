import { NextResponse } from "next/server";
import { getServerSession, isAdminSession } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!isAdminSession(session)) {
    return NextResponse.json({ error: "Admin access only." }, { status: 403 });
  }

  const db = await readDb();
  const safeExport = {
    exportedAt: new Date().toISOString(),
    users: (db.users || []).map(({ passwordHash: _pw, ...u }) => {
      void _pw;
      return u;
    }),
    programs: db.programs.map(({ staffPinHash: _pin, ...p }) => {
      void _pin;
      return p;
    }),
    cards: db.cards,
    batches: db.batches || [],
    events: db.events || [],
    // OTP hashes are intentionally excluded from backups
  };

  return new NextResponse(JSON.stringify(safeExport, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="stampkit-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
