import type { Metadata } from "next";
import SavedList from "@/components/feed/SavedList";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return <SavedList />;
}
