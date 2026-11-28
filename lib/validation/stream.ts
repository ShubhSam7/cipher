import { z } from "zod";
import type { PostDTO } from "@/lib/posts";
import type { PollDTO } from "@/lib/validation/polls";
import type { QuestionDTO } from "@/lib/validation/questions";
import { paginationSchema, tagSchema } from "@/lib/validation/posts";
import { searchSchema } from "@/lib/validation/search";

export const STREAM_TYPES = ["all", "questions", "polls", "trending"] as const;
export const STREAM_SORTS = ["newest", "popular"] as const;
export const STREAM_RANGES = ["day", "week", "month"] as const;
export type StreamType = typeof STREAM_TYPES[number];
export type StreamSort = typeof STREAM_SORTS[number];
export type StreamRange = typeof STREAM_RANGES[number];

export const streamQuerySchema = z.object({
  type: z.enum(STREAM_TYPES).default("all"),
  sort: z.enum(STREAM_SORTS).default("newest"),
  range: z.enum(STREAM_RANGES).default("week"),
  tag: tagSchema.optional(),
  q: searchSchema.optional(),
}).and(paginationSchema);
export type StreamQuery = z.infer<typeof streamQuerySchema>;

export interface StreamQuestion extends QuestionDTO {
  /** The most upvoted answer, shown as a preview under the question. */
  topAnswer: { author: { user_handle: string }; body: string } | null;
}

export type StreamItem =
  | { kind: "post"; id: string; createdAt: string; post: PostDTO }
  | { kind: "question"; id: string; createdAt: string; question: StreamQuestion }
  | { kind: "poll"; id: string; createdAt: string; poll: PollDTO };

export interface StreamResponse {
  items: StreamItem[];
  pagination: { hasMore: boolean; nextCursor: string | null };
}
