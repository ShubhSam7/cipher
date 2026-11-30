import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { withAuth } from "@/lib/withAuth";
import { HttpError, segment } from "@/lib/route";
import { bumpVersion, cacheKeys } from "@/lib/cache";
import { updatePostSchema } from "@/lib/validation/posts";

// Authors can keep a post off their public profile. It stays in feeds, under their handle.
export const PATCH = withAuth(async (req, session) => {
  const { hiddenFromProfile } = updatePostSchema.parse(await req.json());
  const id = segment(req, "posts");
  const changed = await prisma.post.updateMany({ where: { id, authorId: session.userId }, data: { hiddenFromProfile } });
  if (!changed.count) {
    const exists = await prisma.post.findUnique({ where: { id }, select: { id: true } });
    throw new HttpError(exists ? 403 : 404, exists ? "Only the author can change this" : "Post not found");
  }
  await bumpVersion(cacheKeys.feedVersion);
  return NextResponse.json({ hiddenFromProfile });
});
