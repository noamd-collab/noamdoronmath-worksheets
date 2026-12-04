#!/bin/bash
# Full manual browser audit of games that are ALREADY live, one directory per slug.
#
#   BASE=https://www.example.co.il TOOLS=~/work/tools APP=~/work/app \
#     live_audit.sh <slug> [<slug> ...]
#
# For each slug it runs, against the live URL <BASE>/<playPath>/:
#   1. shots-live.mjs  - screenshots at phone 390 and desktop 1280 for every step,
#                        layout checks, and the zero-pointer flow, into
#                        $TOOLS/shots-live/<slug>/ and $TOOLS/verify-live/<slug>.shots.txt
#   2. page_audit.mjs  - keyboard reachability and per-step problems, into
#                        $TOOLS/audit-live/<slug>.json
#   3. drag_probe.mjs  - drag still moves the handles, on scene steps 1, 3, 5, into
#                        $TOOLS/verify-live/<slug>.drag<N>.txt
#
# It never writes to the repository and never publishes anything.
set -u
rc=0
TOOLS="${TOOLS:?set TOOLS to the harness directory}"
APP="${APP:?set APP to the app dir that owns node_modules (puppeteer-core)}"
BASE="${BASE:?set BASE to the live origin, for example https://www.example.co.il}"
PLAY="${PLAY:-/games/%s/play}"          # printf pattern, %s = slug
STEPS="${STEPS:-9}"                      # number of steps to audit per game
DRAG_STEPS="${DRAG_STEPS:-1 3 5}"
A11Y="${A11Y:-$HOME/.manus/user-skills/drag-free-interaction-retrofit/scripts}"
export APP_DIR="$APP"   # shots-live.mjs resolves puppeteer-core from here
OUT="$TOOLS/verify-live"
mkdir -p "$OUT" "$TOOLS/audit-live" "$TOOLS/shots-live"
cd "$TOOLS" || exit 1
DEFAULT_SLUGS=(
  mad-hazavit chukiyot-vedfusim model-hashetach tavlat-hashkichut
  merchav-hatotsaot ee-shivyon-batsir chafifat-meshulashim yesharim-makbilim
  diagramat-haouga mechonat-hahatsava
  bonim-minsara galgal-haigul gozrim-umadbikim maazan-hamemutsa
  mishpachat-hamerubaim motsim-et-hayashar shinui-baachuzim zchuchit-hamagdelet
  kefel-bezek tzir-hazman maznayim-2
)
if [ "$#" -gt 0 ]; then
  SLUGS_TO_RUN=("$@")
else
  SLUGS_TO_RUN=("${DEFAULT_SLUGS[@]}")
fi
for s in "${SLUGS_TO_RUN[@]}"; do
  url=$(printf "$BASE$PLAY" "$s")
  echo "=== $s  $url"
  script="$TOOLS/flows/$s.mjs"
  [ -f "$script" ] || script=""
  node "$TOOLS/shots-live.mjs" "$s" --steps=all ${script:+--script="$script"} \
    > "$OUT/$s.shots.txt" 2>&1
  st=$?; [ "$st" -eq 0 ] || rc=1
  echo "shots+flow exit $st : $(grep -Eo 'total [0-9]+' "$OUT/$s.shots.txt" | tail -1)"
  target_url="$url"
  if [ "${CI_USE_VERIFIED_PAGES:-0}" = "1" ] && [ -f "$TOOLS/pages/$s.html" ]; then
    target_url="$TOOLS/pages/$s.html"
  fi
  audit_steps="$STEPS"
  drag_steps="$DRAG_STEPS"
  if [ "$s" = "maznayim-2" ]; then
    audit_steps=15
    drag_steps="1 3 5 8 11"
  fi
  PUPPETEER_ROOT="$APP" node "$A11Y/page_audit.mjs" "$target_url" --vp=phone,desktop --steps="$audit_steps" \
    --step-js='window.__lesson.goStep(i)' --quiet --json="$TOOLS/audit-live/$s.json" \
    > "$OUT/$s.audit.txt" 2>&1
  st=$?; [ "$st" -eq 0 ] || rc=1
  echo "audit exit $st"
  for st in $drag_steps; do
    handle_args=()
    if [ "$s" = "maznayim-2" ] && [[ "$st" = 5 || "$st" = 8 || "$st" = 11 ]]; then
      # The three focusable SVG groups own the drag listeners. Their drawings
      # inherit the cursor and are replaced when a correct card is dropped.
      handle_args=(--handles="#c0,#c1,#c2")
    fi
    PUPPETEER_ROOT="$APP" node "$A11Y/drag_probe.mjs" "$target_url" --before="window.__lesson.goStep($st)" "${handle_args[@]}" \
      > "$OUT/$s.drag$st.txt" 2>&1
    d=$?; [ "$d" -eq 0 ] || rc=1
    echo "drag step$st exit $d : $(tail -1 "$OUT/$s.drag$st.txt")"
  done
done
echo
echo "summary: python3 $TOOLS/summarize_live.py --tools $TOOLS ${SLUGS_TO_RUN[*]}"
exit $rc
