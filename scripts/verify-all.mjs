import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3001";
const DB_FILE = path.join(process.cwd(), ".data", "stampkit-db.json");

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

function cookieJar() {
  const jar = new Map();
  return {
    absorb(res) {
      const setCookies =
        typeof res.headers.getSetCookie === "function"
          ? res.headers.getSetCookie()
          : [];
      for (const sc of setCookies) {
        const pair = sc.split(";")[0];
        const eq = pair.indexOf("=");
        if (eq === -1) continue;
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (!v || sc.toLowerCase().includes("max-age=0")) jar.delete(k);
        else jar.set(k, v);
      }
    },
    header() {
      return Array.from(jar.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    },
  };
}

async function req(p, { method = "GET", body, jar } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (jar) {
    const c = jar.header();
    if (c) headers["Cookie"] = c;
  }
  const res = await fetch(`${BASE}${p}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  if (jar) jar.absorb(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-JSON
  }
  return { status: res.status, headers: res.headers, text, json };
}

const baseDesign = (overrides = {}) => ({
  businessName: "QA Verify Shop",
  tagline: "Automated Check",
  category: "Cafe & Coffee",
  logoIcon: "coffee",
  primaryColor: "#111827",
  secondaryColor: "#374151",
  accentColor: "#1D4ED8",
  backgroundColor: "#FFFFFF",
  textColor: "#111827",
  pattern: "dots",
  stampIcon: "coffee",
  stampShape: "circle",
  stampsRequired: 6,
  rewardTitle: "Free Coffee",
  rewardSubtitle: "",
  frontFooterText: "6 stamps = free drink",
  backHeadline: "Thanks",
  address: "",
  phone: "",
  website: "",
  instagram: "",
  terms: "",
  includeQrOnBack: true,
  ...overrides,
});

const createdProgramIds = [];
const createdEmails = [];
const jarA = cookieJar();
const jarB = cookieJar();

try {
  // 1. Routes & PWA
  const routes = [
    "/",
    "/templates",
    "/builder",
    "/login",
    "/dashboard",
    "/dashboard/prog_demo_cafe",
    "/dashboard/prog_demo_cafe/print",
    "/dashboard/prog_demo_cafe/scan",
    "/join/roast-and-ritual",
    "/card/demo7maya4k2",
  ];
  await test("All 10 app pages return HTTP 200", async () => {
    for (const r of routes) {
      const res = await req(r);
      assert.equal(res.status, 200, `${r} returned ${res.status}`);
    }
  });

  await test("PWA manifest and icon return HTTP 200", async () => {
    const m = await req("/manifest.webmanifest");
    assert.equal(m.status, 200);
    assert.equal(m.json.display, "standalone");
    const i = await req("/icon.svg");
    assert.equal(i.status, 200);
  });

  // 2. Auth & Multi-Merchant Isolation
  const emailA = `qa-a-${Date.now()}@test.shop`;
  const emailB = `qa-b-${Date.now()}@test.shop`;
  createdEmails.push(emailA, emailB);
  let privProgId = "";

  await test("Auth register, duplicate 409, wrong password 401, me, logout, demo", async () => {
    const rA = await req("/api/auth/register", {
      method: "POST",
      body: { name: "Alice QA", email: emailA, password: "password123" },
      jar: jarA,
    });
    assert.equal(rA.status, 201);
    assert.equal(rA.json.user.email, emailA);

    const dup = await req("/api/auth/register", {
      method: "POST",
      body: { name: "Alice Dup", email: emailA, password: "password123" },
    });
    assert.equal(dup.status, 409);

    const badLogin = await req("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password: "wrong" },
    });
    assert.equal(badLogin.status, 401);

    const meA = await req("/api/auth/me", { jar: jarA });
    assert.equal(meA.json.user.email, emailA);

    await req("/api/auth/register", {
      method: "POST",
      body: { name: "Bob QA", email: emailB, password: "password123" },
      jar: jarB,
    });

    const jarDemo = cookieJar();
    const demo = await req("/api/auth/demo", { method: "POST", jar: jarDemo });
    assert.equal(demo.status, 200);
    assert.equal(demo.json.user.email, "demo@stampkit.app");
    const out = await req("/api/auth/logout", { method: "POST", jar: jarDemo });
    assert.equal(out.status, 200);
  });

  await test("Private merchant isolation (GET list, cards/events redaction, 403 mutations)", async () => {
    // Signed-out POST /api/programs must return 401
    const guestPost = await req("/api/programs", {
      method: "POST",
      body: baseDesign({ businessName: "Unauthed Attempt" }),
    });
    assert.equal(guestPost.status, 401);

    const pA = await req("/api/programs", {
      method: "POST",
      body: baseDesign({ businessName: "Alice Secret Cafe" }),
      jar: jarA,
    });
    assert.equal(pA.status, 201);
    privProgId = pA.json.program.id;
    createdProgramIds.push(privProgId);

    // Issue a customer card on Alice's program
    const cRes = await req("/api/cards", {
      method: "POST",
      body: { programId: privProgId, customerName: "Secret Customer" },
    });
    assert.equal(cRes.status, 201);

    // Signed-out list must hide Alice's program
    const pubList = await req("/api/programs");
    assert.equal(
      pubList.json.programs.some((p) => p.id === privProgId),
      false
    );

    // Non-owner GET /api/programs/[id] must redact private cards & events
    const bobRead = await req(`/api/programs/${privProgId}`, { jar: jarB });
    assert.equal(bobRead.status, 200);
    assert.equal(bobRead.json.cards.length, 0);
    assert.equal(bobRead.json.events.length, 0);

    // Owner sees customer card
    const aliceRead = await req(`/api/programs/${privProgId}`, { jar: jarA });
    assert.equal(aliceRead.json.cards.length, 1);

    // Cross-merchant PATCH/DELETE/batches blocked with 403
    assert.equal(
      (
        await req(`/api/programs/${privProgId}`, {
          method: "PATCH",
          body: { businessName: "Hacked" },
          jar: jarB,
        })
      ).status,
      403
    );
    assert.equal(
      (
        await req(`/api/programs/${privProgId}`, {
          method: "DELETE",
          jar: jarB,
        })
      ).status,
      403
    );
    assert.equal(
      (await req(`/api/programs/${privProgId}/batches`, { jar: jarB })).status,
      403
    );
    assert.equal(
      (
        await req(`/api/programs/${privProgId}/batches`, {
          method: "POST",
          body: { count: 8, paperSize: "a4" },
          jar: jarB,
        })
      ).status,
      403
    );
  });

  // 3. Unique-QR Batch + Claim preserving pre-existing stamps + safe cleanup
  await test("Unique-QR batch generation, pre-claim stamp, claim, and safe cleanup", async () => {
    const bRes = await req(`/api/programs/${privProgId}/batches`, {
      method: "POST",
      body: { label: "QA Stack", count: 8, paperSize: "a4" },
      jar: jarA,
    });
    assert.equal(bRes.status, 201);
    const bid = bRes.json.batch.id;
    assert.equal(bRes.json.cards.length, 8);
    assert.equal(new Set(bRes.json.cards.map((c) => c.token)).size, 8);
    assert.equal(new Set(bRes.json.cards.map((c) => c.shortCode)).size, 8);

    const card0 = bRes.json.cards[0];
    const st = await req(`/api/cards/${card0.token}/stamp`, {
      method: "POST",
      body: { amount: 2 },
    });
    assert.equal(st.json.card.stamps, 2);
    assert.equal(st.json.card.isClaimed, false);

    const cl = await req(`/api/cards/${card0.token}/claim`, {
      method: "POST",
      body: { customerName: "Priya QA" },
    });
    assert.equal(cl.status, 200);
    assert.equal(cl.json.card.isClaimed, true);
    assert.equal(cl.json.card.stamps, 2);
    assert.equal(cl.json.event.type, "claim");

    const del = await req(`/api/programs/${privProgId}/batches/${bid}`, {
      method: "DELETE",
      jar: jarA,
    });
    assert.equal(del.status, 200);
    assert.equal(del.json.deletedCount, 7);
    assert.equal(del.json.keptClaimedCount, 1);
  });

  // 4. Points card + Punch pass + Staff PIN guard
  await test("Points card earn/cap/redeem & Punch pass check-in/renew", async () => {
    const pts = await req("/api/programs", {
      method: "POST",
      jar: jarA,
      body: baseDesign({
        businessName: "QA Points",
        programType: "points",
        cardFont: "bold",
        pointsPerUnit: 10,
        unitLabel: "$1",
        targetPoints: 100,
        staffPin: "5678",
      }),
    });
    assert.equal(pts.status, 201);
    const ptsId = pts.json.program.id;
    createdProgramIds.push(ptsId);

    const c = await req("/api/cards", {
      method: "POST",
      body: { programId: ptsId, customerName: "Points Tester" },
    });
    const tok = c.json.card.token;

    // Without PIN -> 401
    assert.equal(
      (await req(`/api/cards/${tok}/stamp`, { method: "POST", body: { amount: 10 } }))
        .status,
      401
    );
    // Wrong PIN -> 401
    assert.equal(
      (await req(`/api/programs/${ptsId}/verify-pin`, { method: "POST", body: { pin: "0000" } }))
        .status,
      401
    );
    // Valid PIN -> 200
    assert.equal(
      (await req(`/api/cards/${tok}/stamp`, { method: "POST", body: { amount: 60, staffPin: "5678" } }))
        .json.card.stamps,
      60
    );
    assert.equal(
      (await req(`/api/cards/${tok}/stamp`, { method: "POST", body: { amount: 50, staffPin: "5678" } }))
        .json.card.stamps,
      100
    );
    const red = await req(`/api/cards/${tok}/redeem`, {
      method: "POST",
      body: { staffPin: "5678" },
    });
    assert.equal(red.status, 200);
    assert.equal(red.json.card.stamps, 0);
    assert.equal(red.json.card.rewardsRedeemed, 1);

    // Punch pass
    const punch = await req("/api/programs", {
      method: "POST",
      jar: jarA,
      body: baseDesign({
        businessName: "QA Punch",
        programType: "punch",
        cardFont: "editorial",
        stampsRequired: 4,
      }),
    });
    const punchId = punch.json.program.id;
    createdProgramIds.push(punchId);
    const pc = await req("/api/cards", {
      method: "POST",
      body: { programId: punchId, customerName: "Punch Tester" },
    });
    const pTok = pc.json.card.token;
    await req(`/api/cards/${pTok}/stamp`, { method: "POST", body: { amount: 4 } });
    const renew = await req(`/api/cards/${pTok}/redeem`, { method: "POST", body: {} });
    assert.equal(renew.status, 200);
    assert.equal(renew.json.card.stamps, 0);
  });

  // 5. Concurrency stress test (20 simultaneous +1 stamps on ONE card!)
  await test("Concurrency stress: 20 simultaneous +1 stamps produce exact count 20", async () => {
    const prog = await req("/api/programs", {
      method: "POST",
      jar: jarA,
      body: baseDesign({
        businessName: "QA Stress Test",
        programType: "points",
        targetPoints: 100,
      }),
    });
    const stressId = prog.json.program.id;
    createdProgramIds.push(stressId);

    const card = await req("/api/cards", {
      method: "POST",
      body: { programId: stressId, customerName: "Stress Runner" },
    });
    const tok = card.json.card.token;

    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        req(`/api/cards/${tok}/stamp`, { method: "POST", body: { amount: 1 } })
      )
    );
    assert.equal(results.every((r) => r.status === 200), true);

    const finalState = await req(`/api/cards/${tok}`);
    assert.equal(
      finalState.json.card.stamps,
      20,
      `Expected 20 stamps without lost updates, got ${finalState.json.card.stamps}`
    );
    assert.equal(finalState.json.card.lifetimeStamps, 20);
  });

  // 6. Rate limiter sanity check
  await test("JSON store remains valid after concurrent writes", async () => {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      assert.ok(Array.isArray(parsed.programs));
      assert.ok(Array.isArray(parsed.cards));
      assert.ok(Array.isArray(parsed.events));
    }
  });
} finally {
  // Clean up test programs via owner jarA or open delete
  for (const id of createdProgramIds) {
    await req(`/api/programs/${id}`, { method: "DELETE", jar: jarA }).catch(() => {});
    await req(`/api/programs/${id}`, { method: "DELETE" }).catch(() => {});
  }
  // Remove synthetic test users created during QA so .data/stampkit-db.json stays pristine
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      if (Array.isArray(parsed.users)) {
        parsed.users = parsed.users.filter(
          (u) =>
            !createdEmails.includes(u.email) &&
            !u.email.startsWith("alice-") &&
            !u.email.startsWith("bob-") &&
            !u.email.startsWith("qa-")
        );
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf8");
    } catch {
      // ignore
    }
  }
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
