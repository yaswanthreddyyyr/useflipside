#!/usr/bin/env bash
# Runs the app against the local Supabase stack (npx supabase start) on port 3001,
# with the dev-only auth bypass enabled: http://localhost:3001/dev/login?as=you@school.edu
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(npx supabase status -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"
export NEXT_PUBLIC_SUPABASE_URL="$API_URL"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
export NEXT_PUBLIC_SITE_URL="http://localhost:3001"
export RESEND_API_KEY=""
export DEV_AUTH_BYPASS=1
export CRON_SECRET=dev-cron-secret
export NEXT_DIST_DIR=".next-local"
exec npx next dev -p 3001
