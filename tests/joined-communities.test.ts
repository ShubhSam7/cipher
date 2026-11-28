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
import NavList from "@/components/nav/NavList";

test("joined communities appear in their own section after the main links", () => {
  const html = renderToStaticMarkup(createElement(NavList));
  expect(html.indexOf('class="sidebar-joined"')).toBeGreaterThan(html.indexOf('href="/saved"'));
  expect(html).toMatch(/<h2[^>]*><span>Communities<\/span>/);
  expect(html).toContain('href="/c/photo-club"');
  expect(html).toContain('title="c/Photography" aria-current="page"');
  expect(html).not.toContain('href="/c/chess"');
});
