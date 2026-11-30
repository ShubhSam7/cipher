import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { withAuth } from "@/lib/withAuth";
import { isAdmin } from "@/lib/admin";
import { segment, HttpError } from "@/lib/route";
import { bumpVersion, cacheKeys } from "@/lib/cache";
import { pollDTO, pollInclude, pollWhere } from "@/lib/polls";

// One poll, for its shareable page. Hidden (private-community) polls are a plain 404.
export const GET = withAuth(async (req, session) => {
  const poll = await prisma.poll.findFirst({ where: { id: segment(req, "polls"), ...pollWhere(session.userId) }, include: pollInclude(session.userId) });
  if (!poll) throw new HttpError(404, "Poll not found");
  return NextResponse.json({ poll: pollDTO(poll) });
});
const manage = (remove: boolean) => withAuth(async (req, session) => {
  if (!remove && (await req.json()).action !== "end") throw new HttpError(400, "Invalid action");
  const id = segment(req, "polls");
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "polls" WHERE "id" = ${id} FOR UPDATE`;
    // Admins manage every poll; everyone else only the polls they started.
    const poll = await tx.poll.findUnique({ where: { id }, select: { createdById: true } });
    if (!poll) throw new HttpError(404, "Poll not found");
    if (!isAdmin(session.email) && poll.createdById !== session.userId) throw new HttpError(403, "Only the poll's creator or an admin can do that");
    if (remove) await tx.poll.delete({ where: { id } });
    else await tx.poll.update({ where: { id }, data: { closedAt: new Date() } });
  });
  await bumpVersion(cacheKeys.feedVersion);
  return NextResponse.json({ success: true });
});
export const PATCH = manage(false);
export const DELETE = manage(true);
