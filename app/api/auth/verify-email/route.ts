import { NextResponse, type NextRequest } from "next/server";
import { createSession } from "@/lib/session";
import { consumeVerificationToken } from "@/lib/verification";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const user = token ? await consumeVerificationToken(token) : null;

  if (!user) {
    return NextResponse.redirect(new URL("/verify-email?error=invalid", request.url));
  }

  await createSession(user.id);
  return NextResponse.redirect(new URL("/dashboard?verified=1", request.url));
}
