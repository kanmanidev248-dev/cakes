import { NextResponse } from "next/server";

// Admin on its own subdomain, e.g. https://admin.callforcake.com
//
// Set ADMIN_HOST (just the host name, e.g. admin.callforcake.com) in Vercel
// and add that domain to the project. Then:
//   - admin.callforcake.com          opens the admin page
//   - /admin on the main site        moves to the admin subdomain
//   - /api/admin/* on the main site  is not available (404), so the admin
//                                    only works on its own address
// The admin subdomain is marked "do not index" for search engines.
// Without ADMIN_HOST nothing changes: the admin page stays at /admin.

export function middleware(request) {
  const adminHost = (process.env.ADMIN_HOST || "").trim().toLowerCase();
  if (!adminHost) return NextResponse.next();

  const url = request.nextUrl;
  const path = url.pathname;
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase();

  if (host === adminHost) {
    let res;
    if (path === "/") {
      const to = url.clone();
      to.pathname = "/admin";
      res = NextResponse.rewrite(to);
    } else {
      res = NextResponse.next();
    }
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  // Main site: the admin lives on its own subdomain
  if (path.startsWith("/api/admin")) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (path === "/admin" || path.startsWith("/admin/")) {
    return NextResponse.redirect(new URL("/", `${url.protocol}//${adminHost}`));
  }
  return NextResponse.next();
}

export const config = {
  // Every page and API route; not Next.js's own build files or images
  matcher: ["/((?!_next/static|_next/image|images/|fonts/).*)"],
};
