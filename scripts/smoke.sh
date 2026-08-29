#!/usr/bin/env bash
set -euo pipefail

# Smoke verification via curl – requires running dev server (pnpm dev) and a test user
# Usage: ./scripts/smoke.sh [BASE_URL] [SLUG]
BASE_URL="${1:-http://localhost:3000}"
SLUG="${2:-smoke-$(date +%s | tail -c 6)}"
TARGET="https://example.com/landing-smoke"

echo "=== Affiliate Tracker Smoke ==="
echo "BASE_URL: $BASE_URL"
echo "SLUG: $SLUG (will also test upper: ${SLUG^^})"
echo ""

# 1. Check server is up
echo "1. Checking server..."
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/" | grep -q "200\|307" && echo "✓ server up" || echo "⚠ server response unexpected"

# 2. If not logged in, dashboard should redirect to login (proxy gate)
echo ""
echo "2. Proxy gate: GET /dashboard without session → should redirect to /login (307)"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/dashboard")
echo "   Status: $STATUS"
if [ "$STATUS" -eq 307 ] || [ "$STATUS" -eq 308 ]; then
  echo "✓ proxy gate works"
else
  echo "✗ expected 307 got $STATUS"
fi

# 3. Reserved slug check
echo ""
echo "3. Reserved slug: GET /admin → 404"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/admin")
echo "   Status: $STATUS (expected 404)"
[ "$STATUS" -eq 404 ] && echo "✓ reserved blocked" || echo "✗"

echo "   GET /ADMIN (case-insensitive reserved) → 404"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/ADMIN")
echo "   Status: $STATUS"
[ "$STATUS" -eq 404 ] && echo "✓ reserved case-insensitive" || echo "✗"

# 4. Unknown slug → 404
echo ""
echo "4. Unknown slug → 404"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/unknown-${SLUG}")
echo "   Status: $STATUS"
[ "$STATUS" -eq 404 ] && echo "✓ unknown 404" || echo "✗"

# 5. If you have a known slug created via dashboard, test case-insensitive redirect
echo ""
echo "5. Hot path smoke (requires existing link):"
echo "   Create a link via dashboard: slug=$SLUG target=$TARGET"
echo "   Then run:"
echo "     curl -i $BASE_URL/$SLUG"
echo "     curl -i $BASE_URL/${SLUG^^}  # upper should also 302"
echo "   Expected: 302 Location: $TARGET and row in clicks table"
echo ""
echo "   Example (if link exists):"
set +e
curl -i "$BASE_URL/$SLUG" 2>&1 | head -n 20
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/$SLUG")
echo "   Status lower: $STATUS"
STATUS_UPPER=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/${SLUG^^}")
echo "   Status upper: $STATUS_UPPER"
if [ "$STATUS" -eq 302 ] && [ "$STATUS_UPPER" -eq 302 ]; then
  echo "✓ case-insensitive 302"
fi
set -e

echo ""
echo "6. Verify clicks persisted (requires DATABASE_URL):"
if [ -n "${DATABASE_URL:-}" ]; then
  echo "   SELECT * FROM clicks WHERE slug='$SLUG';"
  # Use psql if available, else via node
  if command -v psql >/dev/null 2>&1; then
    psql "$DATABASE_URL" -c "SELECT slug, link_id, timestamp FROM clicks WHERE lower(slug)=lower('$SLUG') ORDER BY timestamp DESC LIMIT 5;" || echo "psql failed"
  else
    echo "   (install psql or use: pnpm tsx scripts/smoke.ts)"
  fi
else
  echo "   DATABASE_URL not set – skip. Run: DATABASE_URL=... pnpm tsx scripts/smoke.ts"
fi

echo ""
echo "7. Dashboard charts:"
echo "   Login and visit $BASE_URL/dashboard and $BASE_URL/dashboard/$SLUG"
echo "   Should show Global Clicks chart with >0 and per-link chart >0"
echo ""
echo "=== End Smoke ==="
