import { beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  db: {
    post: { findMany: vi.fn(), findFirst: vi.fn() },
    question: { findMany: vi.fn() },
    poll: { findMany: vi.fn() },
    savedPost: { count: vi.fn(), findMany: vi.fn(), createMany: vi.fn(), deleteMany: vi.fn() },
    postHashtag: { groupBy: vi.fn() },
    hashtag: { findMany: vi.fn() },
  },
  session: { success: true, userId: "viewer", email: "bt22cse001@iiitn.ac.in" },
}));
vi.mock("@/lib/prisma", () => ({ default: state.db }));
vi.mock("@/lib/session", () => ({ getSession: async () => state.session }));

import { GET as stream } from "@/app/api/v1/stream/route";
import * as saved from "@/app/api/v1/saved/route";
import { questionFromText } from "@/components/home/Composer";

const author = { id: "a", user_handle: "quiet_fox", avatar: null, bio: null };
const at = (minutes: number) => new Date(Date.UTC(2026, 10, 28, 12, minutes));
const post = (id: string, minutes: number, likes = 0, comments = 0) => ({
  id, content: `Post ${id}`, mediaURL: [], mediaType: [], createdAt: at(minutes), author, community: null,
  _count: { likes, comments }, likes: [], saves: [], hashtags: [],
});
const question = (id: string, minutes: number, answers = 0) => ({
  id, title: `Question ${id}?`, body: `Question ${id}? More detail here.`, author, acceptedAnswerId: null, createdAt: at(minutes),
  _count: { answers }, hashtags: [], answers: answers ? [{ body: "Try the library", author: { user_handle: "owl" } }] : [],
});
const poll = (id: string, minutes: number, ballots = 0) => ({
  id, question: `Poll ${id}?`, creator: author, allowMultiple: false, endsAt: new Date(Date.now() + 3_600_000), closedAt: null, createdAt: at(minutes),
  options: [{ id: `${id}-a`, label: "A", position: 0, _count: { votes: ballots } }, { id: `${id}-b`, label: "B", position: 1, _count: { votes: 0 } }],
  ballots: [], _count: { ballots },
});
const request = (path: string, init?: RequestInit) => new NextRequest(`http://localhost/api/v1/${path}`, init as never);

beforeEach(() => {
  vi.resetAllMocks();
  state.db.post.findMany.mockResolvedValue([post("p1", 10), post("p2", 40)].reverse());
  state.db.question.findMany.mockResolvedValue([question("q1", 30)]);
  state.db.poll.findMany.mockResolvedValue([poll("v1", 20)]);
});

test("newest mixes posts, questions and polls by time and pages with a time cursor", async () => {
  const page = await (await stream(request("stream?limit=3"))).json();
  expect(page.items.map((item: { kind: string; id: string }) => `${item.kind}:${item.id}`)).toEqual(["post:p2", "question:q1", "poll:v1"]);
  expect(page.pagination).toEqual({ hasMore: true, nextCursor: `${at(20).toISOString()}|v1` });
  expect(page.items[1].question.topAnswer).toBeNull();
  // Open poll results stay hidden until the viewer votes.
  expect(page.items[2].poll).not.toHaveProperty("results");

  await stream(request(`stream?limit=3&cursor=${encodeURIComponent(page.pagination.nextCursor)}`));
  expect(state.db.post.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
    where: { AND: [expect.any(Object), { OR: [{ createdAt: { lt: at(20) } }, { createdAt: at(20), id: { lt: "v1" } }] }] },
  }));
});

test("type filters only query the matching table", async () => {
  await stream(request("stream?type=polls"));
  expect(state.db.poll.findMany).toHaveBeenCalled();
  expect(state.db.post.findMany).not.toHaveBeenCalled();
  expect(state.db.question.findMany).not.toHaveBeenCalled();
});

test("popular ranks by engagement inside the chosen range", async () => {
  state.db.post.findMany.mockImplementation(async (args: { select?: unknown; where: { id?: { in: string[] } } }) =>
    args.where.id ? args.where.id.in.map(id => post(id, 10, 3, 1)) : [{ id: "p1", createdAt: at(10), _count: { likes: 3, comments: 1 } }, { id: "p2", createdAt: at(40), _count: { likes: 0, comments: 0 } }]);
  state.db.question.findMany.mockImplementation(async (args: { where: { id?: { in: string[] } } }) =>
    args.where.id ? [question("q1", 30, 4)] : [{ id: "q1", createdAt: at(30), _count: { answers: 4 } }]);
  state.db.poll.findMany.mockImplementation(async (args: { where: { id?: { in: string[] } } }) =>
    args.where.id ? [poll("v1", 20, 2)] : [{ id: "v1", createdAt: at(20), _count: { ballots: 2 } }]);

  const before = Date.now();
  const page = await (await stream(request("stream?sort=popular&range=day&limit=2"))).json();
  // q1 scores 8 (4 answers), p1 scores 5 (3 likes + 1 comment), v1 scores 2.
  expect(page.items.map((item: { id: string }) => item.id)).toEqual(["q1", "p1"]);
  expect(page.items[0].question.topAnswer).toEqual({ body: "Try the library", author: { user_handle: "owl" } });
  expect(page.pagination).toEqual({ hasMore: true, nextCursor: "2" });
  const since = state.db.question.findMany.mock.calls[0][0].where.createdAt.gte as Date;
  expect(+since).toBeGreaterThanOrEqual(before - 86_400_000 - 1000);
  expect(+since).toBeLessThanOrEqual(Date.now() - 86_400_000 + 1000);
});

test("saving checks visibility and the saved list keeps save order", async () => {
  state.db.post.findFirst.mockResolvedValue(null);
  expect((await saved.POST(request("saved", { method: "POST", body: JSON.stringify({ postId: "hidden" }) }))).status).toBe(404);
  expect(state.db.savedPost.createMany).not.toHaveBeenCalled();

  state.db.post.findFirst.mockResolvedValue({ id: "p1" });
  expect((await saved.POST(request("saved", { method: "POST", body: JSON.stringify({ postId: "p1" }) }))).status).toBe(200);
  expect(state.db.savedPost.createMany).toHaveBeenCalledWith({ data: [{ userId: "viewer", postId: "p1" }], skipDuplicates: true });

  state.db.savedPost.count.mockResolvedValue(2);
  state.db.savedPost.findMany.mockResolvedValue([{ postId: "p1" }, { postId: "p2" }]);
  state.db.post.findMany.mockResolvedValue([post("p2", 40), post("p1", 10)]);
  const list = await (await saved.GET(request("saved"))).json();
  expect(list.total).toBe(2);
  expect(list.posts.map((item: { id: string }) => item.id)).toEqual(["p1", "p2"]);
});

test("a question typed in the composer uses its first line as the title", () => {
  expect(questionFromText("Where to print? #help\nLibrary printer is down")).toEqual({
    input: { title: "Where to print? #help", body: "Where to print? #help\nLibrary printer is down" }, error: null,
  });
  expect(questionFromText("Why?").error).toMatch(/at least 5/);
  expect(questionFromText("Lunch?").error).toMatch(/at least 10/);
});
