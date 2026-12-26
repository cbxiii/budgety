#!/usr/bin/env bash
set -euo pipefail
cd web
current() {
  test "$(gh api 'repos/{owner}/{repo}/commits/main' --jq .sha)" = "$RELEASE_SHA"
}
compare() {
  npm run db:compare -- --target="$TARGET"
  jq -r '.report | [.environment,.latest,.count,(.pending|join(",")),(.issues|join(",")),.schema,.observed,(.review|join(","))] | @tsv' "$TARGET.json" >> "$GITHUB_STEP_SUMMARY"
}
deploy() {
  local args=()
  export DATABASE_URL="$RUNTIME_URL"
  RUNTIME_HOST=$(node -p "new URL(process.env.DATABASE_URL).hostname")
  if [[ "$TARGET" = production ]]; then
    args+=(--prod --skip-domain)
  else
    args+=(--env BUDGETY_PRIVATE_PREVIEW=verified --env PREVIEW_DB_HOST="$RUNTIME_HOST")
  fi
  # Run the CLI from the repository root with web/ as Vercel root directory.
  cd ..
  deployment=$(vercel deploy . --yes --token "$VERCEL_TOKEN" --env DATABASE_URL \
    --env BUDGETY_SHA="$RELEASE_SHA" --meta budgetySha="$RELEASE_SHA" "${args[@]}")
  [[ "$deployment" =~ ^https://[a-zA-Z0-9-]+\.vercel\.app$ ]]
  echo "$deployment" >> "$GITHUB_STEP_SUMMARY"
  cd web
}
if [[ "$1" = pr ]]; then
  DATABASE_URL="$RUNTIME_URL" npm run db:environment
  deploy
  curl --fail --silent --show-error -H "x-vercel-protection-bypass: $SMOKE_SECRET" "$deployment/api/health" | jq -e --arg sha "$RELEASE_SHA" '.sha==$sha and .status=="ready"'
  exit 0
fi
current
[[ "$TARGET" = preview || "$TARGET" = production ]]
[[ -n "$OTHER_DB_HOST" && -n "$EXPECTED_DB_HOST" && "$EXPECTED_DB_HOST" != "$OTHER_DB_HOST" ]]
export DATABASE_URL="$DIRECT_URL"
compare
if [[ "$1" = inspect ]]; then
  echo "review=$(jq '.report.review | length > 0' production.json)" >> "$GITHUB_OUTPUT"
  exit 0
fi
if [[ "$TARGET" = production ]]; then
  if jq -e '.report.review | length > 0' production.json >/dev/null; then
    [[ "$APPROVED" = success && -n "$RECOVERY_RUN" ]]
    gh api "repos/{owner}/{repo}/actions/runs/$RECOVERY_RUN" --jq '[.path,.conclusion,.head_sha] | @tsv' | grep -Fx "$(printf '.github/workflows/recovery.yml\tsuccess\t%s' "$RELEASE_SHA")"
  fi
  deploy
  export DATABASE_URL="$DIRECT_URL"
fi
current
npm run db:deploy
psql -X --quiet -v ON_ERROR_STOP=1 "$DIRECT_URL" -f ../.github/scripts/roles.sql
compare
jq -e '.report.pending == []' "$TARGET.json"
if [[ "$TARGET" = preview ]]; then
  PREVIEW_DB_HOST="$EXPECTED_DB_HOST" SEED_TARGET=fictional-preview npm run db:seed
fi
DATABASE_URL="$RUNTIME_URL" npm run db:environment
if [[ "$TARGET" = preview ]]; then
  deploy
  curl --fail --silent --show-error -H "x-vercel-protection-bypass: $SMOKE_SECRET" "$deployment/api/health" | jq -e --arg sha "$RELEASE_SHA" '.sha==$sha and .status=="ready"'
  curl --silent --output /dev/null --write-out '%{http_code}' "$deployment/" | grep -E '^(401|403|302|307)$'
else
  current
  previous=$(curl -fsS -H "Authorization: Bearer $VERCEL_TOKEN" "https://api.vercel.com/v9/projects/$VERCEL_PROJECT_ID?teamId=$VERCEL_ORG_ID" | jq -r '.targets.production.id // empty')
  vercel promote "$deployment" --token "$VERCEL_TOKEN" --yes
  if ! curl -fsS --retry 3 "$PRODUCTION_URL/api/health" | jq -e --arg sha "$RELEASE_SHA" '.sha==$sha and .status=="ready"'; then
    if [[ -n "$previous" ]]; then vercel rollback "$previous" --token "$VERCEL_TOKEN" --yes; fi
    exit 1
  fi
fi
