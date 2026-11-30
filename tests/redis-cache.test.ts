import { beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => {
  const store = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const commands = {
    get: (key: string) => store.get(key) ?? null,
    set: (key: string, value: string) => { store.set(key, value); return "OK"; },
    incr: (key: string) => { const next = Number(store.get(key) ?? 0) + 1; store.set(key, String(next)); return next; },
    hget: (key: string, field: string) => hashes.get(key)?.get(field) ?? null,
    hset: (key: string, field: string, value: string) => { if (!hashes.has(key)) hashes.set(key, new Map()); hashes.get(key)!.set(field, value); return 1; },
    expire: () => 1,
  };
  const redis = {
    status: "ready",
    failing: false,
    store,
    hashes,
    mget: vi.fn(async (keys: string[]) => {
      if (redis.failing) throw new Error("connection lost");
      return keys.map(key => store.get(key) ?? null);
    }),
    del: vi.fn(async (...keys: string[]) => keys.filter(key => store.delete(key) || hashes.delete(key)).length),
    incr: async (key: string) => commands.incr(key),
    pipeline: () => {
      const queued: (() => unknown)[] = [];
      const pipeline = Object.fromEntries(Object.entries(commands).map(([name, command]) =>
        [name, (...args: never[]) => { queued.push(() => (command as (...a: never[]) => unknown)(...args)); return pipeline; }])) as Record<string, unknown>;
      pipeline.exec = async () => {
        if (redis.failing) throw new Error("connection lost");
        return queued.map(run => [null, run()]);
      };
      return pipeline;
    },
  };
  const db = {
    post: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
    comment: { findMany: vi.fn() },
    communityMember: { findUnique: vi.fn() },
    user: { findMany: vi.fn(), findUniqueOrThrow: vi.fn(), updateMany: vi.fn() },
    postHashtag: { groupBy: vi.fn() },
    hashtag: { findMany: vi.fn() },
  };
  return { redis, db, session: { success: true, userId: "viewer", email: "bt22cse001@iiitn.ac.in" } };
});
vi.mock("@/lib/redis", () => ({ redis: state.redis }));
vi.mock("@/lib/prisma", () => ({ default: state.db }));
vi.mock("@/lib/session", () => ({ getSession: async () => state.session }));

import { GET as feed } from "@/app/api/v1/posts/route";
import { GET as trending } from "@/app/api/v1/trending/route";
import { GET as listComments } from "@/app/api/v1/comments/route";
import { PATCH as updateMe } from "@/app/api/v1/me/route";
import { resetCacheBackoff } from "@/lib/cache";

const createdAt = new Date("2026-11-01T10:00:00Z");
const author = { id: "author", user_handle: "quiet_fox", avatar: null, bio: "Hello" };
const body = (id: string) => ({
  id, content: `Post ${id}`, mediaURL: [], mediaType: [], createdAt, authorId: "author",
  community: null, hashtags: [{ hashtag: { id: "tag-1", name: "campus" } }],
});
const pageRow = (id: string, likes: number, liked: boolean) => ({
  id, authorId: "author", _count: { likes, comments: 2 }, likes: liked ? [{ userId: "viewer" }] : [],
});
const request = (path: string, init?: RequestInit) => new NextRequest(`http://localhost/api/v1/${path}`, init as never);
const bodyQueries = () => state.db.post.findMany.mock.calls.filter(([args]) => args.where?.id?.in);

beforeEach(() => {
  vi.resetAllMocks();
  state.redis.store.clear();
  state.redis.hashes.clear();
  state.redis.status = "ready";
  state.redis.failing = false;
  resetCacheBackoff();
  state.db.post.findMany.mockImplementation(async (args) => {
    if (args.where?.id?.in) return args.where.id.in.map(body);
    return [pageRow("p2", 5, true), pageRow("p1", 1, false)];
  });
  state.db.user.findMany.mockResolvedValue([author]);
});

test("feed reads shared post data from Redis while likes and counts stay live", async () => {
  const first = await (await feed(request("posts?limit=1"))).json();
  expect(first).toEqual({
    posts: [{
      id: "p2", content: "Post p2", mediaURL: [], mediaType: [], createdAt: createdAt.toISOString(),
      author, community: null, likeCount: 5, isLikedByUser: true, isSavedByUser: false, hiddenFromProfile: false, commentCount: 2,
      hashtags: [{ id: "tag-1", name: "campus" }],
    }],
    pagination: { hasMore: true, nextCursor: "p2" },
  });
  expect(state.redis.store.has("cipher:v1:post:p2")).toBe(true);
  expect(state.redis.store.has("cipher:v1:user:author")).toBe(true);
  expect(bodyQueries()).toHaveLength(1);

  // A reload within 30 seconds is served whole from Redis: no database work at all.
  state.db.post.findMany.mockReset().mockImplementation(async () => [pageRow("p2", 6, false)]);
  state.db.user.findMany.mockClear();
  expect(await (await feed(request("posts?limit=1"))).json()).toEqual(first);
  expect(state.db.post.findMany).not.toHaveBeenCalled();

  // After a new post anywhere, the page is rebuilt with live counts but cached post bodies and authors.
  state.redis.store.set("cipher:v1:feed:version", "1");
  const second = await (await feed(request("posts?limit=1"))).json();
  expect(second.posts[0]).toEqual({ ...first.posts[0], likeCount: 6, isLikedByUser: false });
  expect(bodyQueries()).toHaveLength(0);
  expect(state.db.user.findMany).not.toHaveBeenCalled();
  // The page query still applies the visibility filter for this viewer.
  expect(state.db.post.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
    where: expect.objectContaining({ AND: expect.arrayContaining([expect.objectContaining({ OR: expect.any(Array) })]) }),
    select: expect.objectContaining({ likes: { where: { userId: "viewer" }, select: { userId: true } } }),
  }));

  // Different filters are cached separately.
  await feed(request("posts?limit=1&tag=campus"));
  expect(state.db.post.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
    where: { AND: expect.arrayContaining([{ hashtags: { some: { hashtag: { name: "campus" } } } }]) },
  }));
});

test("a viewer's own like clears their cached pages, and new posts reach everyone", async () => {
  const { POST: like } = await import("@/app/api/v1/postlikes/route");
  const { POST: createPost } = await import("@/app/api/v1/posts/route");
  await feed(request("posts?limit=1"));
  expect(state.redis.hashes.has("cipher:v1:feed:pages:viewer")).toBe(true);

  Object.assign(state.db.post, { findFirst: vi.fn().mockResolvedValue({ id: "p2" }) });
  Object.assign(state.db, { postlike: { upsert: vi.fn() } });
  expect((await like(request("postlikes", { method: "POST", body: JSON.stringify({ postId: "p2" }) }))).status).toBe(200);
  expect(state.redis.hashes.has("cipher:v1:feed:pages:viewer")).toBe(false);

  const saved = { ...body("p3"), author, _count: { likes: 0, comments: 0 }, likes: [], hashtags: [] };
  Object.assign(state.db, { $transaction: vi.fn(async (work: (tx: unknown) => unknown) => work({
    post: { create: vi.fn().mockResolvedValue({ id: "p3" }), findUniqueOrThrow: vi.fn().mockResolvedValue(saved) },
  })) });
  expect((await createPost(request("posts", { method: "POST", body: JSON.stringify({ content: "Hello there" }) }))).status).toBe(201);
  expect(state.redis.store.get("cipher:v1:feed:version")).toBe("1");
});

test("editing a profile drops the cached author", async () => {
  await feed(request("posts?limit=1"));
  expect(state.redis.store.has("cipher:v1:user:author")).toBe(true);
  state.session.userId = "author";
  state.db.user.findUniqueOrThrow.mockResolvedValue({ id: "author", email: "bt22cse001@iiitn.ac.in", user_handle: "quiet_fox", bio: "New", handleChangedAt: null });
  state.db.user.updateMany.mockResolvedValue({ count: 1 });
  try {
    expect((await updateMe(request("me", { method: "PATCH", body: JSON.stringify({ bio: "New" }) }))).status).toBe(200);
  } finally { state.session.userId = "viewer"; }
  expect(state.redis.store.has("cipher:v1:user:author")).toBe(false);
});

test("feed falls back to the database when Redis fails", async () => {
  state.redis.failing = true;
  state.db.post.findMany.mockResolvedValue([{ ...body("p2"), author, _count: { likes: 5, comments: 2 }, likes: [{ userId: "viewer" }] }]);
  const page = await (await feed(request("posts?limit=1"))).json();
  expect(page.posts[0]).toMatchObject({ id: "p2", author, likeCount: 5, isLikedByUser: true });
  expect(state.db.post.findMany).toHaveBeenLastCalledWith(expect.objectContaining({ include: expect.any(Object) }));

  // During the backoff Redis is not touched at all.
  state.redis.failing = false;
  state.redis.mget.mockClear();
  expect((await feed(request("posts?limit=1"))).status).toBe(200);
  expect(state.redis.mget).not.toHaveBeenCalled();
  expect(state.redis.hashes.size).toBe(0);
});

test("trending sums shared public counts with the viewer's private communities", async () => {
  state.db.postHashtag.groupBy.mockImplementation(async ({ where }) => where.post.community?.isPublic === false
    ? [{ hashtagId: "b", _count: { postId: 3 } }, { hashtagId: "c", _count: { postId: 9 } }]
    : [{ hashtagId: "a", _count: { postId: 4 } }, { hashtagId: "b", _count: { postId: 2 } }]);
  state.db.hashtag.findMany.mockImplementation(async ({ where }) => where.id.in.map((id: string) => ({ id, name: `tag-${id}` })));

  const expected = [
    { id: "c", name: "tag-c", useCount: 9 },
    { id: "b", name: "tag-b", useCount: 5 },
    { id: "a", name: "tag-a", useCount: 4 },
  ];
  expect((await (await trending(request("trending"))).json()).tags).toEqual(expected);
  const [publicQuery, privateQuery] = state.db.postHashtag.groupBy.mock.calls.map(([args]) => args.where.post);
  expect(publicQuery).toMatchObject({ OR: [{ communityId: null }, { community: { isPublic: true } }] });
  expect(privateQuery).toMatchObject({ community: { isPublic: false, members: { some: { userId: "viewer" } } } });

  // Cached: no database work on the next request.
  expect((await (await trending(request("trending"))).json()).tags).toEqual(expected);
  expect(state.db.postHashtag.groupBy).toHaveBeenCalledTimes(2);
});

test("comments are shared from Redis, rebuilt after edits, and still respect private communities", async () => {
  const comment = (id: string, parentId: string | null = null) => ({
    id, content: `Comment ${id}`, authorId: "author", postId: "p1", parentId, createdAt,
    author: { id: "author", user_handle: "quiet_fox", avatar: null },
  });
  state.db.post.findUnique.mockResolvedValue({ communityId: null, community: null });
  state.db.comment.findMany.mockResolvedValue([comment("c1"), comment("c2", "c1")]);

  const first = await (await listComments(request("comments?postId=p1"))).json();
  expect(first.comments.map((c: { id: string }) => c.id)).toEqual(["c1", "c2"]);
  expect(first.comments[0].createdAt).toBe(createdAt.toISOString());

  // Second viewer, same post: no database work. Reply filtering happens on the cached list.
  state.db.post.findUnique.mockClear();
  state.db.comment.findMany.mockClear();
  state.session.userId = "someone-else";
  try {
    const replies = await (await listComments(request("comments?postId=p1&parentId=c1"))).json();
    expect(replies.comments).toEqual([first.comments[1]]);
  } finally { state.session.userId = "viewer"; }
  expect(state.db.post.findUnique).not.toHaveBeenCalled();
  expect(state.db.comment.findMany).not.toHaveBeenCalled();

  // A profile edit bumps the profiles version, so author names are reloaded.
  state.redis.store.set("cipher:v1:profiles:version", "1");
  await listComments(request("comments?postId=p1"));
  expect(state.db.comment.findMany).toHaveBeenCalledTimes(1);

  // Private community posts still need membership, even with cached comments.
  state.db.post.findUnique.mockResolvedValue({ communityId: "secret", community: { isPublic: false } });
  state.db.communityMember.findUnique.mockResolvedValue(null);
  state.db.comment.findMany.mockResolvedValue([comment("c9")]);
  expect((await listComments(request("comments?postId=p9"))).status).toBe(404);
  state.db.communityMember.findUnique.mockResolvedValue({ id: "membership" });
  expect((await (await listComments(request("comments?postId=p9"))).json()).comments).toHaveLength(1);
});
