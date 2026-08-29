import { NextResponse, type NextRequest } from "next/server";

export default function proxy(request: NextRequest) {
  const session = request.cookies.get("session")?.value;
  const isAuth = !!session;
  const pathname = request.nextUrl.pathname;

  const isDashboard = pathname.startsWith("/dashboard");

  if (isDashboard && !isAuth) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
