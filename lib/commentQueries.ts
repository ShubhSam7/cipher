import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { cacheAvailable, cacheKeys, getCached, setCached } from "@/lib/cache";
import { postWhere } from "@/lib/posts";

// Cleared whenever a comment is added or deleted, and rebuilt after any profile edit.
const COMMENTS_TTL_SECONDS = 5 * 60;
// A post never moves between communities, and communities never change visibility.
const ACCESS_TTL_SECONDS = 60 * 60;

const commentInclude = { author: { select: { id: true, user_handle: true, avatar: true } } } satisfies Prisma.CommentInclude;
type CommentRow = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;
type CachedComment = Omit<CommentRow, "createdAt"> & { createdAt: string };
interface CachedComments { profilesVersion: string; comments: CachedComment[] }
interface PostAccess { communityId: string | null; isPublic: boolean }

/** All comments on a post (or one comment's replies), oldest first; null if the viewer cannot see the post. */
export async function findComments(postId: string, userId: string, parentId?: string): Promise<(CommentRow | CachedComment)[] | null> {
  const onlyReplies = (comments: CachedComment[]) => parentId ? comments.filter(comment => comment.parentId === parentId) : comments;
  if (!cacheAvailable()) {
    if (!await prisma.post.findFirst({ where: { id: postId, ...postWhere(userId) }, select: { id: true } })) return null;
    return prisma.comment.findMany({ where: { postId, ...(parentId ? { parentId } : {}) }, include: commentInclude, orderBy: { createdAt: "asc" } });
  }

  const accessKey = cacheKeys.postAccess(postId);
  const commentsKey = cacheKeys.comments(postId);
  const [cachedComments, cachedAccess, version] = await getCached<unknown>([commentsKey, accessKey, cacheKeys.profilesVersion]);
  const profilesVersion = String(version ?? 0);
  const fresh = cachedComments as CachedComments | undefined;

  // Both lookups run in parallel; the comments are only returned once access is confirmed.
  const [access, comments] = await Promise.all([
    (cachedAccess as PostAccess | undefined) ?? loadAccess(postId, accessKey),
    fresh?.profilesVersion === profilesVersion ? fresh.comments : loadComments(postId, commentsKey, profilesVersion),
  ]);
  if (!access) return null;
  if (access.communityId && !access.isPublic && !await prisma.communityMember.findUnique({
    where: { userId_communityId: { userId, communityId: access.communityId } }, select: { id: true },
  })) return null;
  return onlyReplies(comments);
}

async function loadAccess(postId: string, key: string): Promise<PostAccess | null> {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { communityId: true, community: { select: { isPublic: true } } } });
  if (!post) return null;
  const access = { communityId: post.communityId, isPublic: post.community?.isPublic ?? true };
  await setCached([[key, access]], ACCESS_TTL_SECONDS);
  return access;
}

async function loadComments(postId: string, key: string, profilesVersion: string) {
  const rows = await prisma.comment.findMany({ where: { postId }, include: commentInclude, orderBy: { createdAt: "asc" } });
  const comments = rows.map(comment => ({ ...comment, createdAt: comment.createdAt.toISOString() }));
  await setCached([[key, { profilesVersion, comments } satisfies CachedComments]], COMMENTS_TTL_SECONDS);
  return comments;
}
