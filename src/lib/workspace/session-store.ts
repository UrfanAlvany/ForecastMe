import { Redis } from "@upstash/redis";

import type { ColumnMapping, ParsedRow } from "@/lib/forecast/types";

type SessionEntry = {
  rows: ParsedRow[];
  headers: string[];
  mapping: ColumnMapping;
  createdAt: number;
};

const TTL_MS = 30 * 60 * 1000;
const TTL_SECONDS = 30 * 60;
const KEY_PREFIX = "forecast:sessions";

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  if (!redisUrl || !redisToken) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis({ url: redisUrl, token: redisToken });
  }

  return redisClient;
}

const allowMemoryFallback = process.env.NODE_ENV !== "production";
const globalStore = globalThis as typeof globalThis & {
  __forecastSessions?: Map<string, SessionEntry>;
};
if (!globalStore.__forecastSessions) {
  globalStore.__forecastSessions = new Map<string, SessionEntry>();
}
const memoryStore = globalStore.__forecastSessions;

function buildKey(sessionId: string): string {
  return `${KEY_PREFIX}:${sessionId}`;
}

function ensureStoreAvailable() {
  if (getRedisClient() || allowMemoryFallback) {
    return;
  }

  throw new Error(
    "Session storage is not configured for production. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
  );
}

function purgeExpiredMemorySessions() {
  const now = Date.now();
  for (const [id, entry] of memoryStore) {
    if (now - entry.createdAt > TTL_MS) {
      memoryStore.delete(id);
    }
  }
}

export async function saveSession(
  sessionId: string,
  headers: string[],
  rows: ParsedRow[],
  mapping: ColumnMapping,
): Promise<void> {
  ensureStoreAvailable();

  const entry: SessionEntry = {
    rows,
    headers,
    mapping,
    createdAt: Date.now(),
  };

  const redis = getRedisClient();
  if (redis) {
    await redis.set(buildKey(sessionId), entry, { ex: TTL_SECONDS });
    return;
  }

  purgeExpiredMemorySessions();
  memoryStore.set(sessionId, entry);
}

export async function getSession(sessionId: string): Promise<SessionEntry | null> {
  ensureStoreAvailable();

  const redis = getRedisClient();
  if (redis) {
    const entry = await redis.get<SessionEntry>(buildKey(sessionId));
    return entry ?? null;
  }

  purgeExpiredMemorySessions();
  const entry = memoryStore.get(sessionId);
  return entry ?? null;
}

export async function updateSessionMapping(
  sessionId: string,
  mapping: ColumnMapping,
): Promise<boolean> {
  const session = await getSession(sessionId);
  if (!session) {
    return false;
  }

  const nextSession: SessionEntry = {
    ...session,
    mapping,
    createdAt: Date.now(),
  };

  const redis = getRedisClient();
  if (redis) {
    await redis.set(buildKey(sessionId), nextSession, { ex: TTL_SECONDS });
    return true;
  }

  purgeExpiredMemorySessions();
  memoryStore.set(sessionId, nextSession);
  return true;
}

export async function deleteSession(sessionId: string): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    await redis.del(buildKey(sessionId));
    return;
  }

  memoryStore.delete(sessionId);
}
