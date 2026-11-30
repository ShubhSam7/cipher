import { beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  db: {
    post: { updateMany: vi.fn(), findUnique: vi.fn() },
    poll: { findFirst: vi.fn() },
  },
  session: { success: true, userId: "author", email: "bt22cse001@iiitn.ac.in" },
}));
vi.mock("@/lib/prisma", () => ({ default: state.db }));
vi.mock("@/lib/session", () => ({ getSession: async () => state.session }));

import { PATCH as updatePost } from "@/app/api/v1/posts/[id]/route";
import { GET as getPoll } from "@/app/api/v1/polls/[id]/route";
import { postWhere } from "@/lib/posts";

const patch = (id: string, body: unknown) => updatePost(new NextRequest(`http://localhost/api/v1/posts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));

beforeEach(() => { vi.resetAllMocks(); state.session.userId = "author"; });

test("only the author can hide a post from their profile", async () => {
  state.db.post.updateMany.mockResolvedValue({ count: 1 });
  expect((await patch("p1", { hiddenFromProfile: true })).status).toBe(200);
  expect(state.db.post.updateMany).toHaveBeenCalledWith({ where: { id: "p1", authorId: "author" }, data: { hiddenFromProfile: true } });

  state.session.userId = "someone-else";
  state.db.post.updateMany.mockResolvedValue({ count: 0 });
  state.db.post.findUnique.mockResolvedValue({ id: "p1" });
  expect((await patch("p1", { hiddenFromProfile: false })).status).toBe(403);
  state.db.post.findUnique.mockResolvedValue(null);
  expect((await patch("missing", { hiddenFromProfile: false })).status).toBe(404);
  expect((await patch("p1", { hiddenFromProfile: "yes" })).status).toBe(400);
});

test("profile listings drop hidden posts for everyone but the author; feeds are untouched", () => {
  const profile = JSON.stringify(postWhere("viewer", { author: "quiet_fox" }));
  expect(profile).toContain(JSON.stringify({ OR: [{ hiddenFromProfile: false }, { authorId: "viewer" }] }));
  expect(JSON.stringify(postWhere("viewer"))).not.toContain("hiddenFromProfile");
});

test("a shared poll link respects private-community visibility", async () => {
  const get = () => getPoll(new NextRequest("http://localhost/api/v1/polls/poll1"));
  state.db.poll.findFirst.mockResolvedValue(null);
  expect((await get()).status).toBe(404);
  expect(state.db.poll.findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ id: "poll1", OR: expect.arrayContaining([{ communityId: null }]) }),
  }));
});
