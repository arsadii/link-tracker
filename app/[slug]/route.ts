import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { clicks, links } from "@/lib/schema";
import { isReservedSlug } from "@/lib/slug";
import { getGeo, parseSocialSource, parseDevice } from "@/lib/enrichment";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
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

  // Enrichment: geo via Vercel headers, social source via utm+referer, device via UA
  const geo = getGeo(request.headers);
  const social = parseSocialSource({
    utmSource: request.nextUrl.searchParams.get("utm_source"),
    utmMedium: request.nextUrl.searchParams.get("utm_medium"),
    utmCampaign: request.nextUrl.searchParams.get("utm_campaign"),
    referer: request.headers.get("referer") ?? request.headers.get("Referer"),
  });
  const device = parseDevice(request.headers.get("user-agent") ?? request.headers.get("User-Agent"));

  await db.insert(clicks).values({
    linkId: link.id,
    slug: link.slug,
    timestamp: new Date(),
    country: geo.country,
    region: geo.region,
    city: geo.city,
    latitude: geo.latitude,
    longitude: geo.longitude,
    referer: social.referer,
    source: social.source,
    utmSource: social.utmSource,
    utmMedium: social.utmMedium,
    utmCampaign: social.utmCampaign,
    deviceType: device.deviceType,
    browser: device.browser,
    browserVersion: device.browserVersion,
    os: device.os,
    osVersion: device.osVersion,
    isBot: device.isBot,
    userAgent: device.userAgent,
  });

  return NextResponse.redirect(link.targetUrl, 302);
}
