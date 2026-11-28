import { NextResponse } from "next/server";
import { withAuth } from "@/lib/withAuth";
import { withPageCache } from "@/lib/feed";
import { findStream } from "@/lib/stream";
import { streamQuerySchema } from "@/lib/validation/stream";

// The home feed: posts, questions and polls together.
export const GET = withAuth(async (req, session) => {
  const params = new URL(req.url).searchParams;
  const query = streamQuerySchema.parse({
    type: params.get("type") ?? undefined,
    sort: params.get("sort") ?? undefined,
    range: params.get("range") ?? undefined,
    tag: params.get("tag") || undefined,
    q: params.get("q") || undefined,
    cursor: params.get("cursor") ?? undefined,
    limit: params.get("limit") ?? undefined,
  });
  const field = `stream:${JSON.stringify([query.type, query.sort, query.sort === "popular" ? query.range : "", query.tag ?? "", query.q ?? "", query.cursor ?? "", query.limit])}`;
  return NextResponse.json(await withPageCache(session.userId, field, () => findStream(session.userId, query)));
});
