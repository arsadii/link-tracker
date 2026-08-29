/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import { isValidTargetUrl, isPrivateIP } from "./url";

describe("lib/url https + private IP block", () => {
  describe("isValidTargetUrl", () => {
    it("accepts https valid public URLs", () => {
      expect(isValidTargetUrl("https://example.com")).toBe(true);
      expect(isValidTargetUrl("https://example.com/path?query=1")).toBe(true);
      expect(isValidTargetUrl("https://sub.domain.co.uk/path")).toBe(true);
      expect(isValidTargetUrl("https://example.com:443/path")).toBe(true);
      expect(isValidTargetUrl("https://8.8.8.8")).toBe(true);
      expect(isValidTargetUrl("https://1.1.1.1/path")).toBe(true);
      expect(isValidTargetUrl("https://93.184.216.34")).toBe(true);
    });

    it("rejects http (only https allowed)", () => {
      expect(isValidTargetUrl("http://example.com")).toBe(false);
      expect(isValidTargetUrl("http://example.com/path")).toBe(false);
    });

    it("rejects non-https protocols", () => {
      expect(isValidTargetUrl("ftp://example.com")).toBe(false);
      expect(isValidTargetUrl("mailto:test@example.com")).toBe(false);
      expect(isValidTargetUrl("javascript:alert(1)")).toBe(false);
    });

    it("rejects malformed URLs", () => {
      expect(isValidTargetUrl("not-a-url")).toBe(false);
      expect(isValidTargetUrl("example.com")).toBe(false);
      expect(isValidTargetUrl("")).toBe(false);
      expect(isValidTargetUrl("https://")).toBe(false);
    });

    it("rejects private IPv4 10/8", () => {
      expect(isValidTargetUrl("https://10.0.0.1")).toBe(false);
      expect(isValidTargetUrl("https://10.255.255.255/path")).toBe(false);
      expect(isValidTargetUrl("https://10.1.2.3:8080")).toBe(false);
    });

    it("rejects private IPv4 172.16/12", () => {
      expect(isValidTargetUrl("https://172.16.0.1")).toBe(false);
      expect(isValidTargetUrl("https://172.31.255.255")).toBe(false);
      expect(isValidTargetUrl("https://172.20.5.4")).toBe(false);
      // 172.32 should be public -> allowed
      expect(isValidTargetUrl("https://172.32.0.1")).toBe(true);
      expect(isValidTargetUrl("https://172.15.0.1")).toBe(true);
    });

    it("rejects private IPv4 192.168/16", () => {
      expect(isValidTargetUrl("https://192.168.1.1")).toBe(false);
      expect(isValidTargetUrl("https://192.168.0.1/path")).toBe(false);
    });

    it("rejects loopback 127/8 and 0.0.0.0", () => {
      expect(isValidTargetUrl("https://127.0.0.1")).toBe(false);
      expect(isValidTargetUrl("https://127.1.2.3")).toBe(false);
      expect(isValidTargetUrl("https://0.0.0.0")).toBe(false);
      expect(isValidTargetUrl("https://0.0.0.0:3000")).toBe(false);
    });

    it("rejects IPv6 private ::1, fc00::/7, fe80::/10", () => {
      expect(isValidTargetUrl("https://[::1]")).toBe(false);
      expect(isValidTargetUrl("https://[::1]/path")).toBe(false);
      expect(isValidTargetUrl("https://[fc00::1]")).toBe(false);
      expect(isValidTargetUrl("https://[fd00::1]")).toBe(false);
      expect(isValidTargetUrl("https://[fe80::1]")).toBe(false);
      expect(isValidTargetUrl("https://[fe80:0:0:0:0:0:0:1]")).toBe(false);
      // public IPv6 should pass
      expect(isValidTargetUrl("https://[2606:4700:4700::1111]")).toBe(true);
      expect(isValidTargetUrl("https://[2001:4860:4860::8888]")).toBe(true);
    });

    it("allows domains that look like private but are not literal IP", () => {
      // hostname is domain, not IP literal, so allowed even if name contains numbers
      expect(isValidTargetUrl("https://10.example.com")).toBe(true);
      expect(isValidTargetUrl("https://192-168-1-1.example.com")).toBe(true);
    });
  });

  describe("isPrivateIP", () => {
    it("detects private IPv4", () => {
      expect(isPrivateIP("10.0.0.1")).toBe(true);
      expect(isPrivateIP("192.168.1.1")).toBe(true);
      expect(isPrivateIP("172.16.5.4")).toBe(true);
      expect(isPrivateIP("127.0.0.1")).toBe(true);
      expect(isPrivateIP("0.0.0.0")).toBe(true);
    });

    it("allows public IPv4", () => {
      expect(isPrivateIP("8.8.8.8")).toBe(false);
      expect(isPrivateIP("1.1.1.1")).toBe(false);
      expect(isPrivateIP("172.32.0.1")).toBe(false);
    });

    it("detects private IPv6", () => {
      expect(isPrivateIP("::1")).toBe(true);
      expect(isPrivateIP("fc00::1")).toBe(true);
      expect(isPrivateIP("fdff:ffff::1")).toBe(true);
      expect(isPrivateIP("fe80::1")).toBe(true);
    });

    it("allows public IPv6", () => {
      expect(isPrivateIP("2001:db8::1")).toBe(false);
      expect(isPrivateIP("2606:4700::1")).toBe(false);
    });

    it("returns false for domains", () => {
      expect(isPrivateIP("example.com")).toBe(false);
      expect(isPrivateIP("localhost")).toBe(false);
    });
  });
});
