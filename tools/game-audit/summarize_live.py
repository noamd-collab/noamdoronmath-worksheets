#!/usr/bin/env python3
"""Fail-closed summary of engine layout/drag/full-flow and native legacy flows."""
import argparse
import json
import os
import pathlib
import sys

ap = argparse.ArgumentParser()
ap.add_argument('--tools', required=True, type=pathlib.Path)
ap.add_argument('--shots-root', default='shots-live')
ap.add_argument('--step-summary', action='store_true')
ap.add_argument('slugs', nargs='*')
a = ap.parse_args()
T = a.tools
catalog = json.loads((T / 'catalog-54.json').read_text(encoding='utf-8'))['games']
games = {g['slug']: g for g in catalog}
slugs = a.slugs or list(games)
if any(s not in games for s in slugs):
    ap.error('unknown game slug')

def load(p):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}

rows = []
for s in slugs:
    g = games[s]
    if g['engine'] == 'legacy':
        r = load(T / 'catalog-results/live' / s / (s + '.json'))
        vps = r.get('viewports', {})
        complete = r.get('status') == 'PASS' and all(vps.get(v, {}).get('status') == 'PASS' for v in ('phone', 'desktop'))
        rows.append(dict(slug=s, target=r.get('target', 'missing'), status='PASS' if complete else 'FAIL',
                         scope='legacy full flow; layout/drag N/A', steps='native', errors=sum(len(v.get('pageErrors', []))+len(v.get('consoleErrors', []))+len(v.get('httpErrors', [])) for v in vps.values()),
                         auditProblems='N/A', overflow='N/A', small='N/A', svgout='N/A', noKeyboard='N/A',
                         flow='/'.join(str(vps.get(v, {}).get('final', {}).get('score', '-')) for v in ('phone', 'desktop')),
                         drag='N/A', details=[] if complete else [r.get('reason', 'missing or incomplete legacy flow')]))
        continue
    shots = load(T / a.shots_root / s / 'summary.json')
    audit = load(T / 'audit-live' / (s + '.json'))
    details, overflow, small, svgout, steps, kb = [], 0, 0, 0, 0, []
    scene_steps = sorted({r['step'] for v in shots.get('viewports', {}).values() for r in v.get('steps', []) if r.get('mode') == 'scene'})
    drag_texts = {}
    for st in scene_steps:
        p = T / 'verify-live' / f'{s}.drag{st}.txt'
        drag_texts[st] = p.read_text(encoding='utf-8') if p.exists() else ''
    flows = []
    for vp in ('phone', 'desktop'):
        v = shots.get('viewports', {}).get(vp, {})
        if not v:
            details.append(f'missing {vp} shots')
        details += [f'{vp}: {e}' for e in v.get('errors', [])]
        flow = v.get('flowResult', {})
        flows.append(str(flow.get('score', '-')))
        if flow.get('score') != g['expectedScore'] or not flow.get('complete'):
            details.append(f'{vp}: missing or incomplete full flow')
        counted = 0
        for r in v.get('steps', []):
            if 'step' not in r:
                continue
            counted += 1
            steps += 1
            overflow += r.get('overflowX', 0)
            small += len(r.get('smallTargets', []))
            svgout += len(r.get('svgTextOutside', []))
            if r.get('mode') == 'scene' and r.get('keyboardHandles', 0) < 1:
                no_drag = 'no drag handle on this view' in drag_texts.get(r['step'], '')
                if not no_drag or r.get('controls', 0) < 1:
                    kb.append(f'{vp}-{r["step"]}')
        if not counted:
            details.append(f'{vp}: no layout states recorded')
    if not audit.get('pages'):
        details.append('missing page audit')
    aprops = 0
    for key, p in audit.get('pages', {}).items():
        details += [f'{key}: {e}' for e in p.get('errors', [])]
        aprops += sum(len(st.get('problems', [])) for st in p.get('states', []))
    drags = ['OK' if text.strip() and 'OK' in text.strip().splitlines()[-1] else 'FAIL' for text in drag_texts.values()]
    if not scene_steps:
        details.append('no scene states discovered')
    fail = bool(details or aprops or overflow or small or svgout or kb or 'FAIL' in drags)
    rows.append(dict(slug=s, target=shots.get('target', 'unknown'), status='FAIL' if fail else 'PASS', scope='engine full audit',
                     steps=steps, errors=len(details), auditProblems=aprops, overflow=overflow, small=small, svgout=svgout,
                     noKeyboard=len(kb), flow='/'.join(flows), drag='/'.join(drags), details=details))

lines = ['| game | target | status | states | errors / missing evidence | audit problems | overflow | small targets | SVG text out | scenes without keyboard | flow phone/desktop | drag |',
         '|---|---|---|---|---|---|---|---|---|---|---|---|']
for r in rows:
    lines.append('| ' + ' | '.join(str(r[k]) for k in ('slug', 'target', 'status', 'steps', 'errors', 'auditProblems', 'overflow', 'small', 'svgout', 'noKeyboard', 'flow', 'drag')) + ' |')
issues = [r for r in rows if r['status'] != 'PASS']
lines += ['', 'Engine layout/drag coverage is retained. Legacy rows use native full-flow checks; N/A is not a layout/drag pass.',
          'Verified-local results are fixture behaviour, not live mobile navigation.', '', 'issues: ' + (json.dumps(issues, ensure_ascii=False, indent=1) if issues else 'none')]
output = '\n'.join(lines)
print(output)
if a.step_summary and os.environ.get('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as fh:
        fh.write(output + '\n')
sys.exit(1 if issues else 0)
