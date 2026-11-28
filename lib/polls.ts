import type { Prisma } from "@prisma/client";
import type { PollDTO } from "@/lib/validation/polls";
export function pollInclude(userId: string) {
  return { creator: { select: { id: true, user_handle: true, avatar: true } },
    community: { select: { id: true, name: true, slug: true, isPublic: true } },
    options: { orderBy: { position: "asc" as const }, include: { _count: { select: { votes: true } } } },
    ballots: { where: { userId }, select: { votes: { select: { optionId: true } } } }, _count: { select: { ballots: true } } } satisfies Prisma.PollInclude;
}
export function pollDTO(poll: Prisma.PollGetPayload<{ include: ReturnType<typeof pollInclude> }>, now = new Date()): PollDTO {
  const ended = !!poll.closedAt || poll.endsAt <= now;
  const base: PollDTO = { id: poll.id, question: poll.question, creator: poll.creator, community: poll.community, voteCount: poll._count.ballots, allowMultiple: poll.allowMultiple, endsAt: poll.endsAt.toISOString(), closedAt: poll.closedAt?.toISOString() ?? null, createdAt: poll.createdAt.toISOString(), ended,
    options: poll.options.map(({ id, label, position }) => ({ id, label, position })), hasVoted: poll.ballots.length > 0, myChoices: poll.ballots.flatMap(ballot => ballot.votes.map(vote => vote.optionId)) };
  // Explicit projection: counts only cross the wire once this viewer has voted or the poll has closed.
  if (ended || base.hasVoted) base.results = { totalVoters: poll._count.ballots, options: poll.options.map(option => ({ id: option.id, count: option._count.votes, percentage: poll._count.ballots ? Math.round(option._count.votes / poll._count.ballots * 100) : 0 })) };
  return base;
}

// Same rule as posts: campus-wide, public communities, or private ones the viewer belongs to.
export function pollWhere(userId: string): Prisma.PollWhereInput {
  return { OR: [{ communityId: null }, { community: { isPublic: true } }, { community: { members: { some: { userId } } } }] };
}
