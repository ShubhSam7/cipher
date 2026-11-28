import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { findPosts } from "@/lib/feed";
import { postWhere } from "@/lib/posts";
import { pollDTO, pollInclude, pollWhere } from "@/lib/polls";
import { questionDTO, questionInclude } from "@/lib/questions";
import { escapeSearchPattern } from "@/lib/search";
import { trendingTags } from "@/lib/trending";
import type { StreamItem, StreamQuery, StreamQuestion, StreamRange, StreamResponse } from "@/lib/validation/stream";

const RANGE_MS: Record<StreamRange, number> = { day: 86_400_000, week: 7 * 86_400_000, month: 30 * 86_400_000 };
// Popular ranks the most recent items of each kind inside the range; plenty at campus scale.
const POPULAR_CANDIDATES = 200;

type Kind = StreamItem["kind"];
interface Filters { userId: string; kinds: Kind[]; tags?: string[]; q?: string; since?: Date }

/** Posts, questions and polls in one stream, newest first or by engagement within a time range. */
export async function findStream(userId: string, query: StreamQuery): Promise<StreamResponse> {
  const kinds: Kind[] = query.type === "questions" ? ["question"] : query.type === "polls" ? ["poll"] : query.type === "trending" ? ["post", "question"] : ["post", "question", "poll"];
  let tags = query.tag ? [query.tag] : undefined;
  if (query.type === "trending") {
    const trending = (await trendingTags(userId)).map(tag => tag.name);
    tags = tags ? tags.filter(tag => trending.includes(tag)) : trending;
    if (tags.length === 0) return { items: [], pagination: { hasMore: false, nextCursor: null } };
  }
  const filters: Filters = {
    userId,
    // Polls have no hashtags, so a hashtag filter leaves them out.
    kinds: tags ? kinds.filter(kind => kind !== "poll") : kinds,
    tags,
    q: query.q || undefined,
  };
  return query.sort === "popular"
    ? popular({ ...filters, since: new Date(Date.now() - RANGE_MS[query.range]) }, query.cursor, query.limit)
    : newest(filters, query.cursor, query.limit);
}

// postWhere escapes the search text itself; the other filters escape it here.
function postFilter({ userId, tags, q, since }: Filters): Prisma.PostWhereInput {
  return { AND: [
    postWhere(userId, { query: q }),
    ...(tags ? [{ hashtags: { some: { hashtag: { name: { in: tags } } } } }] : []),
    ...(since ? [{ createdAt: { gte: since } }] : []),
  ] };
}

function questionFilter({ tags, q, since }: Filters): Prisma.QuestionWhereInput {
  return {
    ...(tags ? { hashtags: { some: { hashtag: { name: { in: tags } } } } } : {}),
    ...(q ? { OR: [{ title: { contains: escapeSearchPattern(q), mode: "insensitive" } }, { body: { contains: escapeSearchPattern(q), mode: "insensitive" } }] } : {}),
    ...(since ? { createdAt: { gte: since } } : {}),
  };
}

function pollFilter({ userId, q, since }: Filters): Prisma.PollWhereInput {
  return {
    ...pollWhere(userId),
    ...(q ? { question: { contains: escapeSearchPattern(q), mode: "insensitive" } } : {}),
    ...(since ? { createdAt: { gte: since } } : {}),
  };
}

// ---- Newest: keyset pagination on (createdAt, id) across all three tables ----

function parseCursor(cursor?: string) {
  if (!cursor) return null;
  const [time, id] = cursor.split("|");
  const createdAt = new Date(time);
  return id && Number.isFinite(+createdAt) ? { createdAt, id } : null;
}

async function newest(filters: Filters, cursor: string | undefined, limit: number): Promise<StreamResponse> {
  const after = parseCursor(cursor);
  const before = after ? { OR: [{ createdAt: { lt: after.createdAt } }, { createdAt: after.createdAt, id: { lt: after.id } }] } : {};
  const orderBy = [{ createdAt: "desc" as const }, { id: "desc" as const }];
  const take = limit + 1;
  const [posts, questions, polls] = await Promise.all([
    filters.kinds.includes("post") ? findPosts(filters.userId, { where: { AND: [postFilter(filters), before] }, orderBy, take }) : [],
    filters.kinds.includes("question") ? loadQuestions({ AND: [questionFilter(filters), before] }, orderBy, take) : [],
    filters.kinds.includes("poll") ? loadPolls(filters.userId, { AND: [pollFilter(filters), before] }, orderBy, take) : [],
  ]);
  const merged = [...posts.map(postItem), ...questions.map(questionItem), ...polls.map(pollItem)]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
  const items = merged.slice(0, limit);
  const last = items.at(-1);
  const hasMore = merged.length > limit;
  return { items, pagination: { hasMore, nextCursor: hasMore && last ? `${last.createdAt}|${last.id}` : null } };
}

// ---- Popular: score recent candidates, then load only the requested page ----

async function popular(filters: Filters, cursor: string | undefined, limit: number): Promise<StreamResponse> {
  const offset = Math.max(0, Number(cursor) || 0);
  const recent = { orderBy: { createdAt: "desc" as const }, take: POPULAR_CANDIDATES };
  const [posts, questions, polls] = await Promise.all([
    filters.kinds.includes("post") ? prisma.post.findMany({ where: postFilter(filters), select: { id: true, createdAt: true, _count: { select: { likes: true, comments: true } } }, ...recent }) : [],
    filters.kinds.includes("question") ? prisma.question.findMany({ where: questionFilter(filters), select: { id: true, createdAt: true, _count: { select: { answers: true } } }, ...recent }) : [],
    filters.kinds.includes("poll") ? prisma.poll.findMany({ where: pollFilter(filters), select: { id: true, createdAt: true, _count: { select: { ballots: true } } }, ...recent }) : [],
  ]);
  // A comment or an answer takes more effort than a like or a vote.
  const ranked = [
    ...posts.map(post => ({ kind: "post" as const, id: post.id, createdAt: post.createdAt, score: post._count.likes + 2 * post._count.comments })),
    ...questions.map(question => ({ kind: "question" as const, id: question.id, createdAt: question.createdAt, score: 2 * question._count.answers })),
    ...polls.map(poll => ({ kind: "poll" as const, id: poll.id, createdAt: poll.createdAt, score: poll._count.ballots })),
  ].sort((a, b) => b.score - a.score || +b.createdAt - +a.createdAt);
  const page = ranked.slice(offset, offset + limit);
  const ids = (kind: Kind) => page.filter(item => item.kind === kind).map(item => item.id);

  const [pagePosts, pageQuestions, pagePolls] = await Promise.all([
    ids("post").length ? findPosts(filters.userId, { where: { id: { in: ids("post") } } }) : [],
    ids("question").length ? loadQuestions({ id: { in: ids("question") } }) : [],
    ids("poll").length ? loadPolls(filters.userId, { id: { in: ids("poll") } }) : [],
  ]);
  const byKey = new Map<string, StreamItem>([
    ...pagePosts.map(post => [`post:${post.id}`, postItem(post)] as const),
    ...pageQuestions.map(question => [`question:${question.id}`, questionItem(question)] as const),
    ...pagePolls.map(poll => [`poll:${poll.id}`, pollItem(poll)] as const),
  ]);
  const hasMore = ranked.length > offset + limit;
  return {
    items: page.flatMap(item => byKey.get(`${item.kind}:${item.id}`) ?? []),
    pagination: { hasMore, nextCursor: hasMore ? String(offset + limit) : null },
  };
}

// ---- Loaders and item shapes ----

const streamQuestionInclude = {
  ...questionInclude,
  answers: {
    take: 1,
    orderBy: [{ votes: { _count: "desc" as const } }, { createdAt: "asc" as const }],
    select: { body: true, author: { select: { user_handle: true } } },
  },
} satisfies Prisma.QuestionInclude;

async function loadQuestions(where: Prisma.QuestionWhereInput, orderBy?: Prisma.QuestionOrderByWithRelationInput[], take?: number): Promise<StreamQuestion[]> {
  const rows = await prisma.question.findMany({ where, ...(orderBy ? { orderBy } : {}), ...(take ? { take } : {}), include: streamQuestionInclude });
  return rows.map(({ answers, ...question }) => ({ ...questionDTO(question), topAnswer: answers[0] ?? null }));
}

async function loadPolls(userId: string, where: Prisma.PollWhereInput, orderBy?: Prisma.PollOrderByWithRelationInput[], take?: number) {
  const rows = await prisma.poll.findMany({ where, ...(orderBy ? { orderBy } : {}), ...(take ? { take } : {}), include: pollInclude(userId) });
  return rows.map(poll => pollDTO(poll));
}

const postItem = (post: Awaited<ReturnType<typeof findPosts>>[number]): StreamItem => ({ kind: "post", id: post.id, createdAt: post.createdAt, post });
const questionItem = (question: StreamQuestion): StreamItem => ({ kind: "question", id: question.id, createdAt: question.createdAt, question });
const pollItem = (poll: ReturnType<typeof pollDTO>): StreamItem => ({ kind: "poll", id: poll.id, createdAt: poll.createdAt, poll });
