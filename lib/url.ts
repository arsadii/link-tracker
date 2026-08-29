/**
 * TargetUrl validation: must be https: only via new URL() and private IP ranges blocked.
 * Used by Link CRUD (ticket 03) and referenced here for coordination.
 */

function stripBrackets(hostname: string): string {
  const h = hostname.trim();
  if (h.startsWith("[") && h.endsWith("]")) {
    return h.slice(1, -1);
  }
  return h;
}

function isIPv4(hostname: string): boolean {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
}

export function isPrivateIPv4(hostname: string): boolean {
  const h = stripBrackets(hostname);
  if (!isIPv4(h)) return false;
  const parts = h.split(".").map(Number);
  if (parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  // 10.0.0.0/8
  if (a === 10) return true;
  // 127.0.0.0/8 loopback
  if (a === 127) return true;
  // 0.0.0.0/8
  if (a === 0) return true;
  // 169.254.0.0/16 link-local
  if (a === 169 && b === 254) return true;
  // 192.168.0.0/16
  if (a === 192 && b === 168) return true;
  // 172.16.0.0/12 => 172.16-31
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function isPrivateIPv6(hostname: string): boolean {
  const h = stripBrackets(hostname).toLowerCase();
  if (!h.includes(":")) return false;
  // normalize compressed? Check literal strings
  if (h === "::1" || h === "::ffff:127.0.0.1" || h === "::") return true;
  // fc00::/7 unique local addresses: fc00:: - fdff::
  if (h.startsWith("fc") || h.startsWith("fd")) return true;
  // fe80::/10 link-local unicast: fe80:: - febf::
  if (/^fe[89ab][0-9a-f]{0,2}:/.test(h)) return true;
  if (h.startsWith("fe80:")) return true;
  return false;
}

export function isPrivateIP(ip: string): boolean {
  const normalized = stripBrackets(ip.trim()).toLowerCase();
  // Check IPv4
  if (isIPv4(normalized)) {
    return isPrivateIPv4(normalized);
  }
  // Check IPv6 (contains colon)
  if (normalized.includes(":")) {
    return isPrivateIPv6(normalized);
  }
  // Not an IP literal (domain, localhost) => not private IP
  return false;
}

// Keep isPrivateHostname for backward compatibility with earlier ticket 04 code
export function isPrivateHostname(hostname: string): boolean {
  const lower = stripBrackets(hostname).toLowerCase();
  if (lower === "localhost" || lower === "0.0.0.0") return true;
  if (isIPv4(lower) && isPrivateIPv4(lower)) return true;
  if (lower.includes(":") && isPrivateIPv6(lower)) return true;
  // Also handle cases like "::1" without brackets already handled via isPrivateIPv6
  return false;
}

export function isValidTargetUrl(url: string): boolean {
  return validateTargetUrl(url).valid;
}

export function validateTargetUrl(url: string): { valid: boolean; error?: string } {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { valid: false, error: "Invalid URL" };
  }
  if (parsed.protocol !== "https:") {
    return { valid: false, error: "Target URL must use https:" };
  }
  const hostname = parsed.hostname; // may include brackets for IPv6 like "[::1]"
  const stripped = stripBrackets(hostname);
  // Block private IPs (IPv4 and IPv6)
  if (isPrivateIP(stripped)) {
    return { valid: false, error: "Private IP not allowed" };
  }
  // Also block localhost and 0.0.0.0 explicitly (not covered by isPrivateIP for localhost)
  const lowerHost = stripped.toLowerCase();
  if (lowerHost === "localhost" || lowerHost === "0.0.0.0") {
    return { valid: false, error: "Private host not allowed" };
  }
  // Block private hostnames that are IP literals via isPrivateHostname (covers edge)
  if (isPrivateHostname(hostname)) {
    // isPrivateHostname already covers 0.0.0.0 etc, but we already handled
    // For IPv6 bracketed case, isPrivateHostname would detect ::1 etc
    // If it returns true and we haven't already returned, block
    // However isPrivateIP already handles IP literals, so this is redundant but safe
    // We check again to ensure IPv6 bracketed private detection
    // Only block if it's actually private IP (not localhost already handled)
    if (lowerHost.includes(":") || isIPv4(lowerHost)) {
      return { valid: false, error: "Private IP/host not allowed" };
    }
  }
  return { valid: true };
}

export function getTargetUrlError(url: string): string | null {
  const res = validateTargetUrl(url);
  return res.valid ? null : (res.error ?? "Invalid URL");
}
