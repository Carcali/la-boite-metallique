import { NextResponse } from "next/server";

// Runs before every matched request (Next.js 16 name for the former middleware).
// The auth redirect to /login will be added here with the authentication step.
export function proxy() {
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  // Every path except Next.js build assets and the favicon.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
