import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { cacheAvailable, cacheKeys, getCached, getVersionedField, setCached, setField } from "@/lib/cache";
import { postAuthorSelect, postCommunitySelect, postHashtagsSelect, postInclude, postWhere, toPostDTO, type PostDTO, type PostsResponse } from "@/lib/posts";

// Post content never changes after creation; author profiles are invalidated on edit.
const POST_TTL_SECONDS = 60 * 60;
const AUTHOR_TTL_SECONDS = 10 * 60;

type Author = PostDTO["author"];
// The parts of a post shared by every viewer. Counts and likes stay live in Postgres.
type PostBody = Pick<PostDTO, "id" | "content" | "mediaURL" | "mediaType" | "createdAt" | "community" | "hashtags"> & { authorId: string };

const bodySelect = {
  id: true, content: true, mediaURL: true, mediaType: true, createdAt: true, authorId: true,
  community: { select: postCommunitySelect },
  hashtags: postHashtagsSelect,
} satisfies Prisma.PostSelect;

// Whole pages per viewer. The viewer's own likes, comments, saves, votes and joins clear them
// at once; new posts, questions and polls reach everyone via the feed version. Only other
// people's counts can lag, by at most this long.
const PAGE_TTL_SECONDS = 30;

interface FeedQuery { where: Prisma.PostWhereInput; cursor?: string; limit: number; userId: string }
interface CachedPage<T> { version: string; cachedAt: number; page: T }

/** Serves `load()` from this viewer's page cache. `field` must identify the query (filters, cursor, limit). */
export async function withPageCache<T>(userId: string, field: string, load: () => Promise<T>): Promise<T> {
  if (!cacheAvailable()) return load();
  const pagesKey = cacheKeys.feedPages(userId);
  const cached = await getVersionedField<CachedPage<T>>(cacheKeys.feedVersion, pagesKey, field);
  const hit = cached?.value;
  if (hit && hit.version === cached.version && Date.now() - hit.cachedAt < PAGE_TTL_SECONDS * 1000) return hit.page;

  // The version is read before Postgres, so anything created meanwhile marks this entry stale.
  const page = await load();
  if (cached) await setField(pagesKey, field, { version: cached.version, cachedAt: Date.now(), page } satisfies CachedPage<T>, PAGE_TTL_SECONDS);
  return page;
}

export function findFeedPage(query: FeedQuery & { cacheField: string }): Promise<PostsResponse> {
  return withPageCache(query.userId, query.cacheField, () => loadFeedPage(query));
}

async function loadFeedPage({ where, cursor, limit, userId }: FeedQuery): Promise<PostsResponse> {
  const rows = await findPosts(userId, {
    where,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit + 1,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const hasMore = rows.length > limit;
  const posts = rows.slice(0, limit);
  return { posts, pagination: { hasMore, nextCursor: hasMore ? posts.at(-1)?.id ?? null : null } };
}

type PostQuery = Omit<Prisma.PostFindManyArgs, "select" | "include">;

/**
 * Posts for a viewer in query order. With Redis, only ids, counts and this viewer's like and
 * save come from Postgres; text, community, hashtags and authors are read from the cache.
 */
export async function findPosts(userId: string, query: PostQuery): Promise<PostDTO[]> {
  if (!cacheAvailable()) return (await prisma.post.findMany({ ...query, include: postInclude(userId) })).map(toPostDTO);
  return hydrate(await prisma.post.findMany({ ...query, select: rowSelect(userId) }));
}

// The per-viewer part of a post: always read live from Postgres.
const rowSelect = (userId: string) => ({
  id: true, authorId: true, hiddenFromProfile: true,
  _count: { select: { likes: true, comments: true } },
  likes: { where: { userId }, select: { userId: true } },
  saves: { where: { userId }, select: { userId: true } },
}) satisfies Prisma.PostSelect;

/** One post for a viewer, or null if it does not exist or they cannot see it. */
export async function findPostForViewer(id: string, userId: string): Promise<PostDTO | null> {
  return (await findPosts(userId, { where: { id, ...postWhere(userId) }, take: 1 }))[0] ?? null;
}

interface FeedRow { id: string; authorId: string; hiddenFromProfile?: boolean; _count: { likes: number; comments: number }; likes: { userId: string }[]; saves?: { userId: string }[] }

async function hydrate(rows: FeedRow[]): Promise<PostDTO[]> {
  const authorIds = [...new Set(rows.map(row => row.authorId))];
  const cached = await getCached<PostBody | Author>([...rows.map(row => cacheKeys.post(row.id)), ...authorIds.map(cacheKeys.user)]);
  const bodies = new Map<string, PostBody>();
  const authors = new Map<string, Author>();
  rows.forEach((row, index) => { if (cached[index]) bodies.set(row.id, cached[index] as PostBody); });
  authorIds.forEach((id, index) => { if (cached[rows.length + index]) authors.set(id, cached[rows.length + index] as Author); });

  const missingPosts = rows.filter(row => !bodies.has(row.id)).map(row => row.id);
  const missingAuthors = authorIds.filter(id => !authors.has(id));
  const [loadedPosts, loadedAuthors] = await Promise.all([
    missingPosts.length ? prisma.post.findMany({ where: { id: { in: missingPosts } }, select: bodySelect }) : [],
    missingAuthors.length ? prisma.user.findMany({ where: { id: { in: missingAuthors } }, select: postAuthorSelect }) : [],
  ]);
  const newBodies = loadedPosts.map((post): PostBody => ({
    id: post.id, content: post.content, mediaURL: post.mediaURL, mediaType: post.mediaType,
    createdAt: post.createdAt.toISOString(), authorId: post.authorId, community: post.community,
    hashtags: post.hashtags.map(({ hashtag }) => hashtag),
  }));
  for (const body of newBodies) bodies.set(body.id, body);
  for (const author of loadedAuthors) authors.set(author.id, author);
  await Promise.all([
    setCached(newBodies.map(body => [cacheKeys.post(body.id), body]), POST_TTL_SECONDS),
    setCached(loadedAuthors.map(author => [cacheKeys.user(author.id), author]), AUTHOR_TTL_SECONDS),
  ]);

  // Same shape and key order as toPostDTO.
  return rows.flatMap(row => {
    const body = bodies.get(row.id);
    const author = authors.get(row.authorId);
    if (!body || !author) return []; // Deleted between the two reads.
    return [{
      id: body.id, content: body.content, mediaURL: body.mediaURL, mediaType: body.mediaType, createdAt: body.createdAt,
      author, community: body.community,
      likeCount: row._count.likes, isLikedByUser: row.likes.length > 0, isSavedByUser: (row.saves?.length ?? 0) > 0, hiddenFromProfile: row.hiddenFromProfile ?? false, commentCount: row._count.comments,
      hashtags: body.hashtags,
    }];
  });
}
