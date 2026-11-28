import { cache } from "react";
import { findPostForViewer } from "@/lib/feed";

// Cached per request so generateMetadata and the page share one lookup.
export const getPostById = cache((id: string, userId: string) => findPostForViewer(id, userId));
