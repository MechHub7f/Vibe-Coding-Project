#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
URL_FILE="$ROOT_DIR/PUBLIC_URL.txt"
LOG_FILE="/tmp/cloudflared-tunnel.log"

# Allow overriding the binary location, otherwise look it up on PATH.
CLOUDFLARED="${CLOUDFLARED:-$(command -v cloudflared || true)}"
if [ -z "$CLOUDFLARED" ]; then
  echo "cloudflared not found. Install it first:"
  echo "  https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"
  exit 1
fi

rm -f "$URL_FILE" "$LOG_FILE"
touch "$LOG_FILE"

echo "Starting secure Cloudflare HTTPS Tunnel to http://127.0.0.1:3000..."

"$CLOUDFLARED" tunnel --url http://127.0.0.1:3000 >> "$LOG_FILE" 2>&1 &
CF_PID=$!

trap 'kill $CF_PID 2>/dev/null || true; exit 0' SIGINT SIGTERM EXIT

# Wait for the public URL to appear in the log.
for _ in $(seq 1 30); do
  URL=$(grep -o 'https://[a-zA-Z0-9.-]*\.trycloudflare\.com' "$LOG_FILE" | head -n 1 || true)
  if [ -n "$URL" ]; then
    echo "$URL" > "$URL_FILE"
    echo "============================================================"
    echo "NH Fuel & Markets is now securely accessible worldwide at:"
    echo "  $URL"
    echo "============================================================"
    break
  fi
  sleep 1
done

wait $CF_PID
