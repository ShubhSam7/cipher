import { expect, test, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/c/photo-club" }));
vi.mock("@/lib/hooks/useHydrated", () => ({ useHydrated: () => true }));
vi.mock("@/lib/store/authStore", () => ({ useAuthStore: (selector: (state: unknown) => unknown) => selector({ user: { id: "student" } }) }));
vi.mock("@/lib/hooks/useApi", () => ({ useApi: () => ({ data: { communities: [
  { id: "photo", slug: "photo-club", name: "Photography", isMember: true },
  { id: "chess", slug: "chess", name: "Chess", isMember: false },
] }, error: null, refresh: () => {} }) }));
import { Channels } from "@/components/feed/Sidebar";

test("channels list every community, joined ones first, and mark the current one", () => {
  const html = renderToStaticMarkup(createElement(Channels));
  expect(html.indexOf('href="/c/photo-club"')).toBeLessThan(html.indexOf('href="/c/chess"'));
  expect(html).toContain('href="/feed"');
  expect(html.match(/<a[^>]*href="\/c\/photo-club"[^>]*>/)?.[0]).toContain('aria-current="page"');
  expect(html).toContain('aria-label="joined"');
});
