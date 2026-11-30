import type { Metadata } from "next";
import PollDetail from "@/components/polls/PollDetail";

export const metadata: Metadata = { title: "Poll" };

export default async function PollPage({ params }: { params: Promise<{ id: string }> }) {
  return <PollDetail id={(await params).id} />;
}
