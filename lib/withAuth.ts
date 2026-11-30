import { NextRequest, NextResponse } from "next/server";
import { routeError } from "@/lib/route";
import { getSession, type Session } from "@/lib/session";

type AuthenticatedHandler = (request: NextRequest, session: Session) => Promise<Response>;

export function withAuth(handler: AuthenticatedHandler) {
  return async (request: NextRequest): Promise<Response> => {
    const session = await getSession(request);
    if (!session.success) {
      return NextResponse.json({ error: session.error || "Unauthorized" }, { status: 401 });
    }
    try { return await handler(request, session); } catch (error) { return routeError(error); }
  };
}

/** Viewer id used for signed-out readers: it matches no user, membership, like or ballot. */
export const GUEST_ID = "guest";

type ViewerHandler = (request: NextRequest, session: Session | null) => Promise<Response>;

/** Like withAuth, but also serves signed-out readers (session is null) for public, read-only data. */
export function withViewer(handler: ViewerHandler) {
  return async (request: NextRequest): Promise<Response> => {
    const session = await getSession(request);
    try { return await handler(request, session.success ? session : null); } catch (error) { return routeError(error); }
  };
}
