#!/bin/bash
# Catalog-wide audit; no source edits or publication. Engine checks are retained.
set -u
TOOLS="${TOOLS:?set TOOLS}"
APP="${APP:?set APP}"
BASE="${BASE:?set BASE}"
A11Y="${A11Y:-$TOOLS}"
export APP_DIR="$APP" LIVE_BASE="$BASE"
OUT="$TOOLS/verify-live"
mkdir -p "$OUT" "$TOOLS/audit-live" "$TOOLS/shots-live" "$TOOLS/catalog-results/live"
cd "$TOOLS" || exit 1
DEFAULT_SLUGS=$(node "$TOOLS/catalog.mjs" slugs) || exit 2
if [ "$#" -gt 0 ]; then SLUGS_TO_RUN=("$@"); else read -r -a SLUGS_TO_RUN <<< "$DEFAULT_SLUGS"; fi
node "$TOOLS/catalog.mjs" json "${SLUGS_TO_RUN[*]}" >/dev/null || exit 2
CONCURRENCY="${AUDIT_CONCURRENCY:-1}"
case "$CONCURRENCY" in 1|2|3|4) ;; *) echo 'AUDIT_CONCURRENCY must be 1..4'; exit 2;; esac
run_game() {
 local s="$1" grc=0 st d target_url kind script steps drag_steps
 kind=$(node --input-type=module -e 'import {selectGames} from "./catalog.mjs"; console.log(selectGames(process.argv[1])[0].engine)' "$s") || return 1
 echo "=== $s ($kind)"
 script="$TOOLS/flows/$s.mjs"
 if [ ! -f "$script" ]; then echo "FAIL missing flow: $script" > "$OUT/$s.shots.txt"; return 1; fi
 if [ "$kind" = legacy ]; then
   PUPPETEER_ROOT="$APP" node "$TOOLS/run-catalog-flows.mjs" --slugs="$s" --target=live --concurrency=1 --out="$TOOLS/catalog-results/live/$s" > "$OUT/$s.shots.txt" 2>&1
   return $?
 fi
 node "$TOOLS/shots-live.mjs" "$s" --steps=all --script="$script" > "$OUT/$s.shots.txt" 2>&1
 st=$?; [ "$st" -eq 0 ] || grc=1
 echo "$s shots+flow exit $st"
 target_url="$BASE/games/$s/play"
 if [ "${CI_USE_VERIFIED_PAGES:-0}" = 1 ]; then
   if [ -f "$TOOLS/pages/$s.html" ]; then target_url="$TOOLS/pages/$s.html"; else echo "$s: missing verified fixture"; return 1; fi
 fi
 steps=$(node -e 'const s=require(process.argv[1]);const v=Object.values(s.viewports)[0];console.log(v.steps.filter(r=>Number.isInteger(r.step)).length)' "$TOOLS/shots-live/$s/summary.json") || return 1
 drag_steps=$(node -e 'const s=require(process.argv[1]);const v=Object.values(s.viewports)[0];console.log(v.steps.filter(r=>r.mode==="scene").map(r=>r.step).join(" "))' "$TOOLS/shots-live/$s/summary.json") || return 1
 [ "$steps" -gt 0 ] || return 1
 PUPPETEER_ROOT="$APP" node "$A11Y/page_audit.mjs" "$target_url" --vp=phone,desktop --steps="$steps" --step-js='window.__lesson.goStep(i)' --quiet --json="$TOOLS/audit-live/$s.json" > "$OUT/$s.audit.txt" 2>&1
 st=$?; [ "$st" -eq 0 ] || grc=1
 echo "$s audit exit $st"
 for st in $drag_steps; do
   PUPPETEER_ROOT="$APP" node "$A11Y/drag_probe.mjs" "$target_url" --before="window.__lesson.goStep($st)" > "$OUT/$s.drag$st.txt" 2>&1
   d=$?; [ "$d" -eq 0 ] || grc=1
   echo "$s drag step$st exit $d"
 done
 return "$grc"
}
rc=0
pids=()
for s in "${SLUGS_TO_RUN[@]}"; do
 run_game "$s" & pids+=("$!")
 if [ "${#pids[@]}" -ge "$CONCURRENCY" ]; then
   for p in "${pids[@]}"; do wait "$p" || rc=1; done
   pids=()
 fi
done
for p in ${pids[@]+"${pids[@]}"}; do wait "$p" || rc=1; done
python3 "$TOOLS/summarize_live.py" --tools "$TOOLS" "${SLUGS_TO_RUN[@]}" || rc=1
exit "$rc"
