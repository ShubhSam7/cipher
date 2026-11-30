import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { GUEST_ID, withAuth, withViewer } from "@/lib/withAuth";
import { isAdmin } from "@/lib/admin";
import { HttpError } from "@/lib/route";
import { pollSchema } from "@/lib/validation/polls";
import { pollInclude, pollDTO, pollWhere } from "@/lib/polls";
import { bumpVersion, cacheKeys } from "@/lib/cache";
export const GET = withViewer(async (req, session) => {
  const viewerId = session?.userId ?? GUEST_ID;
  const params = new URL(req.url).searchParams;
  const now = new Date();
  const take = Math.min(100, Math.max(1, Number(params.get("limit")) || 100));
  const activeOnly = params.get("status") === "active";
  const visible = pollWhere(viewerId);
  const [active, ended, votesCast] = await Promise.all([
    prisma.poll.findMany({ where: { AND: [visible, { closedAt: null, endsAt: { gt: now } }] }, orderBy: { createdAt: "desc" }, take, include: pollInclude(viewerId) }),
    activeOnly ? [] : prisma.poll.findMany({ where: { AND: [visible, { OR: [{ closedAt: { not: null } }, { endsAt: { lte: now } }] }] }, orderBy: { createdAt: "desc" }, take, include: pollInclude(viewerId) }),
    activeOnly ? 0 : prisma.pollBallot.count({ where: { poll: visible } }),
  ]);
  return NextResponse.json({ polls: [...active, ...ended].map(poll => pollDTO(poll)), votesCast });
});
// Anyone can start a poll; a few open at a time keeps the feed from being flooded.
const MAX_ACTIVE_POLLS_PER_USER = 3;
export const POST = withAuth(async (req, session) => {
  const input = pollSchema.parse(await req.json());
  if (!isAdmin(session.email) && await prisma.poll.count({ where: { createdById: session.userId, closedAt: null, endsAt: { gt: new Date() } } }) >= MAX_ACTIVE_POLLS_PER_USER) {
    throw new HttpError(429, `You can have ${MAX_ACTIVE_POLLS_PER_USER} open polls at a time. End one to start another.`);
  }
  const hours = { "1h": 1, "1d": 24, "3d": 72, "7d": 168 };
  const now = Date.now();
  const endsAt = input.duration === "custom" ? new Date(input.endsAt!) : new Date(now + hours[input.duration] * 3600000);
  if (!Number.isFinite(+endsAt) || +endsAt <= now || +endsAt > now + 30 * 86400000) throw new HttpError(400, "End time must be in the next 30 days");
  if (input.communityId && !await prisma.communityMember.findUnique({ where: { userId_communityId: { userId: session.userId, communityId: input.communityId } } })) {
    throw new HttpError(403, "Join this community before starting a poll there");
  }
  const poll = await prisma.poll.create({ data: { question: input.question, allowMultiple: input.allowMultiple, endsAt, createdById: session.userId, communityId: input.communityId ?? null,
    options: { create: input.options.map((label, position) => ({ label, position })) } }, include: pollInclude(session.userId) });
  await bumpVersion(cacheKeys.feedVersion);
  return NextResponse.json({ poll: pollDTO(poll) }, { status: 201 });
});
