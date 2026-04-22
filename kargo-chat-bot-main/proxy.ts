import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow health check
  if (pathname.startsWith("/ping")) {
    return new Response("pong", { status: 200 });
  }

  /**
   * TEMP UNBLOCKER:
   * Allow the app to load and all API routes to work without auth
   * so you can finish the UI + Zendesk + LLM wiring.
   */
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/chat/:id",
    "/api/:path*",
    "/login",
    "/register",
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
