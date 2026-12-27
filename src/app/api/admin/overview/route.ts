import { NextResponse } from "next/server";
import { getAdminEmail, getServerSession, isAdminSession, toPublicUser } from "@/lib/auth";
import { readDb, toPublicProgram } from "@/lib/store";

export async function GET() {
  const adminEmail = getAdminEmail();
  if (!adminEmail) {
    return NextResponse.json(
      {
        error:
          "Admin dashboard is locked. Set ADMIN_EMAIL in your environment variables to enable it.",
        code: "ADMIN_UNCONFIGURED",
      },
      { status: 503 }
    );
  }

  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Sign in required.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  if (!isAdminSession(session)) {
    return NextResponse.json(
      { error: "Admin access only.", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const db = await readDb();
  const storageMode =
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ? "upstash-redis"
      : process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
        ? "vercel-kv"
        : process.env.NODE_ENV === "production"
          ? "memory-fallback"
          : "local-json";

  const users = (db.users || []).map((u) => {
    const owned = db.programs.filter((p) => p.ownerId === u.id);
    return {
      ...toPublicUser(u),
      programCount: owned.length,
    };
  });

  const userEmailById = new Map(users.map((u) => [u.id, u.email]));
  const programs = db.programs.map((p) => ({
    ...toPublicProgram(p, db),
    ownerEmail: p.ownerId ? userEmailById.get(p.ownerId) || "unknown" : "demo",
  }));

  const totals = {
    users: users.length,
    programs: programs.length,
    cards: db.cards.length,
    claimedCards: db.cards.filter((c) => c.isClaimed !== false).length,
    totalStamps: db.cards.reduce((s, c) => s + c.lifetimeStamps, 0),
    totalRedemptions: db.cards.reduce((s, c) => s + c.rewardsRedeemed, 0),
    events: (db.events || []).length,
  };

  return NextResponse.json(
    {
      storageMode,
      totals,
      users,
      programs,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
