interface Bucket {
  timestamps: number[];
}

declare global {
  var __stampkitRateBuckets: Map<string, Bucket> | undefined;
}

const buckets: Map<string, Bucket> =
  globalThis.__stampkitRateBuckets ?? new Map<string, Bucket>();
globalThis.__stampkitRateBuckets = buckets;

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;

  // Periodic sweep to keep memory bounded
  if (buckets.size > 1000) {
    for (const [k, b] of buckets.entries()) {
      const alive = b.timestamps.filter((t) => t > cutoff);
      if (alive.length === 0) buckets.delete(k);
      else b.timestamps = alive;
    }
  }

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

function getRedisCfg(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (url && token) return { url: url.replace(/\/$/, ""), token };
  return null;
}

/**
 * Distributed Upstash Redis rate limiter shared across all serverless instances.
 * Falls back to the in-memory bucket locally or on transient Redis errors.
 */
export async function checkRateLimitAsync(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const cfg = getRedisCfg();
  if (!cfg) return checkRateLimit(key, limit, windowMs);

  const redisKey = `stampkit:rl:${key}`;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["PTTL", redisKey],
      ]),
      cache: "no-store",
    });
    if (!res.ok) return checkRateLimit(key, limit, windowMs);

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 0);
    const pttl = Number(data?.[1]?.result ?? -1);

    if (count === 1 || pttl < 0) {
      await fetch(cfg.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["PEXPIRE", redisKey, String(windowMs)]),
        cache: "no-store",
      }).catch(() => {});
    }

    if (count > limit) {
      const retryMs = pttl > 0 ? pttl : windowMs;
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)),
      };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  } catch {
    return checkRateLimit(key, limit, windowMs);
  }
}
