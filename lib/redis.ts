import Redis from "ioredis";
import { env } from "@/lib/env";

declare global {
  var redis: Redis | null | undefined;
}

function createClient() {
  if (!env.REDIS_URL) return null;
  const client = new Redis(env.REDIS_URL, {
    // Connect on first use, so `next build` never opens a connection.
    lazyConnect: true,
    connectTimeout: 2_000,
    maxRetriesPerRequest: 1,
  });
  let lastLogged = 0;
  client.on("error", (error) => {
    // Redis is only a cache; requests fall back to Postgres, so keep the log quiet.
    if (Date.now() - lastLogged < 60_000) return;
    lastLogged = Date.now();
    console.warn("Redis unavailable; serving from the database:", error.message);
  });
  return client;
}

export const redis = globalThis.redis !== undefined ? globalThis.redis : createClient();

if (process.env.NODE_ENV !== "production") globalThis.redis = redis;
