import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * First, cheap gate for /editor: no session cookie → sign-in. It only checks that a
 * cookie exists; the real check (session + allow-list) runs in the gated layout and
 * in every editor action via requireOperator() (architecture §5.5).
 */
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/editor/sign-in")) return NextResponse.next();
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/editor/sign-in", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/editor", "/editor/:path*"] };
