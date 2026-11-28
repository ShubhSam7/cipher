import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { withAuth } from "@/lib/withAuth";
import { HttpError } from "@/lib/route";
import { postWhere } from "@/lib/posts";
import { findPosts } from "@/lib/feed";
import { cacheKeys, invalidateCached } from "@/lib/cache";
import { paginationSchema, postLikeSchema } from "@/lib/validation/posts";

// Saved posts, newest save first. Posts the viewer can no longer see are left out.
export const GET = withAuth(async (req, session) => {
  const params = new URL(req.url).searchParams;
  const visible = { userId: session.userId, post: postWhere(session.userId) };
  const total = await prisma.savedPost.count({ where: visible });
  if (params.get("countOnly") === "1") return NextResponse.json({ total });

  const { cursor, limit } = paginationSchema.parse({ cursor: params.get("cursor") ?? undefined, limit: params.get("limit") ?? undefined });
  const saves = await prisma.savedPost.findMany({
    where: visible,
    ...(cursor ? { cursor: { userId_postId: { userId: session.userId, postId: cursor } }, skip: 1 } : {}),
    take: limit + 1,
    orderBy: [{ createdAt: "desc" }, { postId: "desc" }],
    select: { postId: true },
  });
  const page = saves.slice(0, limit).map(save => save.postId);
  const byId = new Map((await findPosts(session.userId, { where: { id: { in: page } } })).map(post => [post.id, post]));
  const hasMore = saves.length > limit;
  return NextResponse.json({
    posts: page.flatMap(id => byId.get(id) ?? []),
    pagination: { hasMore, nextCursor: hasMore ? page.at(-1) ?? null : null },
    total,
  });
});

export const POST = withAuth(async (req, session) => {
  const { postId } = postLikeSchema.parse(await req.json());
  if (!await prisma.post.findFirst({ where: { id: postId, ...postWhere(session.userId) }, select: { id: true } })) throw new HttpError(404, "Post not found");
  await prisma.savedPost.createMany({ data: [{ userId: session.userId, postId }], skipDuplicates: true });
  await invalidateCached(cacheKeys.feedPages(session.userId));
  return NextResponse.json({ saved: true });
});

export const DELETE = withAuth(async (req, session) => {
  const { postId } = postLikeSchema.parse(await req.json());
  await prisma.savedPost.deleteMany({ where: { userId: session.userId, postId } });
  await invalidateCached(cacheKeys.feedPages(session.userId));
  return NextResponse.json({ saved: false });
});
