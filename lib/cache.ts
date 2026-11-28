import { redis } from "@/lib/redis";

// Bump the version when a cached value's shape changes, so old entries are ignored.
const PREFIX = "cipher:v1:";
const TIMEOUT_MS = 500;
const BACKOFF_MS = 10_000;

export const cacheKeys = {
  post: (id: string) => `post:${id}`,
  user: (id: string) => `user:${id}`,
  trendingPublic: "trending:public",
  trendingPrivate: (userId: string) => `trending:private:${userId}`,
  // Bumped whenever a change should reach every viewer's cached feed pages.
  feedVersion: "feed:version",
  // All comments of a post, shared by every viewer that can see the post.
  comments: (postId: string) => `comments:${postId}`,
  // Which community a post is in, to check visibility without Postgres for public posts.
  postAccess: (postId: string) => `post-access:${postId}`,
  // Bumped when a profile changes, so cached comment authors are rebuilt.
  profilesVersion: "profiles:version",
  // One hash per viewer: field = query, value = rendered page.
  feedPages: (userId: string) => `feed:pages:${userId}`,
};

let skipUntil = 0;

/** False when Redis is not configured, not connected yet or recently failed; callers then use the plain database path. */
export function cacheAvailable() {
  if (!redis) return false;
  // Start connecting on first use, but never make a request wait for the handshake.
  if (redis.status === "wait") redis.connect().catch(() => {});
  return redis.status === "ready" && Date.now() >= skipUntil;
}

async function run<T>(operation: (client: NonNullable<typeof redis>) => Promise<T>): Promise<T | undefined> {
  if (!cacheAvailable()) return undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation(redis!),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Redis timed out")), TIMEOUT_MS); }),
    ]);
  } catch (error) {
    // Fail open: a slow or broken cache must never fail or stall a request.
    skipUntil = Date.now() + BACKOFF_MS;
    console.warn("Redis cache skipped:", error instanceof Error ? error.message : error);
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** Reads JSON values; a miss, a corrupt entry and an unreachable Redis all come back as undefined. */
export async function getCached<T>(keys: string[]): Promise<(T | undefined)[]> {
  if (keys.length === 0) return [];
  const values = await run(client => client.mget(keys.map(key => PREFIX + key)));
  return keys.map((_, index) => {
    const value = values?.[index];
    if (value == null) return undefined;
    try { return JSON.parse(value) as T; } catch { return undefined; }
  });
}

export async function setCached(entries: [key: string, value: unknown][], ttlSeconds: number) {
  if (entries.length === 0) return;
  await run(client => {
    const pipeline = client.pipeline();
    for (const [key, value] of entries) pipeline.set(PREFIX + key, JSON.stringify(value), "EX", ttlSeconds);
    return pipeline.exec();
  });
}

export async function invalidateCached(...keys: string[]) {
  if (keys.length === 0) return;
  await run(client => client.del(...keys.map(key => PREFIX + key)));
}

/** Reads a version counter and one hash field in a single round trip. */
export async function getVersionedField<T>(versionKey: string, hashKey: string, field: string) {
  const results = await run(client => client.pipeline().get(PREFIX + versionKey).hget(PREFIX + hashKey, field).exec());
  if (!results || results.some(([error]) => error)) return undefined;
  const [[, version], [, raw]] = results as [[null, string | null], [null, string | null]];
  let value: T | undefined;
  try { value = raw == null ? undefined : JSON.parse(raw) as T; } catch { value = undefined; }
  return { version: version ?? "0", value };
}

export async function setField(hashKey: string, field: string, value: unknown, ttlSeconds: number) {
  await run(client => client.pipeline().hset(PREFIX + hashKey, field, JSON.stringify(value)).expire(PREFIX + hashKey, ttlSeconds).exec());
}

export async function bumpVersion(key: string) {
  await run(client => client.incr(PREFIX + key));
}

/** Test hook: clears the failure backoff. */
export function resetCacheBackoff() {
  skipUntil = 0;
}
