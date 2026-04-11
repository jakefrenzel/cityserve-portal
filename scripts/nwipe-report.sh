#!/bin/bash
# ============================================================
# CityServe Wipe Reporter
# Runs automatically after nwipe completes on the ShredOS USB.
#
# Setup:
#   1. Copy this script onto the ShredOS USB under /scripts/
#   2. Set DEVICE_ID and API_KEY below before starting a job.
#   3. nwipe calls this via --method=... --postprocess=...
#      or hook it into /etc/nwipe/nwipe_end.sh on ShredOS.
#
# What it does:
#   Reads the nwipe log, extracts pass/fail status, and POSTs
#   the result to the CityServe portal API so the device record
#   updates automatically with no manual data entry.
# ============================================================

# ── Config (set these before each job) ──────────────────────
DEVICE_ID="${CITYSERVE_DEVICE_ID:-}"        # e.g. export CITYSERVE_DEVICE_ID=abc-123
API_KEY="${CITYSERVE_API_KEY:-}"            # API key from the CityServe supervisor panel
API_URL="https://wbcfke1bch.execute-api.us-east-1.amazonaws.com/dev/devices/wipe-report"
NWIPE_LOG="${NWIPE_LOG_FILE:-/var/log/nwipe/nwipe_log.csv}"

# ── Validate ─────────────────────────────────────────────────
if [ -z "$DEVICE_ID" ]; then
  echo "ERROR: CITYSERVE_DEVICE_ID is not set. Export it before running nwipe."
  exit 1
fi

if [ -z "$API_KEY" ]; then
  echo "ERROR: CITYSERVE_API_KEY is not set. Export it before running nwipe."
  exit 1
fi

# ── Read nwipe result ─────────────────────────────────────────
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
SUCCESS="false"
PASSES=""
METHOD=""
DURATION=""

if [ -f "$NWIPE_LOG" ]; then
  # nwipe CSV log: timestamp,device,method,passes,status,duration
  LAST_LINE=$(tail -n 1 "$NWIPE_LOG")
  METHOD=$(echo "$LAST_LINE"   | cut -d',' -f3)
  PASSES=$(echo "$LAST_LINE"   | cut -d',' -f4)
  STATUS=$(echo "$LAST_LINE"   | cut -d',' -f5)
  DURATION=$(echo "$LAST_LINE" | cut -d',' -f6)

  if echo "$STATUS" | grep -qi "success\|pass\|complete"; then
    SUCCESS="true"
  fi

  LOG_EXCERPT=$(tail -n 20 "$NWIPE_LOG" | sed 's/"/\\"/g' | tr '\n' '|')
else
  echo "WARNING: nwipe log not found at $NWIPE_LOG. Reporting without log."
  LOG_EXCERPT="Log file not found."
fi

# ── Build JSON payload ────────────────────────────────────────
PAYLOAD=$(cat <<EOF
{
  "deviceId":   "$DEVICE_ID",
  "timestamp":  "$TIMESTAMP",
  "success":    $SUCCESS,
  "method":     "$METHOD",
  "passes":     "$PASSES",
  "duration":   "$DURATION",
  "tool":       "nwipe (ShredOS)",
  "logExcerpt": "$LOG_EXCERPT"
}
EOF
)

# ── POST to CityServe API ─────────────────────────────────────
echo ""
echo "Reporting wipe result to CityServe portal..."
echo "  Device ID : $DEVICE_ID"
echo "  Success   : $SUCCESS"
echo "  Method    : $METHOD"
echo "  Timestamp : $TIMESTAMP"
echo ""

HTTP_STATUS=$(curl -s -o /tmp/cityserve_response.json -w "%{http_code}" \
  -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d "$PAYLOAD" \
  --max-time 30)

if [ "$HTTP_STATUS" = "200" ] || [ "$HTTP_STATUS" = "201" ]; then
  echo "SUCCESS: Portal updated. Device $DEVICE_ID marked as completed."
  cat /tmp/cityserve_response.json
else
  echo "ERROR: Portal update failed (HTTP $HTTP_STATUS)."
  echo "Response:"
  cat /tmp/cityserve_response.json
  echo ""
  echo "The wipe completed locally but the portal was not updated."
  echo "Ask a supervisor to manually update device $DEVICE_ID."
  exit 1
fi
