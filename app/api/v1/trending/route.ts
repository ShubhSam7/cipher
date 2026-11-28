import { withAuth } from "@/lib/withAuth";
import { NextResponse } from "next/server";
import { trendingTags } from "@/lib/trending";

export const GET = withAuth(async (_, session) => {
  try {
    return NextResponse.json({ msg: "These are the tags", tags: await trendingTags(session.userId) });
  } catch (error) {
    console.error("Get trending hashtags error:", error);
    return NextResponse.json({ error: "Failed to fetch trending hashtags" }, { status: 500 });
  }
});
