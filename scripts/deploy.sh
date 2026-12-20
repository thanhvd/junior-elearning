#!/usr/bin/env bash
# Build and publish Little Explorer to the static host (see deploy/README.md).
#
#   scripts/deploy.sh                 build, sync dist/ -> deploy/www/, start container
#   scripts/deploy.sh --check [url]   check the live site (default: the container)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE="$ROOT/deploy/docker-compose.yml"
CONTAINER=little-explorer

container_url() {
  local ip
  ip="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' "$CONTAINER" | awk '{print $1}')"
  [ -n "$ip" ] || { echo "Container $CONTAINER is not running." >&2; exit 1; }
  echo "http://$ip"
}

check() {
  local base="${1:-$(container_url)}" fails=0
  base="${base%/}"
  pass() { echo "PASS  $1"; }
  fail() { echo "FAIL  $1"; fails=$((fails + 1)); }
  status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
  headers() { curl -s -D - -o /dev/null "$@" | tr -d '\r'; }

  local h
  h="$(headers "$base/")"
  grep -q '^HTTP/[0-9.]* 200' <<<"$h" && pass "home page is 200" || fail "home page is 200"
  grep -qi '^cache-control: no-cache' <<<"$h" && pass "home page is no-cache" || fail "home page is no-cache"
  grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" && pass "home page has X-Robots-Tag" || fail "home page has X-Robots-Tag"
  grep -qi '^permissions-policy: microphone=(self), camera=(), geolocation=()' <<<"$h" \
    && pass "home page has Permissions-Policy microphone=(self), no camera or location" || fail "home page has Permissions-Policy microphone=(self), no camera or location"

  local home
  home="$(curl -s "$base/")"
  grep -q "http-equiv=\"Content-Security-Policy\" content=\"[^\"]*script-src 'self';" <<<"$home" \
    && pass "home page has a Content-Security-Policy with script-src 'self'" || fail "home page has a Content-Security-Policy with script-src 'self'"

  local js
  js="$(grep -o '/assets/[^"]*\.js' <<<"$home" | head -1)"
  if [ -n "$js" ]; then
    h="$(headers "$base$js")"
    grep -qi '^cache-control:.*max-age=31536000.*immutable' <<<"$h" && pass "$js is immutable" || fail "$js is immutable"
  else
    fail "home page links a /assets/*.js file"
  fi

  local mp3
  for mp3 in discovery-garden/track-07.mp3 mock-test-1/task-1.mp3; do
    h="$(headers -H 'Range: bytes=100000-' "$base/content/$mp3")"
    grep -q '^HTTP/[0-9.]* 206' <<<"$h" && grep -qi '^content-type: audio/mpeg' <<<"$h" \
      && pass "$mp3 range request is 206 audio/mpeg" || fail "$mp3 range request is 206 audio/mpeg"
  done
  grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" && pass "content has X-Robots-Tag" || fail "content has X-Robots-Tag"

  # Offline (PWA) files: never cached long, right types, shared headers.
  h="$(headers "$base/sw.js")"
  grep -q '^HTTP/[0-9.]* 200' <<<"$h" && grep -qi '^cache-control: no-cache' <<<"$h" && pass "sw.js is 200 and no-cache" || fail "sw.js is 200 and no-cache"
  grep -qiE '^content-type: (application|text)/javascript' <<<"$h" && pass "sw.js is JavaScript" || fail "sw.js is JavaScript"
  grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" && pass "sw.js has X-Robots-Tag" || fail "sw.js has X-Robots-Tag"
  h="$(headers "$base/asset-manifest.json")"
  grep -q '^HTTP/[0-9.]* 200' <<<"$h" && grep -qi '^cache-control: no-cache' <<<"$h" && pass "asset-manifest.json is 200 and no-cache" || fail "asset-manifest.json is 200 and no-cache"
  grep -qi '^content-type: application/json' <<<"$h" && pass "asset-manifest.json is application/json" || fail "asset-manifest.json is application/json"
  grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" && pass "asset-manifest.json has X-Robots-Tag" || fail "asset-manifest.json has X-Robots-Tag"
  local list
  list="$(curl -s "$base/asset-manifest.json")" # not piped into grep -q: with pipefail, curl's SIGPIPE would fail the check
  grep -q '"/content/mock-test-1/task-1.mp3"' <<<"$list" \
    && pass "asset-manifest.json lists the recordings" || fail "asset-manifest.json lists the recordings"
  # Speaking Coach model pack (p6-model-spike): listed apart from the shell, served with long caching and the right types.
  grep -q '"/models/' <<<"$(node -e 'const m = JSON.parse(require("fs").readFileSync(0, "utf8")); console.log(m.shell.map((e) => e.url).join("\n"))' <<<"$list")" \
    && fail "asset-manifest.json keeps the model pack out of the shell" || pass "asset-manifest.json keeps the model pack out of the shell"
  local ext want url size
  for ext in onnx wasm mjs; do
    case "$ext" in onnx) want='application/octet-stream' ;; wasm) want='application/wasm' ;; mjs) want='(text|application)/javascript' ;; esac
    read -r url size <<<"$(node -e 'const m = JSON.parse(require("fs").readFileSync(0, "utf8")); const e = (m.speaking || []).find((e) => e.url.endsWith("." + process.argv[1])); console.log(e ? e.url + " " + e.size : "")' "$ext" <<<"$list")"
    if [ -z "$url" ]; then fail "asset-manifest.json lists a .$ext model file"; continue; fi
    h="$(headers -I "$base$url")"
    grep -q '^HTTP/[0-9.]* 200' <<<"$h" && grep -qiE "^content-type: $want" <<<"$h" && grep -qi "^content-length: $size\$" <<<"$h" \
      && grep -qi '^cache-control:.*max-age=31536000.*immutable' <<<"$h" && grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" \
      && pass "$url is 200, $want, $size bytes, immutable, noindex" || fail "$url is 200, $want, $size bytes, immutable, noindex"
  done
  # Speaking Coach worker chunk (p6-local-inference D5): listed in the speaking group, immutable, with the worker's own CSP.
  url="$(node -e 'const m = JSON.parse(require("fs").readFileSync(0, "utf8")); const e = (m.speaking || []).find((e) => e.url.startsWith("/assets/speaking/") && e.url.endsWith(".js")); console.log(e ? e.url : "")' <<<"$list")"
  if [ -z "$url" ]; then
    fail "asset-manifest.json lists the Coach worker chunk in the speaking group"
  else
    pass "asset-manifest.json lists the Coach worker chunk in the speaking group"
    h="$(headers "$base$url")"
    grep -q '^HTTP/[0-9.]* 200' <<<"$h" && grep -qi '^cache-control:.*max-age=31536000.*immutable' <<<"$h" \
      && grep -qi "^content-security-policy: .*script-src 'self' 'wasm-unsafe-eval'" <<<"$h" && grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" \
      && pass "$url is 200, immutable, CSP with 'wasm-unsafe-eval', noindex" || fail "$url is 200, immutable, CSP with 'wasm-unsafe-eval', noindex"
  fi
  h="$(headers "$base/manifest.webmanifest")"
  grep -q '^HTTP/[0-9.]* 200' <<<"$h" && grep -qi '^cache-control: no-cache' <<<"$h" && pass "manifest.webmanifest is 200 and no-cache" || fail "manifest.webmanifest is 200 and no-cache"
  grep -qi '^content-type: application/manifest+json' <<<"$h" && pass "manifest.webmanifest is application/manifest+json" || fail "manifest.webmanifest is application/manifest+json"
  grep -qi '^x-robots-tag: noindex, nofollow' <<<"$h" && pass "manifest.webmanifest has X-Robots-Tag" || fail "manifest.webmanifest has X-Robots-Tag"

  local robots
  robots="$(curl -s "$base/robots.txt")"
  grep -q '^User-agent: \*' <<<"$robots" && grep -q '^Disallow: /$' <<<"$robots" \
    && pass "robots.txt disallows all" || fail "robots.txt disallows all"

  local p
  for p in /docs/PLAN.md /src/main.tsx /.git/config /no-such-page; do
    [ "$(status "$base$p")" = 404 ] && pass "$p is 404" || fail "$p is 404"
  done

  if [[ "$base" == https://* ]]; then
    local http="http://${base#https://}"
    h="$(headers "$http/")"
    grep -qE '^HTTP/[0-9.]* 30[18]' <<<"$h" && grep -qi '^location: https://' <<<"$h" \
      && pass "http redirects to https" || fail "http redirects to https"
  fi

  echo
  if [ "$fails" -eq 0 ]; then echo "All checks passed."; else echo "$fails check(s) failed."; exit 1; fi
}

if [ "${1:-}" = "--check" ]; then
  check "${2:-}"
  exit 0
fi

# Only the checkout the running container serves may publish; otherwise two
# checkouts would fight over the container. No container yet = first deploy.
served="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' "$CONTAINER" 2>/dev/null || true)"
if [ -n "$served" ] && [ "$served" != "$ROOT/deploy" ]; then
  echo "Refusing to deploy from $ROOT." >&2
  echo "The site is served from ${served%/deploy}. Deploy there (scripts/auto-deploy.sh) or push to main." >&2
  exit 1
fi

cd "$ROOT"
# VITE_COACH=1 builds the Speaking Coach in whatever src/speaking/policy.json says: a test switch, never for the family
# site (p6-inventory-compat D4). Vite reads it from the environment and from .env files.
if [ -n "${VITE_COACH:-}" ] || grep -qs '^VITE_COACH' .env .env.local .env.production .env.production.local; then
  echo "Refusing to deploy: VITE_COACH is set. Unset it (and remove it from .env files); the flag lives in src/speaking/policy.json." >&2
  exit 1
fi
npm run build
mkdir -p deploy/www
# New files land first; old ones are removed only at the end.
rsync -a --delete-delay dist/ deploy/www/
docker compose -f "$COMPOSE" up -d
# compose up does not notice a changed nginx config: git replaces the file, and a bind-mounted file keeps the old one
# until the container starts again. Restart only when the config inside differs.
for f in nginx.conf:/etc/nginx/conf.d/default.conf headers.conf:/etc/nginx/snippets/headers.conf; do
  docker exec "$CONTAINER" cat "${f#*:}" | cmp -s - "deploy/${f%%:*}" || { docker restart "$CONTAINER" >/dev/null; echo "nginx config changed: restarted."; break; }
done
echo "Deployed. Run: scripts/deploy.sh --check"
