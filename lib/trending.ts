import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { cacheAvailable, cacheKeys, getCached, setCached } from "@/lib/cache";
import { postWhere } from "@/lib/posts";

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const TTL_SECONDS = 120;
const LIMIT = 5;

export interface TrendingTag { id: string; name: string; useCount: number }

/** Hashtags used most in the last 30 days, counting only posts this user can see. */
export async function trendingTags(userId: string): Promise<TrendingTag[]> {
  const since = new Date(Date.now() - WINDOW_MS);
  if (!cacheAvailable()) return countTags({ ...postWhere(userId), createdAt: { gte: since } }, LIMIT);

  // Visible posts split into two disjoint sets: posts everyone sees (shared by all users)
  // and posts in private communities this user belongs to (per user). Summing them is exact.
  const publicKey = cacheKeys.trendingPublic;
  const privateKey = cacheKeys.trendingPrivate(userId);
  const [cachedPublic, cachedPrivate] = await getCached<TrendingTag[]>([publicKey, privateKey]);
  const [publicTags, privateTags] = await Promise.all([
    cachedPublic ?? countTags({ createdAt: { gte: since }, OR: [{ communityId: null }, { community: { isPublic: true } }] }),
    cachedPrivate ?? countTags({ createdAt: { gte: since }, community: { isPublic: false, members: { some: { userId } } } }),
  ]);
  await setCached([
    ...(cachedPublic ? [] : [[publicKey, publicTags] as [string, unknown]]),
    ...(cachedPrivate ? [] : [[privateKey, privateTags] as [string, unknown]]),
  ], TTL_SECONDS);

  const totals = new Map<string, TrendingTag>();
  for (const tag of [...publicTags, ...privateTags]) {
    const seen = totals.get(tag.id);
    totals.set(tag.id, seen ? { ...seen, useCount: seen.useCount + tag.useCount } : tag);
  }
  return [...totals.values()]
    .sort((a, b) => b.useCount - a.useCount || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, LIMIT);
}

// Ranked like the database: most uses first, then hashtag id.
async function countTags(post: Prisma.PostWhereInput, take?: number): Promise<TrendingTag[]> {
  const groups = await prisma.postHashtag.groupBy({
    by: ["hashtagId"],
    where: { post },
    _count: { postId: true },
    orderBy: [{ _count: { postId: "desc" } }, { hashtagId: "asc" }],
    ...(take ? { take } : {}),
  });
  if (groups.length === 0) return [];
  const hashtags = await prisma.hashtag.findMany({
    where: { id: { in: groups.map(group => group.hashtagId) } },
    select: { id: true, name: true },
  });
  const byId = new Map(hashtags.map(tag => [tag.id, tag]));
  return groups.flatMap(group => {
    const hashtag = byId.get(group.hashtagId);
    return hashtag ? [{ ...hashtag, useCount: group._count.postId }] : [];
  });
}
