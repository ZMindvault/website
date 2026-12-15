# MindVault website. Node is a dev-only toolchain; only dist/ is published.
.PHONY: install build serve check launch-check live-check notices deploy

install:
	npm ci --no-audit --no-fund

build:
	node scripts/build.mjs

serve: build
	node scripts/serve.mjs

# Full local check, writes check-report.txt (paste its summary into the PR).
# IOS=<path to mindvault-ios> also checks that content/notices.json matches the app.
check:
	./scripts/check.sh

# Launch-only gates (SPEC-14 G3): officer named, notices v1.0, terms final. Expected to
# fail until the Founder completes MIN-109 and counsel signs off (MIN-59).
launch-check: build
	MV_LAUNCH=1 npx playwright test -g "@launch"

# W15-10 against the deployed site.
live-check: build
	MV_LIVE_URL=https://mindvault.zasyaonline.com npx playwright test --project chromium

# Refresh content/notices.json from the app: make notices IOS=../mindvault-ios
notices:
	node scripts/export-notices.mjs --ios $(IOS)

# Publish dist/ to S3 (Founder or the hosting runbook; needs AWS credentials).
deploy: build
	./deploy/publish.sh
