import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { hashPassword, verifyPassword } from "./auth";
import { CARD_TEMPLATES } from "./templates";
import {
  type CustomerCard,
  type DatabaseSchema,
  type MerchantUser,
  type OtpPurpose,
  type OtpRecord,
  type PrintBatch,
  type PrintBatchSummary,
  type Program,
  type ProgramDesign,
  type PublicProgram,
  type StampEvent,
} from "./types";
import { generateId, generateShortCode, generateToken, slugify } from "./utils";

const DB_FILE = path.join(process.cwd(), ".data", "stampkit-db.json");
const REDIS_KEY = "stampkit:db:v1";
const REDIS_LOCK_KEY = "stampkit:lock:v1";
const MAX_EVENTS = 2000;

declare global {
  var __stampkitMemoryDb: DatabaseSchema | undefined;
  var __stampkitDbLock: Promise<unknown> | undefined;
  var __stampkitLastWriteMtime: number | undefined;
}

const RELEASE_LOCK_LUA =
  'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) else return 0 end';

async function acquireRedisLock(
  cfg: { url: string; token: string },
  owner: string
): Promise<boolean> {
  // Retry briefly (~1.5s max) so simultaneous scans on two Vercel instances serialize cleanly.
  for (let attempt = 0; attempt < 15; attempt++) {
    try {
      const res = await fetch(cfg.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["SET", REDIS_LOCK_KEY, owner, "NX", "PX", "4000"]),
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (data.result === "OK") return true;
      }
    } catch {
      return false;
    }
    await new Promise((r) => setTimeout(r, 40 + attempt * 10));
  }
  throw new Error("Database is busy right now. Please try again.");
}

async function releaseRedisLock(
  cfg: { url: string; token: string },
  owner: string
): Promise<void> {
  try {
    await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["EVAL", RELEASE_LOCK_LUA, "1", REDIS_LOCK_KEY, owner]),
      cache: "no-store",
    });
  } catch {
    // Lock auto-expires after 4s PX if release fails
  }
}

/**
 * Serializes all read-modify-write DB mutations within this process and, when
 * Upstash Redis is configured, across serverless instances via a short PX lock.
 * shortcut: single Redis JSON blob, split into per-entity keys past ~500 shops.
 */
async function withDbLock<T>(fn: () => Promise<T>): Promise<T> {
  const previous = globalThis.__stampkitDbLock ?? Promise.resolve();
  let releaseLocal!: () => void;
  const current = new Promise<void>((resolve) => {
    releaseLocal = resolve;
  });
  globalThis.__stampkitDbLock = previous.then(
    () => current,
    () => current
  );
  await previous.catch(() => {});
  const cfg = getUpstashConfig();
  const lockOwner = cfg ? crypto.randomBytes(12).toString("hex") : "";
  let holdsRedisLock = false;
  try {
    if (cfg) {
      holdsRedisLock = await acquireRedisLock(cfg, lockOwner);
    }
    return await fn();
  } finally {
    if (cfg && holdsRedisLock) {
      await releaseRedisLock(cfg, lockOwner);
    }
    releaseLocal();
  }
}

function capEvents(events: StampEvent[]): StampEvent[] {
  return events.length > MAX_EVENTS ? events.slice(0, MAX_EVENTS) : events;
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyStaffPin(
  program: Program,
  inputPin: string | undefined
): boolean {
  if (!program.staffPinHash) return true;
  if (!inputPin || !/^\d{4}$/.test(inputPin)) return false;

  if (program.staffPinHash.includes(":")) {
    const [salt, keyHex] = program.staffPinHash.split(":");
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(inputPin, salt, 32);
    const stored = Buffer.from(keyHex, "hex");
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  // Legacy unsalted-per-shop SHA-256 format kept so existing PINs continue working
  const legacy = crypto
    .createHash("sha256")
    .update(`stampkit-pin-v1:${inputPin}`)
    .digest("hex");
  const a = Buffer.from(legacy, "hex");
  const b = Buffer.from(program.staffPinHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function toPublicProgram(
  program: Program,
  db?: DatabaseSchema
): PublicProgram {
  const { staffPinHash: _hidden, ...rest } = program;
  void _hidden;
  if (!db) return rest;
  const programCards = db.cards.filter((c) => c.programId === program.id);
  const claimedOrActive = programCards.filter(
    (c) => c.isClaimed !== false || c.lifetimeStamps > 0
  );
  const unclaimed = programCards.filter((c) => c.isClaimed === false);
  return {
    ...rest,
    stats: {
      memberCount: claimedOrActive.length,
      unclaimedCount: unclaimed.length,
      totalStamps: programCards.reduce((sum, c) => sum + c.lifetimeStamps, 0),
      totalRedemptions: programCards.reduce(
        (sum, c) => sum + c.rewardsRedeemed,
        0
      ),
    },
  };
}

export const DEMO_MERCHANT_EMAIL = "demo@stampkit.app";
export const DEMO_MERCHANT_ID = "user_demo_merchant";

function createDemoUser(): MerchantUser {
  return {
    id: DEMO_MERCHANT_ID,
    email: DEMO_MERCHANT_EMAIL,
    name: "Demo Merchant",
    passwordHash: hashPassword("stampkit123"),
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
}

function createSeedData(): DatabaseSchema {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  const cafeTpl = CARD_TEMPLATES[0];
  const salonTpl = CARD_TEMPLATES[1];

  const cafe: Program = {
    ...cafeTpl.design,
    id: "prog_demo_cafe",
    slug: "roast-and-ritual",
    staffPinHash: null,
    hasStaffPin: false,
    createdAt: hoursAgo(240),
    updatedAt: hoursAgo(12),
  };

  const salon: Program = {
    ...salonTpl.design,
    id: "prog_demo_salon",
    slug: "velvet-scissors",
    staffPinHash: null,
    hasStaffPin: false,
    createdAt: hoursAgo(160),
    updatedAt: hoursAgo(24),
  };

  const cards: CustomerCard[] = [
    {
      id: "card_demo_1",
      token: "demo7maya4k2",
      shortCode: "ROA-7M4K",
      programId: cafe.id,
      customerName: "Maya Patel",
      customerPhone: "+91 98450 18841",
      customerEmail: "maya@example.com",
      stamps: 7,
      lifetimeStamps: 16,
      rewardsRedeemed: 1,
      createdAt: hoursAgo(180),
      updatedAt: hoursAgo(3),
    },
    {
      id: "card_demo_2",
      token: "demo9liam2p8",
      shortCode: "ROA-9L2P",
      programId: cafe.id,
      customerName: "Liam Brooks",
      customerPhone: "+91 98450 21134",
      customerEmail: "",
      stamps: 9,
      lifetimeStamps: 9,
      rewardsRedeemed: 0,
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(1),
    },
    {
      id: "card_demo_3",
      token: "demo3sara6n5",
      shortCode: "ROA-3S6N",
      programId: cafe.id,
      customerName: "Sara Chen",
      customerPhone: "",
      customerEmail: "sara.chen@example.com",
      stamps: 3,
      lifetimeStamps: 3,
      rewardsRedeemed: 0,
      createdAt: hoursAgo(32),
      updatedAt: hoursAgo(10),
    },
    {
      id: "card_demo_4",
      token: "demo5elena8w",
      shortCode: "VEL-5E8W",
      programId: salon.id,
      customerName: "Elena Garcia",
      customerPhone: "+91 98450 39902",
      customerEmail: "elena@example.com",
      stamps: 5,
      lifetimeStamps: 11,
      rewardsRedeemed: 1,
      createdAt: hoursAgo(140),
      updatedAt: hoursAgo(18),
    },
  ];

  const events: StampEvent[] = [
    {
      id: "evt_demo_1",
      programId: cafe.id,
      cardId: "card_demo_2",
      customerName: "Liam Brooks",
      shortCode: "ROA-9L2P",
      type: "stamp",
      delta: 1,
      note: "Iced oat latte",
      createdAt: hoursAgo(1),
    },
    {
      id: "evt_demo_2",
      programId: cafe.id,
      cardId: "card_demo_1",
      customerName: "Maya Patel",
      shortCode: "ROA-7M4K",
      type: "stamp",
      delta: 2,
      note: "Two morning flat whites",
      createdAt: hoursAgo(3),
    },
    {
      id: "evt_demo_3",
      programId: cafe.id,
      cardId: "card_demo_3",
      customerName: "Sara Chen",
      shortCode: "ROA-3S6N",
      type: "stamp",
      delta: 1,
      note: "Cold brew",
      createdAt: hoursAgo(10),
    },
    {
      id: "evt_demo_4",
      programId: salon.id,
      cardId: "card_demo_4",
      customerName: "Elena Garcia",
      shortCode: "VEL-5E8W",
      type: "stamp",
      delta: 1,
      note: "Gloss & blowout",
      createdAt: hoursAgo(18),
    },
    {
      id: "evt_demo_5",
      programId: cafe.id,
      cardId: "card_demo_1",
      customerName: "Maya Patel",
      shortCode: "ROA-7M4K",
      type: "redeem",
      delta: -9,
      note: "Redeemed Free Handcrafted Drink",
      createdAt: hoursAgo(72),
    },
  ];

  return {
    programs: [cafe, salon],
    cards,
    events,
    batches: [],
    users: [createDemoUser()],
  };
}

function getUpstashConfig() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (url && token) return { url: url.replace(/\/$/, ""), token };
  return null;
}

async function readUpstash(): Promise<{
  found: boolean;
  db: DatabaseSchema | null;
}> {
  const cfg = getUpstashConfig();
  if (!cfg) return { found: false, db: null };
  const res = await fetch(`${cfg.url}/get/${REDIS_KEY}`, {
    headers: { Authorization: `Bearer ${cfg.token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Upstash GET failed with HTTP ${res.status}`);
  }
  const data = (await res.json()) as { result?: unknown };
  if (data.result === null || data.result === undefined) {
    return { found: false, db: null };
  }
  let parsed: unknown = data.result;
  // Defensively unwrap double-encoded JSON strings written by older versions
  for (let i = 0; i < 3 && typeof parsed === "string"; i++) {
    parsed = JSON.parse(parsed);
  }
  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as DatabaseSchema).programs)
  ) {
    return { found: true, db: parsed as DatabaseSchema };
  }
  // Never report "not found" on a corrupted payload or readDb() would wipe live data
  throw new Error("Upstash returned malformed database payload");
}

async function writeUpstash(db: DatabaseSchema): Promise<void> {
  const cfg = getUpstashConfig();
  if (!cfg) return;
  // Official Upstash REST command array format — zero double-JSON encoding bugs
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", REDIS_KEY, JSON.stringify(db)]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Upstash SET failed with HTTP ${res.status}`);
  }
}

export async function readDb(): Promise<DatabaseSchema> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const { found, db: existing } = await readUpstash();
    if (found && existing) {
      globalThis.__stampkitMemoryDb = existing;
      return existing;
    }
    // Key genuinely returned null — seed once
    const seeded = createSeedData();
    await writeUpstash(seeded);
    globalThis.__stampkitMemoryDb = seeded;
    return seeded;
  }

  // Fast path: once loaded in this process, serve directly from memory to prevent
  // unlocked reads from clobbering an in-flight write during concurrent requests.
  if (globalThis.__stampkitMemoryDb) {
    return globalThis.__stampkitMemoryDb;
  }

  try {
    const stat = await fs.stat(DB_FILE);
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (Array.isArray(parsed.programs)) {
      globalThis.__stampkitMemoryDb = parsed;
      globalThis.__stampkitLastWriteMtime = stat.mtimeMs;
      return parsed;
    }
  } catch {
    // file doesn't exist yet or read-only FS
  }

  if (globalThis.__stampkitMemoryDb) {
    return globalThis.__stampkitMemoryDb;
  }

  const seeded = createSeedData();
  globalThis.__stampkitMemoryDb = seeded;
  await writeDb(seeded);
  return seeded;
}

export async function writeDb(db: DatabaseSchema): Promise<void> {
  const boundedDb: DatabaseSchema = {
    ...db,
    events: capEvents(db.events || []),
  };

  const upstash = getUpstashConfig();
  if (upstash) {
    // Throw on failure so APIs return 500 instead of silently dropping writes
    await writeUpstash(boundedDb);
    globalThis.__stampkitMemoryDb = boundedDb;
    return;
  }

  globalThis.__stampkitMemoryDb = boundedDb;

  const dir = path.dirname(DB_FILE);
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(tmpFile, JSON.stringify(boundedDb, null, 2), "utf8");

    // Atomic rename with short retry for transient Windows EPERM/EBUSY locks
    let renamed = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await fs.rename(tmpFile, DB_FILE);
        renamed = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 15 * (attempt + 1)));
      }
    }
    if (!renamed) {
      await fs.writeFile(DB_FILE, JSON.stringify(boundedDb, null, 2), "utf8");
      await fs.unlink(tmpFile).catch(() => {});
    }
    const stat = await fs.stat(DB_FILE).catch(() => null);
    if (stat) globalThis.__stampkitLastWriteMtime = stat.mtimeMs;
  } catch {
    await fs.unlink(tmpFile).catch(() => {});
    // On read-only serverless filesystems without Upstash, keep in-memory fallback
  }
}

export function findProgram(
  db: DatabaseSchema,
  idOrSlug: string
): Program | undefined {
  return db.programs.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
}

export function findCard(
  db: DatabaseSchema,
  tokenOrCode: string
): CustomerCard | undefined {
  const norm = tokenOrCode.trim().toLowerCase();
  return db.cards.find(
    (c) =>
      c.token.toLowerCase() === norm ||
      c.shortCode.toLowerCase() === norm ||
      c.id.toLowerCase() === norm
  );
}

export function findCardByToken(
  db: DatabaseSchema,
  token: string
): CustomerCard | undefined {
  const norm = token.trim().toLowerCase();
  if (!norm) return undefined;
  return db.cards.find((c) => c.token.toLowerCase() === norm);
}

/** Finds a customer's card in a program by normalized phone digits (requires 10+ digits for privacy). */
export function findCardByPhone(
  db: DatabaseSchema,
  programIdOrSlug: string,
  phone: string
): CustomerCard | undefined {
  const program = findProgram(db, programIdOrSlug);
  if (!program) return undefined;
  const queryDigits = phone.replace(/\D/g, "");
  if (queryDigits.length < 10) return undefined;
  const queryTail = queryDigits.slice(-10);

  const matches = db.cards.filter((c) => {
    if (c.programId !== program.id) return false;
    const cardDigits = (c.customerPhone || "").replace(/\D/g, "");
    if (cardDigits.length < 10) return false;
    return (
      cardDigits === queryDigits || cardDigits.slice(-10) === queryTail
    );
  });

  if (matches.length === 0) return undefined;
  return matches.sort(
    (a, b) =>
      b.lifetimeStamps - a.lifetimeStamps ||
      b.updatedAt.localeCompare(a.updatedAt)
  )[0];
}

export async function ensureDemoMerchant(): Promise<MerchantUser> {
  return withDbLock(async () => {
    const db = await readDb();
    const users = db.users || [];
    const existing = users.find(
      (u) => u.email.toLowerCase() === DEMO_MERCHANT_EMAIL
    );
    if (existing) return existing;
    const demo = createDemoUser();
    db.users = [demo, ...users];
    await writeDb(db);
    return demo;
  });
}

export async function findUserByEmail(
  email: string
): Promise<MerchantUser | null> {
  const db = await readDb();
  const norm = email.trim().toLowerCase();
  return (db.users || []).find((u) => u.email.toLowerCase() === norm) || null;
}

export async function findUserById(
  userId: string
): Promise<MerchantUser | null> {
  const db = await readDb();
  return (db.users || []).find((u) => u.id === userId) || null;
}

const OTP_TTL_MS = 10 * 60_000;
const OTP_MAX_ATTEMPTS = 5;

function hashOtpCode(code: string, salt: string): string {
  return crypto
    .createHmac("sha256", salt)
    .update(code)
    .digest("hex");
}

function verifyOtpCode(code: string, salt: string, expectedHex: string): boolean {
  const computed = Buffer.from(hashOtpCode(code, salt), "hex");
  const expected = Buffer.from(expectedHex, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

/** Creates a 6-digit hashed OTP expiring in 10 minutes (replaces previous for same user+purpose). */
export async function createOtpChallenge(input: {
  userId: string;
  purpose: OtpPurpose;
  targetEmail: string;
}): Promise<{ code: string; expiresAt: string }> {
  return withDbLock(async () => {
    const db = await readDb();
    const nowMs = Date.now();
    const normEmail = input.targetEmail.trim().toLowerCase();
    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString("hex");
    const expiresAt = new Date(nowMs + OTP_TTL_MS).toISOString();

    const record: OtpRecord = {
      id: generateId("otp"),
      userId: input.userId,
      purpose: input.purpose,
      targetEmail: normEmail,
      salt,
      codeHash: hashOtpCode(code, salt),
      expiresAt,
      attempts: 0,
      createdAt: new Date(nowMs).toISOString(),
    };

    const existing = (db.otps || []).filter((o) => {
      if (Date.parse(o.expiresAt) <= nowMs) return false;
      if (o.userId === input.userId && o.purpose === input.purpose) return false;
      return true;
    });

    db.otps = [record, ...existing].slice(0, 500);
    await writeDb(db);
    return { code, expiresAt };
  });
}

/** Validates and consumes a 6-digit OTP; auto-deletes after 5 failed attempts or success. */
export async function consumeOtpChallenge(input: {
  userId: string;
  purpose: OtpPurpose;
  targetEmail: string;
  code: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  return withDbLock(async () => {
    const db = await readDb();
    const nowMs = Date.now();
    const normEmail = input.targetEmail.trim().toLowerCase();
    const otps = (db.otps || []).filter((o) => Date.parse(o.expiresAt) > nowMs);

    const idx = otps.findIndex(
      (o) =>
        o.userId === input.userId &&
        o.purpose === input.purpose &&
        o.targetEmail === normEmail
    );

    if (idx === -1) {
      db.otps = otps;
      await writeDb(db);
      return { ok: false, error: "Code expired or not found. Request a new code." };
    }

    const record = otps[idx];
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      otps.splice(idx, 1);
      db.otps = otps;
      await writeDb(db);
      return { ok: false, error: "Too many wrong attempts. Request a new code." };
    }

    if (!verifyOtpCode(input.code.trim(), record.salt, record.codeHash)) {
      const nextAttempts = record.attempts + 1;
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        otps.splice(idx, 1);
        db.otps = otps;
        await writeDb(db);
        return { ok: false, error: "Too many wrong attempts. Request a new code." };
      }
      otps[idx] = { ...record, attempts: nextAttempts };
      db.otps = otps;
      await writeDb(db);
      return {
        ok: false,
        error: `Incorrect code (${OTP_MAX_ATTEMPTS - nextAttempts} tries left).`,
      };
    }

    // Success — single-use consume
    otps.splice(idx, 1);
    db.otps = otps;
    await writeDb(db);
    return { ok: true };
  });
}

export async function updateMerchantPassword(
  userId: string,
  newPassword: string
): Promise<MerchantUser | null> {
  return withDbLock(async () => {
    const db = await readDb();
    const users = db.users || [];
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    const updated: MerchantUser = {
      ...users[idx],
      passwordHash: hashPassword(newPassword),
    };
    users[idx] = updated;
    db.users = users;
    await writeDb(db);
    return updated;
  });
}

export async function updateMerchantEmail(
  userId: string,
  newEmail: string
): Promise<{ user: MerchantUser; oldEmail: string } | { error: string; status: number } | null> {
  return withDbLock(async () => {
    const db = await readDb();
    const users = db.users || [];
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;

    const normEmail = newEmail.trim().toLowerCase();
    const oldEmail = users[idx].email;
    if (
      users.some(
        (u) => u.id !== userId && u.email.toLowerCase() === normEmail
      )
    ) {
      return {
        error: "That email is already registered to another account.",
        status: 409,
      };
    }

    const updated: MerchantUser = {
      ...users[idx],
      email: normEmail,
    };
    users[idx] = updated;
    db.users = users;
    await writeDb(db);
    return { user: updated, oldEmail };
  });
}

export async function createMerchantUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<MerchantUser | { error: string; status: number }> {
  return withDbLock(async () => {
    const db = await readDb();
    const normEmail = input.email.trim().toLowerCase();
    const users = db.users || [];
    if (users.some((u) => u.email.toLowerCase() === normEmail)) {
      return {
        error: "An account with this email already exists.",
        status: 409,
      };
    }
    const user: MerchantUser = {
      id: generateId("user"),
      email: normEmail,
      name: input.name.trim(),
      passwordHash: hashPassword(input.password),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    db.users = [user, ...users];
    await writeDb(db);
    return user;
  });
}

export async function authenticateMerchant(
  email: string,
  password: string
): Promise<MerchantUser | null> {
  const user = await findUserByEmail(email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export async function createProgram(
  design: ProgramDesign & { staffPin?: string; ownerId?: string | null }
): Promise<Program> {
  return withDbLock(async () => {
    const db = await readDb();
    const baseSlug = slugify(design.businessName);
    let slug = baseSlug;
    let counter = 2;
    while (db.programs.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const now = new Date().toISOString();
    const pin = design.staffPin?.trim();
    const { staffPin: _pin, ownerId, ...cleanDesign } = design;
    void _pin;

    const program: Program = {
      ...cleanDesign,
      id: generateId("prog"),
      slug,
      ownerId: ownerId ?? null,
      staffPinHash: pin ? hashPin(pin) : null,
      hasStaffPin: Boolean(pin),
      createdAt: now,
      updatedAt: now,
    };

    db.programs.unshift(program);
    await writeDb(db);
    return program;
  });
}

export async function updateProgram(
  idOrSlug: string,
  design: Partial<ProgramDesign> & { staffPin?: string; clearStaffPin?: boolean }
): Promise<Program | null> {
  return withDbLock(async () => {
    const db = await readDb();
    const idx = db.programs.findIndex(
      (p) => p.id === idOrSlug || p.slug === idOrSlug
    );
    if (idx === -1) return null;

    const current = db.programs[idx];
    const { staffPin, clearStaffPin, ...rest } = design;

    let staffPinHash = current.staffPinHash ?? null;
    if (clearStaffPin) {
      staffPinHash = null;
    } else if (staffPin && /^\d{4}$/.test(staffPin)) {
      staffPinHash = hashPin(staffPin);
    }

    const updated: Program = {
      ...current,
      ...rest,
      staffPinHash,
      hasStaffPin: Boolean(staffPinHash),
      updatedAt: new Date().toISOString(),
    };

    db.programs[idx] = updated;
    await writeDb(db);
    return updated;
  });
}

export async function deleteProgram(idOrSlug: string): Promise<boolean> {
  return withDbLock(async () => {
    const db = await readDb();
    const target = findProgram(db, idOrSlug);
    if (!target) return false;
    db.programs = db.programs.filter((p) => p.id !== target.id);
    db.cards = db.cards.filter((c) => c.programId !== target.id);
    db.events = db.events.filter((e) => e.programId !== target.id);
    db.batches = (db.batches || []).filter((b) => b.programId !== target.id);
    await writeDb(db);
    return true;
  });
}

export async function listProgramBatches(
  programIdOrSlug: string
): Promise<{ program: Program; batches: PrintBatchSummary[] } | null> {
  const db = await readDb();
  const program = findProgram(db, programIdOrSlug);
  if (!program) return null;

  const batches = (db.batches || [])
    .filter((b) => b.programId === program.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((b) => {
      const bCards = db.cards.filter((c) => c.batchId === b.id);
      const claimedCount = bCards.filter((c) => c.isClaimed !== false).length;
      const stampedCount = bCards.filter((c) => c.lifetimeStamps > 0).length;
      return {
        ...b,
        count: bCards.length || b.count,
        claimedCount,
        unclaimedCount: Math.max(0, bCards.length - claimedCount),
        stampedCount,
      };
    });

  return { program, batches };
}

export async function getProgramBatch(
  programIdOrSlug: string,
  batchId: string
): Promise<
  { program: Program; batch: PrintBatchSummary; cards: CustomerCard[] } | null
> {
  const db = await readDb();
  const program = findProgram(db, programIdOrSlug);
  if (!program) return null;

  const batch = (db.batches || []).find(
    (b) => b.id === batchId && b.programId === program.id
  );
  if (!batch) return null;

  const cards = db.cards
    .filter((c) => c.batchId === batch.id)
    .sort((a, b) => a.shortCode.localeCompare(b.shortCode));
  const claimedCount = cards.filter((c) => c.isClaimed !== false).length;
  const stampedCount = cards.filter((c) => c.lifetimeStamps > 0).length;

  return {
    program,
    batch: {
      ...batch,
      count: cards.length,
      claimedCount,
      unclaimedCount: Math.max(0, cards.length - claimedCount),
      stampedCount,
    },
    cards,
  };
}

export async function createPrintBatch(
  programIdOrSlug: string,
  input: { label?: string; count: number; paperSize: "a4" | "letter" }
): Promise<
  { program: Program; batch: PrintBatchSummary; cards: CustomerCard[] } | null
> {
  return withDbLock(async () => {
    const db = await readDb();
    const program = findProgram(db, programIdOrSlug);
    if (!program) return null;

    const existingBatches = db.batches || [];
    const nextNum =
      existingBatches.filter((b) => b.programId === program.id).length + 1;
    const now = new Date().toISOString();

    const batch: PrintBatch = {
      id: generateId("batch"),
      programId: program.id,
      label: input.label?.trim() || `Print batch #${nextNum}`,
      count: input.count,
      paperSize: input.paperSize,
      createdAt: now,
    };

    const usedCodes = new Set(db.cards.map((c) => c.shortCode));
    const usedTokens = new Set(db.cards.map((c) => c.token));
    const newCards: CustomerCard[] = [];

    for (let i = 0; i < input.count; i++) {
      let shortCode = generateShortCode(program.businessName);
      while (usedCodes.has(shortCode)) {
        shortCode = generateShortCode(program.businessName);
      }
      usedCodes.add(shortCode);

      let token = generateToken();
      while (usedTokens.has(token)) {
        token = generateToken();
      }
      usedTokens.add(token);

      newCards.push({
        id: generateId("card"),
        token,
        shortCode,
        programId: program.id,
        customerName: "Unclaimed card",
        customerPhone: "",
        customerEmail: "",
        stamps: 0,
        lifetimeStamps: 0,
        rewardsRedeemed: 0,
        source: "print",
        isClaimed: false,
        batchId: batch.id,
        claimedAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }

    db.batches = [batch, ...existingBatches];
    db.cards = [...newCards, ...db.cards];
    await writeDb(db);

    return {
      program,
      batch: {
        ...batch,
        claimedCount: 0,
        unclaimedCount: newCards.length,
        stampedCount: 0,
      },
      cards: newCards,
    };
  });
}

export async function deleteUnclaimedBatchCards(
  programIdOrSlug: string,
  batchId: string
): Promise<{ deletedCount: number; keptClaimedCount: number } | null> {
  return withDbLock(async () => {
    const db = await readDb();
    const program = findProgram(db, programIdOrSlug);
    if (!program) return null;

    const batch = (db.batches || []).find(
      (b) => b.id === batchId && b.programId === program.id
    );
    if (!batch) return null;

    const toDeleteIds = new Set(
      db.cards
        .filter(
          (c) =>
            c.batchId === batchId &&
            c.isClaimed === false &&
            c.lifetimeStamps === 0
        )
        .map((c) => c.id)
    );
    const keptCount = db.cards.filter(
      (c) => c.batchId === batchId && !toDeleteIds.has(c.id)
    ).length;

    db.cards = db.cards.filter((c) => !toDeleteIds.has(c.id));
    db.events = db.events.filter((e) => !toDeleteIds.has(e.cardId));

    if (keptCount === 0) {
      db.batches = (db.batches || []).filter((b) => b.id !== batchId);
    } else {
      db.batches = (db.batches || []).map((b) =>
        b.id === batchId ? { ...b, count: keptCount } : b
      );
    }

    await writeDb(db);
    return { deletedCount: toDeleteIds.size, keptClaimedCount: keptCount };
  });
}

export async function claimCustomerCard(
  tokenOrCode: string,
  input: {
    customerName: string;
    customerPhone?: string;
    customerEmail?: string;
  }
): Promise<
  | { card: CustomerCard; program: Program; event: StampEvent }
  | { error: string; status: number }
  | null
> {
  return withDbLock(async () => {
    const db = await readDb();
    const norm = tokenOrCode.trim().toLowerCase();
    // Claim strictly by secret card token so short codes cannot hijack cards
    const idx = db.cards.findIndex((c) => c.token.toLowerCase() === norm);
    if (idx === -1) return null;

    const current = db.cards[idx];
    if (current.isClaimed === true) {
      return {
        error: "This card has already been claimed.",
        status: 409,
      };
    }
    const program = findProgram(db, current.programId);
    if (!program) return null;

    const now = new Date().toISOString();
    const updated: CustomerCard = {
      ...current,
      customerName: input.customerName.trim(),
      customerPhone: (input.customerPhone || current.customerPhone || "").trim(),
      customerEmail: (input.customerEmail || current.customerEmail || "").trim(),
      isClaimed: true,
      claimedAt: current.claimedAt || now,
      updatedAt: now,
    };

    const event: StampEvent = {
      id: generateId("evt"),
      programId: program.id,
      cardId: updated.id,
      customerName: updated.customerName,
      shortCode: updated.shortCode,
      type: "claim",
      delta: 0,
      note:
        current.stamps > 0
          ? `Claimed printed card (${current.stamps} stamp${current.stamps === 1 ? "" : "s"} preserved)`
          : "Claimed printed card",
      createdAt: now,
    };

    db.cards[idx] = updated;
    db.events.unshift(event);
    await writeDb(db);
    return { card: updated, program, event };
  });
}

export async function createCustomerCard(input: {
  programId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
}): Promise<{ card: CustomerCard; program: Program } | null> {
  return withDbLock(async () => {
    const db = await readDb();
    const program = findProgram(db, input.programId);
    if (!program) return null;

    let shortCode = generateShortCode(program.businessName);
    while (db.cards.some((c) => c.shortCode === shortCode)) {
      shortCode = generateShortCode(program.businessName);
    }

    let token = generateToken();
    while (db.cards.some((c) => c.token === token)) {
      token = generateToken();
    }

    const now = new Date().toISOString();
    const card: CustomerCard = {
      id: generateId("card"),
      token,
      shortCode,
      programId: program.id,
      customerName: input.customerName.trim(),
      customerPhone: (input.customerPhone || "").trim(),
      customerEmail: (input.customerEmail || "").trim(),
      stamps: 0,
      lifetimeStamps: 0,
      rewardsRedeemed: 0,
      source: "digital",
      isClaimed: true,
      batchId: null,
      claimedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const event: StampEvent = {
      id: generateId("evt"),
      programId: program.id,
      cardId: card.id,
      customerName: card.customerName,
      shortCode: card.shortCode,
      type: "join",
      delta: 0,
      note: "Joined loyalty program",
      createdAt: now,
    };

    db.cards.unshift(card);
    db.events.unshift(event);
    await writeDb(db);
    return { card, program };
  });
}

export async function addStampsToCard(
  tokenOrCode: string,
  amount: number,
  note?: string
): Promise<
  { card: CustomerCard; program: Program; event: StampEvent } | null
> {
  return withDbLock(async () => {
    const db = await readDb();
    const idx = db.cards.findIndex((c) => {
      const norm = tokenOrCode.trim().toLowerCase();
      return (
        c.token.toLowerCase() === norm ||
        c.shortCode.toLowerCase() === norm ||
        c.id.toLowerCase() === norm
      );
    });
    if (idx === -1) return null;

    const card = db.cards[idx];
    const program = findProgram(db, card.programId);
    if (!program) return null;

    const goal =
      program.programType === "points"
        ? program.targetPoints || 100
        : program.stampsRequired;
    const now = new Date().toISOString();
    const nextStamps = Math.min(goal, card.stamps + amount);
    const applied = Math.max(0, nextStamps - card.stamps);
    const updated: CustomerCard = {
      ...card,
      stamps: nextStamps,
      lifetimeStamps: card.lifetimeStamps + amount,
      updatedAt: now,
    };

    const unitLabel =
      program.programType === "points"
        ? "pt"
        : program.programType === "punch"
          ? "session"
          : "stamp";
    const defaultNote =
      program.programType === "punch"
        ? applied < amount
          ? `Pass complete (${amount} logged)`
          : `Used ${amount} ${unitLabel}${amount > 1 ? "s" : ""}`
        : applied < amount
          ? `Goal reached! (+${amount} ${unitLabel}${amount > 1 ? "s" : ""})`
          : `Added ${amount} ${unitLabel}${amount > 1 ? "s" : ""}`;

    const event: StampEvent = {
      id: generateId("evt"),
      programId: program.id,
      cardId: card.id,
      customerName: card.customerName,
      shortCode: card.shortCode,
      type: "stamp",
      delta: amount,
      note: note?.trim() || defaultNote,
      createdAt: now,
    };

    db.cards[idx] = updated;
    db.events.unshift(event);
    await writeDb(db);
    return { card: updated, program, event };
  });
}

export async function redeemCardReward(
  tokenOrCode: string,
  note?: string
): Promise<
  | { card: CustomerCard; program: Program; event: StampEvent }
  | { error: string; status: number }
  | null
> {
  return withDbLock(async () => {
    const db = await readDb();
    const idx = db.cards.findIndex((c) => {
      const norm = tokenOrCode.trim().toLowerCase();
      return (
        c.token.toLowerCase() === norm ||
        c.shortCode.toLowerCase() === norm ||
        c.id.toLowerCase() === norm
      );
    });
    if (idx === -1) return null;

    const card = db.cards[idx];
    const program = findProgram(db, card.programId);
    if (!program) return null;

    const goal =
      program.programType === "points"
        ? program.targetPoints || 100
        : program.stampsRequired;
    if (card.stamps < goal) {
      const unit =
        program.programType === "points"
          ? "point(s)"
          : program.programType === "punch"
            ? "session(s)"
            : "stamp(s)";
      return {
        error: `Needs ${goal - card.stamps} more ${unit} to ${program.programType === "punch" ? "renew" : "redeem"}.`,
        status: 400,
      };
    }

    const now = new Date().toISOString();
    const updated: CustomerCard = {
      ...card,
      stamps: 0,
      rewardsRedeemed: card.rewardsRedeemed + 1,
      updatedAt: now,
    };

    const event: StampEvent = {
      id: generateId("evt"),
      programId: program.id,
      cardId: card.id,
      customerName: card.customerName,
      shortCode: card.shortCode,
      type: "redeem",
      delta: -goal,
      note:
        note?.trim() ||
        (program.programType === "punch"
          ? `Renewed: ${program.rewardTitle}`
          : `Redeemed: ${program.rewardTitle}`),
      createdAt: now,
    };

    db.cards[idx] = updated;
    db.events.unshift(event);
    await writeDb(db);
    return { card: updated, program, event };
  });
}
