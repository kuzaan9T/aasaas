import { type NextRequest, NextResponse } from "next/server";

/** Tells our pages their own address, which Next.js does not do. The login page uses it to lead the founder back. */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const { pathname, searchParams } = request.nextUrl;
  const query = new URLSearchParams(searchParams);
  query.delete("_rsc"); // added by Next.js itself
  headers.set("x-page", pathname + (query.size > 0 ? `?${query}` : ""));
  return NextResponse.next({ request: { headers } });
}

/** Only pages that need a login. */
export const config = { matcher: ["/start", "/workspaces/:path*", "/w/:path*", "/account/:path*", "/welcome"] };
