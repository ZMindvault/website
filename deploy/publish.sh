#!/usr/bin/env bash
# Publish dist/ to the website bucket. Run from a clean checkout of main after `make check`.
# Needs: AWS CLI signed in to the account that owns the bucket, MV_SITE_BUCKET set.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${MV_SITE_BUCKET:?set MV_SITE_BUCKET to the S3 bucket name}"
git diff --quiet || { echo "working tree has changes; publish only committed code" >&2; exit 1; }
# HTML is revalidated on every visit; CSS is cache-busted by its ?v=<hash> query.
aws s3 sync dist/ "s3://$MV_SITE_BUCKET/" --delete --exclude "*.html" --cache-control "public, max-age=86400"
aws s3 sync dist/ "s3://$MV_SITE_BUCKET/" --delete --exclude "*" --include "*.html" \
  --cache-control "no-cache" --content-type "text/html; charset=utf-8"
echo "published $(git rev-parse --short HEAD) to s3://$MV_SITE_BUCKET"
