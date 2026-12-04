#!/usr/bin/env python3
"""Build the audit table for games that are already live.

    python3 summarize_live.py --tools ~/work/tools <slug> [<slug> ...]

Reads what live_audit.sh produced: shots-live/<slug>/summary.json,
audit-live/<slug>.json and verify-live/<slug>.{shots,drag1,drag3,drag5}.txt.
Prints a Markdown table plus a JSON list of every slug with a non-zero finding.
Exit status is 1 when any game has a finding, so it can gate a fix.
"""
import argparse
import json
import os
import pathlib
import re
import sys

ap = argparse.ArgumentParser()
ap.add_argument("--tools", required=True, type=pathlib.Path)
ap.add_argument("--shots-root", default="shots-live")
ap.add_argument("--step-summary", action="store_true",
                help="Also append the Markdown table to $GITHUB_STEP_SUMMARY if set")
ap.add_argument("slugs", nargs="+")
a = ap.parse_args()
T = a.tools

rows = []
for s in a.slugs:
    shots_path = T / a.shots_root / s / "summary.json"
    audit_path = T / "audit-live" / f"{s}.json"
    shots = json.load(open(shots_path, encoding="utf-8")) if shots_path.exists() else {"viewports": {}}
    audit = json.load(open(audit_path, encoding="utf-8")) if audit_path.exists() else {"pages": {}}
    errs, overflow, small, svgout, steps, kb = [], 0, 0, 0, 0, []
    if not shots_path.exists():
        errs.append("missing shots summary.json")
    if not audit_path.exists():
        errs.append("missing audit-live json")
    drag_steps = (1, 3, 5, 8, 11) if s == "maznayim-2" else (1, 3, 5)
    drag_texts = {}
    for st in drag_steps:
        p = T / "verify-live" / f"{s}.drag{st}.txt"
        drag_texts[st] = p.read_text(encoding="utf-8") if p.exists() else ""
    for vp, v in shots["viewports"].items():
        errs += [f"{vp}: {e}" for e in v.get("errors") or []]
        for r in v.get("steps") or []:
            if "step" not in r:
                continue
            steps += 1
            overflow += r.get("overflowX") or 0
            small += len(r.get("smallTargets") or [])
            svgout += len(r.get("svgTextOutside") or [])
            if r.get("mode") == "scene" and (r.get("keyboardHandles") or 0) < 1:
                dtxt = drag_texts.get(r["step"], "")
                has_drag = ("no drag handle on this view" not in dtxt
                            if dtxt else r.get("hasDragAffordance", True))
                if has_drag or (r.get("controls") or 0) < 1:
                    kb.append(f"{vp}-{r['step']}")
    aprops = 0
    for key, page in audit["pages"].items():
        errs += [f"{key}: {e}" for e in page.get("errors") or []]
        for st in page.get("states") or []:
            aprops += len(st.get("problems") or [])
    shots_txt = T / "verify-live" / f"{s}.shots.txt"
    flow = re.findall(r"total (\d+)", shots_txt.read_text(encoding="utf-8")) if shots_txt.exists() else []
    drags = []
    for st in drag_steps:
        last_line = drag_texts[st].splitlines()[-1:] or [""]
        drags.append("OK" if last_line[0].startswith("OK") else "FAIL")
    rows.append(dict(slug=s, steps=steps, errors=len(errs), auditProblems=aprops, overflow=overflow,
                     small=small, svgout=svgout, noKeyboard=kb, flow=sorted(set(flow)), drag=drags))

lines = [
    "| game | steps | console errors | audit problems | overflow | small targets | svg text out | scenes without keyboard | zero-pointer flow | drag |",
    "|---|---|---|---|---|---|---|---|---|---|",
]
for r in rows:
    lines.append(
        f"| {r['slug']} | {r['steps']} | {r['errors']} | {r['auditProblems']} | {r['overflow']} | "
        f"{r['small']} | {r['svgout']} | {len(r['noKeyboard'])} | {','.join(r['flow']) or '-'} | "
        f"{'/'.join(r['drag'])} |"
    )
issues = [r for r in rows if r["errors"] or r["auditProblems"] or r["overflow"] or r["small"]
          or r["svgout"] or r["noKeyboard"] or any(x != "OK" for x in r["drag"])]
lines.append("")
lines.append("issues: " + (json.dumps(issues, ensure_ascii=False, indent=1) if issues else "none"))
output = "\n".join(lines)
print(output)
summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
if a.step_summary and summary_file:
    with open(summary_file, "a", encoding="utf-8") as fh:
        fh.write(output + "\n")
sys.exit(1 if issues else 0)
