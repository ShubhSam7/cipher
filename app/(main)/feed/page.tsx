import type { Metadata } from "next";
import HomeFeed from "@/components/home/HomeFeed";
import { STREAM_RANGES, STREAM_TYPES } from "@/lib/validation/stream";
import { tagSchema } from "@/lib/validation/posts";

type Param = string | string[] | undefined;
interface FeedPageProps {
  searchParams: Promise<{ tag?: Param; q?: Param; type?: Param; sort?: Param; range?: Param; compose?: Param }>;
}

const one = (value: Param) => typeof value === "string" ? value : undefined;
const pick = <T extends string>(values: readonly T[], value: Param, fallback: T): T => values.includes(one(value) as T) ? one(value) as T : fallback;

export async function generateMetadata({ searchParams }: FeedPageProps): Promise<Metadata> {
  const { tag, q } = await searchParams;
  const query = one(q)?.trim();
  return { title: query ? `Search: ${query}` : one(tag) ? `#${one(tag)}` : "Feed" };
}

export default async function FeedPage({ searchParams }: FeedPageProps) {
  const params = await searchParams;
  const tag = tagSchema.safeParse(one(params.tag) ?? "");
  const filters = {
    type: pick(STREAM_TYPES, params.type, "all"),
    sort: pick(["newest", "popular", "discussed"] as const, params.sort, "newest"),
    range: pick(STREAM_RANGES, params.range, "week"),
    tag: tag.success ? tag.data : null,
    q: (one(params.q) ?? "").trim().slice(0, 100),
  };
  return <HomeFeed key={JSON.stringify(filters)} {...filters} compose={one(params.compose) === "1"} />;
}
