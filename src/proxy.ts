import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Paths reachable without a session.
const PUBLIC_PATHS = ["/login", "/robots.txt"];
const PUBLIC_PREFIXES = ["/api/auth/"];

function isPublic(pathname: string): boolean {
  return (
    PUBLIC_PATHS.includes(pathname) ||
    PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}

// Runs before every matched request (Next.js 16 name for the former middleware).
export function proxy(request: NextRequest) {
  // Fast, optimistic check: is there a session cookie at all? Whether the
  // session is valid is checked in the database by requireUser().
  const hasSessionCookie = getSessionCookie(request) !== null;
  const response =
    hasSessionCookie || isPublic(request.nextUrl.pathname)
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/login", request.url));

  // Private family app: never indexed (CLAUDE.md, rule 9).
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  // Every path except Next.js build assets and the favicon.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
