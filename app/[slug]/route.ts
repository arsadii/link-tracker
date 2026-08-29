import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { clicks, links } from "@/lib/schema";
import { isReservedSlug } from "@/lib/slug";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  if (isReservedSlug(slug)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rows = await db
    .select()
    .from(links)
    .where(sql`lower(${links.slug}) = lower(${slug})`)
    .limit(1);

  const link = rows[0] as typeof links.$inferSelect | undefined;

  if (!link) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db.insert(clicks).values({
    linkId: link.id,
    slug: link.slug,
    timestamp: new Date(),
  });

  return NextResponse.redirect(link.targetUrl, 302);
}
