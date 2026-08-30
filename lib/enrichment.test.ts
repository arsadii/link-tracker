/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import {
  getGeo,
  normalizeUtmSource,
  mapRefererToSource,
  parseSocialSource,
  parseDevice,
} from "./enrichment";

describe("lib/enrichment", () => {
  describe("getGeo", () => {
    it("reads Vercel headers", () => {
      const headers = new Headers({
        "x-vercel-ip-country": "ID",
        "x-vercel-ip-country-region": "JK",
        "x-vercel-ip-city": "Jakarta",
        "x-vercel-ip-latitude": "-6.2088",
        "x-vercel-ip-longitude": "106.8456",
      });
      expect(getGeo(headers)).toEqual({
        country: "ID",
        region: "JK",
        city: "Jakarta",
        latitude: "-6.2088",
        longitude: "106.8456",
      });
    });

    it("decodes URL-encoded city", () => {
      const headers = new Headers({
        "x-vercel-ip-city": "Jakarta%20Selatan",
      });
      expect(getGeo(headers).city).toBe("Jakarta Selatan");
    });

    it("returns null when headers missing (local dev)", () => {
      const headers = new Headers();
      expect(getGeo(headers)).toEqual({
        country: null,
        region: null,
        city: null,
        latitude: null,
        longitude: null,
      });
    });

    it("works with plain object headers", () => {
      expect(
        getGeo({
          "x-vercel-ip-country": "US",
          "x-vercel-ip-city": "New%20York",
        }),
      ).toEqual({
        country: "US",
        region: null,
        city: "New York",
        latitude: null,
        longitude: null,
      });
    });
  });

  describe("normalizeUtmSource", () => {
    it("normalizes ig/insta variants", () => {
      expect(normalizeUtmSource("ig")).toBe("instagram");
      expect(normalizeUtmSource("insta")).toBe("instagram");
      expect(normalizeUtmSource("Instagram")).toBe("instagram");
    });
    it("normalizes fb/tt/twitter", () => {
      expect(normalizeUtmSource("fb")).toBe("facebook");
      expect(normalizeUtmSource("TT")).toBe("tiktok");
      expect(normalizeUtmSource("twitter")).toBe("x");
      expect(normalizeUtmSource("x")).toBe("x");
    });
    it("returns null for unknown or empty", () => {
      expect(normalizeUtmSource("unknown123")).toBe(null);
      expect(normalizeUtmSource("")).toBe(null);
      expect(normalizeUtmSource(null)).toBe(null);
    });
  });

  describe("mapRefererToSource", () => {
    it("maps instagram/tiktok/facebook/x", () => {
      expect(mapRefererToSource("https://www.instagram.com/p/123")).toBe("instagram");
      expect(mapRefererToSource("https://tiktok.com/@user/video/123")).toBe("tiktok");
      expect(mapRefererToSource("https://facebook.com/story")).toBe("facebook");
      expect(mapRefererToSource("https://x.com/user/status/123")).toBe("x");
      expect(mapRefererToSource("https://twitter.com/user/status/123")).toBe("x");
    });
    it("maps youtube/whatsapp/telegram", () => {
      expect(mapRefererToSource("https://youtube.com/watch?v=abc")).toBe("youtube");
      expect(mapRefererToSource("https://youtu.be/abc")).toBe("youtube");
      expect(mapRefererToSource("https://wa.me/123")).toBe("whatsapp");
      expect(mapRefererToSource("https://t.me/channel")).toBe("telegram");
    });
    it("is case-insensitive and handles subdomains", () => {
      expect(mapRefererToSource("https://M.FACEBOOK.COM/")).toBe("facebook");
      expect(mapRefererToSource("https://m.tiktok.com/")).toBe("tiktok");
    });
    it("returns null for unknown or direct", () => {
      expect(mapRefererToSource("https://example.com/page")).toBe(null);
      expect(mapRefererToSource(null)).toBe(null);
      expect(mapRefererToSource("")).toBe(null);
    });
  });

  describe("parseSocialSource", () => {
    it("utm_source overrides referer", () => {
      const res = parseSocialSource({
        utmSource: "instagram",
        referer: "https://tiktok.com/@user",
      });
      expect(res.source).toBe("instagram");
      expect(res.utmSource).toBe("instagram");
      expect(res.referer).toBe("https://tiktok.com/@user");
    });
    it("normalizes ig -> instagram via utm", () => {
      expect(parseSocialSource({ utmSource: "ig" }).source).toBe("instagram");
      expect(parseSocialSource({ utmSource: "FB" }).source).toBe("facebook");
    });
    it("unknown utm_source -> other", () => {
      expect(parseSocialSource({ utmSource: "newsletter" }).source).toBe("other");
      expect(parseSocialSource({ utmSource: "newsletter" }).utmSource).toBe("newsletter");
    });
    it("falls back to referer when utm missing", () => {
      expect(parseSocialSource({ referer: "https://instagram.com/p/1" }).source).toBe("instagram");
      expect(parseSocialSource({ referer: "https://example.com" }).source).toBe("other");
    });
    it("both missing -> direct", () => {
      expect(parseSocialSource({}).source).toBe("direct");
      expect(parseSocialSource({ referer: null, utmSource: null }).source).toBe("direct");
    });
    it("preserves utmMedium/campaign", () => {
      const res = parseSocialSource({ utmSource: "tiktok", utmMedium: "social", utmCampaign: "summer" });
      expect(res.utmMedium).toBe("social");
      expect(res.utmCampaign).toBe("summer");
    });
  });

  describe("parseDevice", () => {
    it("parses mobile iphone safari", () => {
      const ua =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
      const res = parseDevice(ua);
      expect(res.deviceType).toBe("mobile");
      expect(res.browser).toBe("safari");
      expect(res.isBot).toBe(false);
      expect(res.userAgent).toBe(ua.slice(0, 500));
    });
    it("parses desktop chrome", () => {
      const ua =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
      const res = parseDevice(ua);
      expect(res.deviceType).toBe("desktop");
      expect(res.browser).toBe("chrome");
      expect(res.isBot).toBe(false);
    });
    it("parses android firefox", () => {
      const ua =
        "Mozilla/5.0 (Android 14; Mobile; rv:128.0) Gecko/128.0 Firefox/128.0";
      const res = parseDevice(ua);
      expect(res.deviceType).toBe("mobile");
      expect(res.browser).toBe("firefox");
    });
    it("detects bot", () => {
      const ua = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
      const res = parseDevice(ua);
      expect(res.deviceType).toBe("bot");
      expect(res.isBot).toBe(true);
      expect(res.browser).toBe("other");
    });
    it("empty UA -> desktop other", () => {
      expect(parseDevice(null)).toMatchObject({ deviceType: "desktop", browser: "other", isBot: false });
      expect(parseDevice("")).toMatchObject({ deviceType: "desktop", browser: "other" });
    });
    it("truncates long UA to 500", () => {
      const long = "a".repeat(1000);
      expect(parseDevice(long).userAgent?.length).toBe(500);
    });
    it("parses tablet", () => {
      const ua =
        "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
      const res = parseDevice(ua);
      // ua-parser may return tablet for iPad; accept mobile or tablet as valid, but not desktop/bot
      expect(["mobile", "tablet"]).toContain(res.deviceType);
    });
  });
});
