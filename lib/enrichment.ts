/**
 * Enrichment helpers for Click analytics.
 * Pure functions + thin request parser. No DB access.
 */

export type GeoInfo = {
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: string | null;
  longitude: string | null;
};

export type SocialInfo = {
  source: string; // enum: instagram|tiktok|facebook|x|youtube|linkedin|whatsapp|telegram|direct|other
  referer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
};

export type DeviceInfo = {
  deviceType: string; // mobile|desktop|tablet|bot
  browser: string; // chrome|firefox|safari|edge|opera|samsung|other
  browserVersion: string | null;
  os: string | null;
  osVersion: string | null;
  isBot: boolean;
  userAgent: string | null;
};

const UTM_SOURCE_MAP: Record<string, string> = {
  instagram: "instagram",
  ig: "instagram",
  insta: "instagram",
  tiktok: "tiktok",
  tt: "tiktok",
  facebook: "facebook",
  fb: "facebook",
  "fb.com": "facebook",
  x: "x",
  twitter: "x",
  tw: "x",
  youtube: "youtube",
  yt: "youtube",
  linkedin: "linkedin",
  li: "linkedin",
  whatsapp: "whatsapp",
  wa: "whatsapp",
  "wa.me": "whatsapp",
  telegram: "telegram",
  tg: "telegram",
  "t.me": "telegram",
};

const HOST_SOURCE_MAP: Array<{ test: RegExp; source: string }> = [
  { test: /(^|\.)instagram\.com$/i, source: "instagram" },
  { test: /(^|\.)tiktok\.com$/i, source: "tiktok" },
  { test: /(^|\.)facebook\.com$/i, source: "facebook" },
  { test: /(^|\.)fb\.com$/i, source: "facebook" },
  { test: /(^|\.)x\.com$/i, source: "x" },
  { test: /(^|\.)twitter\.com$/i, source: "x" },
  { test: /(^|\.)t\.co$/i, source: "x" },
  { test: /(^|\.)youtube\.com$/i, source: "youtube" },
  { test: /(^|\.)youtu\.be$/i, source: "youtube" },
  { test: /(^|\.)linkedin\.com$/i, source: "linkedin" },
  { test: /(^|\.)wa\.me$/i, source: "whatsapp" },
  { test: /(^|\.)whatsapp\.com$/i, source: "whatsapp" },
  { test: /(^|\.)whatsapp\.co$/i, source: "whatsapp" },
  { test: /(^|\.)api\.whatsapp\.com$/i, source: "whatsapp" },
  { test: /(^|\.)web\.whatsapp\.com$/i, source: "whatsapp" },
  { test: /(^|\.)t\.me$/i, source: "telegram" },
  { test: /(^|\.)telegram\.me$/i, source: "telegram" },
  { test: /(^|\.)telegram\.org$/i, source: "telegram" },
];

/**
 * Parse geo from Vercel headers. All nullable, NULL = unknown.
 * Vercel sends city URL-encoded (e.g. "Jakarta%20Selatan").
 */
export function getGeo(headers: Headers | Record<string, string | null | undefined>): GeoInfo {
  const get = (key: string): string | null => {
    if (headers instanceof Headers) {
      const v = headers.get(key);
      return v && v.trim() !== "" ? v.trim() : null;
    }
    const v = (headers as Record<string, string | null | undefined>)[key];
    if (v == null) return null;
    const s = String(v).trim();
    return s !== "" ? s : null;
  };

  // Vercel header names are lowercase with dash
  const rawCountry = get("x-vercel-ip-country") ?? get("x-vercel-ip-country".toLowerCase());
  const rawRegion = get("x-vercel-ip-country-region") ?? get("x-vercel-ip-country-region".toLowerCase());
  const rawCity = get("x-vercel-ip-city");
  const rawLat = get("x-vercel-ip-latitude");
  const rawLng = get("x-vercel-ip-longitude");

  let city: string | null = null;
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity);
    } catch {
      city = rawCity;
    }
    if (city.trim() === "") city = null;
  }

  return {
    country: rawCountry,
    region: rawRegion,
    city,
    latitude: rawLat,
    longitude: rawLng,
  };
}

/**
 * Normalize utm_source to canonical source enum.
 */
export function normalizeUtmSource(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const key = String(raw).trim().toLowerCase();
  if (key === "") return null;
  return UTM_SOURCE_MAP[key] ?? null;
}

/**
 * Map referer host to source enum. Returns null if not a known social host.
 */
export function mapRefererToSource(referer: string | null | undefined): string | null {
  if (!referer) return null;
  let host: string;
  try {
    const url = new URL(referer);
    host = url.hostname.toLowerCase();
  } catch {
    // Try to extract host via regex if not valid URL
    const m = String(referer).match(/^(?:https?:\/\/)?([^/]+)/i);
    if (!m) return null;
    host = m[1].toLowerCase();
  }
  // Strip port
  host = host.split(":")[0];
  for (const { test, source } of HOST_SOURCE_MAP) {
    if (test.test(host)) return source;
  }
  return null;
}

/**
 * Parse social source with priority: utm_source (normalized) > referer host mapping > other/direct
 */
export function parseSocialSource(params: {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  referer?: string | null;
}): SocialInfo {
  const rawUtmSource = params.utmSource?.trim() ?? null;
  const utmSource = rawUtmSource && rawUtmSource !== "" ? rawUtmSource : null;
  const utmMedium = params.utmMedium?.trim() ? params.utmMedium.trim() : null;
  const utmCampaign = params.utmCampaign?.trim() ? params.utmCampaign.trim() : null;
  const referer = params.referer?.trim() ? params.referer.trim() : null;

  const normalizedFromUtm = normalizeUtmSource(utmSource);
  if (normalizedFromUtm) {
    return {
      source: normalizedFromUtm,
      referer,
      utmSource,
      utmMedium,
      utmCampaign,
    };
  }

  // If utm_source present but not in map, treat as 'other' (still preserve utmSource)
  if (utmSource) {
    return {
      source: "other",
      referer,
      utmSource,
      utmMedium,
      utmCampaign,
    };
  }

  const fromReferer = mapRefererToSource(referer);
  if (fromReferer) {
    return {
      source: fromReferer,
      referer,
      utmSource: null,
      utmMedium,
      utmCampaign,
    };
  }

  if (referer) {
    return {
      source: "other",
      referer,
      utmSource: null,
      utmMedium,
      utmCampaign,
    };
  }

  return {
    source: "direct",
    referer: null,
    utmSource: null,
    utmMedium,
    utmCampaign,
  };
}

const BOT_REGEX = /bot|crawler|spider|crawling|slurp|mediapartners|baidu|yandex|sogou|exabot|facebot|ia_archiver|ahrefs|semrush|dotbot|mj12bot|rogerbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|slackbot|vkshare|w3c_validator|whatsapp/i;

/**
 * Parse device/browser from User-Agent. Minimal taxonomy Q3 A.
 * Returns desktop/other/false when UA empty or parse fails.
 */
export function parseDevice(userAgent: string | null | undefined): DeviceInfo {
  const raw = userAgent ? String(userAgent).trim() : "";
  const truncated = raw ? raw.slice(0, 500) : null;

  if (!raw) {
    return {
      deviceType: "desktop",
      browser: "other",
      browserVersion: null,
      os: null,
      osVersion: null,
      isBot: false,
      userAgent: truncated,
    };
  }

  if (BOT_REGEX.test(raw)) {
    return {
      deviceType: "bot",
      browser: "other",
      browserVersion: null,
      os: null,
      osVersion: null,
      isBot: true,
      userAgent: truncated,
    };
  }

  // Lazy import to avoid top-level cost; also handle missing dep gracefully
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { UAParser } = require("ua-parser-js");
    const parser = new UAParser(raw);
    const result = parser.getResult();

    // Device
    const deviceTypeRaw = result.device?.type as string | undefined;
    let deviceType: string;
    if (deviceTypeRaw === "mobile") deviceType = "mobile";
    else if (deviceTypeRaw === "tablet") deviceType = "tablet";
    else if (deviceTypeRaw === "wearable" || deviceTypeRaw === "console" || deviceTypeRaw === "smarttv" || deviceTypeRaw === "embedded") deviceType = "desktop";
    else deviceType = "desktop";

    // Browser
    const browserName = (result.browser?.name ?? "").toLowerCase();
    let browser = "other";
    if (browserName.includes("edge") || browserName === "edge") browser = "edge";
    else if (browserName.includes("samsung") ) browser = "samsung";
    else if (browserName.includes("opera") || browserName.includes("opr")) browser = "opera";
    else if (browserName.includes("chrome") && !browserName.includes("chromium")) browser = "chrome";
    else if (browserName.includes("firefox") || browserName.includes("fxios")) browser = "firefox";
    else if (browserName.includes("safari") && !browserName.includes("chrome")) browser = "safari";

    // OS
    const osName = result.os?.name ?? null;
    const osVersion = result.os?.version ?? null;
    const browserVersion = result.browser?.version ?? null;

    return {
      deviceType,
      browser,
      browserVersion,
      os: osName,
      osVersion,
      isBot: false,
      userAgent: truncated,
    };
  } catch {
    return {
      deviceType: "desktop",
      browser: "other",
      browserVersion: null,
      os: null,
      osVersion: null,
      isBot: false,
      userAgent: truncated,
    };
  }
}

/**
 * Helper to extract enrichment from a NextRequest.
 * Pure wrapper for route handler seam.
 */
export function getEnrichmentFromRequest(request: {
  headers: Headers;
  nextUrl: { searchParams: URLSearchParams };
}): GeoInfo & SocialInfo & DeviceInfo {
  const geo = getGeo(request.headers);
  const referer = request.headers.get("referer") ?? request.headers.get("Referer");
  const social = parseSocialSource({
    utmSource: request.nextUrl.searchParams.get("utm_source"),
    utmMedium: request.nextUrl.searchParams.get("utm_medium"),
    utmCampaign: request.nextUrl.searchParams.get("utm_campaign"),
    referer,
  });
  const ua = request.headers.get("user-agent") ?? request.headers.get("User-Agent");
  const device = parseDevice(ua);

  return {
    ...geo,
    ...social,
    ...device,
  };
}
