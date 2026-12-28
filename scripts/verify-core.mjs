import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Targeted unit checks for security-critical store behavior:
 * 1. Salted per-shop staff PIN hashing + legacy SHA-256 compatibility
 * 2. OTP single-use, target-email binding, and 5-attempt lockout
 * 3. Redis readDb() never overwrites live data on malformed JSON,
 *    and writeDb() throws on HTTP 500 instead of swallowing failures.
 */
const DB_FILE = path.join(process.cwd(), ".data", "stampkit-db.json");
const backupDb = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, "utf8") : null;

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`PASS  ${name}`);
}

try {
  // Isolate from real Upstash env vars for deterministic tests
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  process.env.AUTH_SECRET = "local-unit-test-secret-32-chars-min";

  const store = await import("../src/lib/store.ts");

  await test("hashPin uses unique random salt per call and verifies cleanly", () => {
    const h1 = store.hashPin("4321");
    const h2 = store.hashPin("4321");
    assert.ok(h1.includes(":"), "salted hash must contain ':' separator");
    assert.notEqual(h1, h2, "identical PINs must get different random salts");
    assert.equal(store.verifyStaffPin({ staffPinHash: h1 }, "4321"), true);
    assert.equal(store.verifyStaffPin({ staffPinHash: h1 }, "9999"), false);
    assert.equal(store.verifyStaffPin({ staffPinHash: h1 }, "43"), false);
  });

  await test("verifyStaffPin still accepts legacy stampkit-pin-v1 SHA-256 hash", () => {
    const legacyHash = crypto
      .createHash("sha256")
      .update("stampkit-pin-v1:1234")
      .digest("hex");
    assert.equal(store.verifyStaffPin({ staffPinHash: legacyHash }, "1234"), true);
    assert.equal(store.verifyStaffPin({ staffPinHash: legacyHash }, "0000"), false);
  });

  await test("OTP is single-use, bound to targetEmail, and burns after 5 wrong tries", async () => {
    const { code } = await store.createOtpChallenge({
      userId: "user_unit_test",
      purpose: "password_reset",
      targetEmail: "owner@example.com",
    });
    assert.match(code, /^\d{6}$/);

    // Wrong target email fails
    const wrongEmail = await store.consumeOtpChallenge({
      userId: "user_unit_test",
      purpose: "password_reset",
      targetEmail: "other@example.com",
      code,
    });
    assert.equal(wrongEmail.ok, false);

    // Correct consume succeeds once, replay fails
    const ok1 = await store.consumeOtpChallenge({
      userId: "user_unit_test",
      purpose: "password_reset",
      targetEmail: "owner@example.com",
      code,
    });
    assert.equal(ok1.ok, true);
    const replay = await store.consumeOtpChallenge({
      userId: "user_unit_test",
      purpose: "password_reset",
      targetEmail: "owner@example.com",
      code,
    });
    assert.equal(replay.ok, false);

    // 5 wrong attempts auto-burn the valid code
    const challenge2 = await store.createOtpChallenge({
      userId: "user_unit_test",
      purpose: "email_change",
      targetEmail: "new@example.com",
    });
    const wrongCode = challenge2.code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) {
      const res = await store.consumeOtpChallenge({
        userId: "user_unit_test",
        purpose: "email_change",
        targetEmail: "new@example.com",
        code: wrongCode,
      });
      assert.equal(res.ok, false);
    }
    const afterBurn = await store.consumeOtpChallenge({
      userId: "user_unit_test",
      purpose: "email_change",
      targetEmail: "new@example.com",
      code: challenge2.code,
    });
    assert.equal(afterBurn.ok, false, "burned OTP must reject even the real code");
  });

  await test("readDb throws on malformed Redis payload instead of wiping live data", async () => {
    const origFetch = globalThis.fetch;
    let sawSet = false;
    process.env.UPSTASH_REDIS_REST_URL = "https://mock-redis.local";
    process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
    globalThis.fetch = async (url, init) => {
      if (init?.method === "POST") {
        sawSet = true;
        return new Response(JSON.stringify({ result: "OK" }), { status: 200 });
      }
      return new Response(JSON.stringify({ result: JSON.stringify({ broken: true }) }), {
        status: 200,
      });
    };
    try {
      await assert.rejects(() => store.readDb(), /malformed/i);
      assert.equal(sawSet, false, "readDb must NEVER overwrite Redis on malformed payload");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await test("writeDb throws when Redis SET fails instead of swallowing the error", async () => {
    const origFetch = globalThis.fetch;
    process.env.UPSTASH_REDIS_REST_URL = "https://mock-redis.local";
    process.env.UPSTASH_REDIS_REST_TOKEN = "mock-token";
    globalThis.fetch = async () => new Response("err", { status: 500 });
    try {
      await assert.rejects(
        () => store.writeDb({ programs: [], cards: [], events: [] }),
        /HTTP 500/
      );
    } finally {
      globalThis.fetch = origFetch;
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    }
  });

  console.log(`\nCore checks passed: ${passed}/5`);
} finally {
  if (backupDb !== null) {
    fs.writeFileSync(DB_FILE, backupDb, "utf8");
  }
}
