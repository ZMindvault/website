#!/usr/bin/env bash
# Local check for the website (SPEC-15 s5, Founder rule: no GitHub Actions, checks run
# locally and the report is recorded in the PR). Writes check-report.txt.
set -uo pipefail
cd "$(dirname "$0")/.."
REPORT=check-report.txt
: > "$REPORT"
log() { echo "$*" | tee -a "$REPORT"; }
fail=0
step() {
  local name=$1; shift
  log "== $name"
  if "$@" >>"$REPORT" 2>&1; then log "PASS $name"; else log "FAIL $name"; fail=1; fi
}

log "website check $(date -u +%Y-%m-%dT%H:%M:%SZ) commit $(git rev-parse --short HEAD)$(git diff --quiet || echo '+dirty')"
log "node $(node -v), browsers: ${MV_BROWSERS:-chromium,webkit}"
step "npm ci" npm ci --no-audit --no-fund
step "npm audit (dev toolchain)" npm audit --audit-level=high
if [ -n "${IOS:-}" ]; then
  step "notices match the app ($IOS)" node scripts/export-notices.mjs --ios "$IOS" --check
else
  log "SKIP notices-vs-app comparison (set IOS=<path to mindvault-ios>)"
fi
step "build" node scripts/build.mjs
if command -v gitleaks >/dev/null; then
  step "gitleaks" gitleaks git --no-banner --redact .
else
  log "SKIP gitleaks (not installed)"
fi
step "playwright W15-01..09" npx playwright test
if [ "$fail" -eq 0 ]; then log "RESULT PASS"; else log "RESULT FAIL"; fi
exit "$fail"
