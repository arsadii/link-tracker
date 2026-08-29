/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import proxy, { config } from "./proxy";

function makeRequest(pathname: string, session?: string) {
  const url = `http://localhost:3000${pathname}`;
  const req = new NextRequest(url);
  if (session) {
    // NextRequest cookies is read via request.cookies.get
    req.cookies.set("session", session);
  }
  return req;
}

describe("proxy optimistic gate", () => {
  it("redirects unauth /dashboard to /login", () => {
    const req = makeRequest("/dashboard");
    const res = proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
  });

  it("redirects unauth /dashboard/anything to /login", () => {
    const req = makeRequest("/dashboard/links");
    const res = proxy(req);
    expect(res.status).toBe(307);
  });

  it("allows auth /dashboard to pass through (no redirect)", () => {
    const req = makeRequest("/dashboard", "valid-session-token");
    const res = proxy(req);
    // When auth, proxy returns NextResponse.next() => status 200
    expect(res.status).toBe(200);
  });

  it("allows /login without session", () => {
    const req = makeRequest("/login");
    const res = proxy(req);
    expect(res.status).toBe(200);
  });

  it("allows /signup without session", () => {
    const req = makeRequest("/signup");
    const res = proxy(req);
    expect(res.status).toBe(200);
  });

  it("allows / without session", () => {
    const req = makeRequest("/");
    const res = proxy(req);
    expect(res.status).toBe(200);
  });

  it("has correct matcher excluding api, _next, favicon etc", () => {
    expect(config.matcher).toEqual(
      expect.arrayContaining([
        expect.stringContaining("api"),
      ]),
    );
    const matcher = config.matcher[0];
    expect(matcher).toContain("_next/static");
    expect(matcher).toContain("_next/image");
    expect(matcher).toContain("favicon.ico");
  });
});
