/**
 * Mathematical notation guard for the whole game catalogue.
 *
 * A spec is booted in a sandbox and every learner-visible string is inspected,
 * so a notation rename inside a scene cannot hide from a source grep. This
 * exists because a Grade 8 expansion once renamed the slope intercept from b
 * to n across an already-published game, and only a game-specific test caught
 * it. That test protected one game; this one protects every topic.
 *
 *   node scripts/check-math-notation.mjs             # whole catalogue
 *   node scripts/check-math-notation.mjs --json out.json
 *   node scripts/check-math-notation.mjs shipua-kavi # one spec
 *
 * Rules are deliberately narrow. A rule that fires on correct content is worse
 * than no rule, because the next reader learns to ignore the whole report.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
export const SPECS_DIR = resolve(here, '../src/games/specs');

const HEB = /[\u0590-\u05ff]/;

/** Boot one spec and capture its math spans, copy and rendered scenes. */
export function bootSpec(file, specsDir = SPECS_DIR) {
  const source = readFileSync(join(specsDir, file), 'utf8');
  let spec = null;
  const mathCalls = [];
  const sandbox = {
    window: {
      NoamGame: {
        m: (text) => { mathCalls.push(String(text)); return `\u2066${text}\u2069`; },
        palette: {
          ink: '#123', main: '#456', soft: '#abc', line: '#def',
          good: '#0a0', warn: '#fa0', bad: '#a00', bg: '#fff', accent: '#06c'
        },
        boot: (value) => { spec = value; }
      }
    },
    console: { log() {}, warn() {}, error() {} }
  };
  try {
    vm.runInNewContext(source, sandbox, { timeout: 4000 });
  } catch (error) {
    return { file, bootError: String((error && error.message) || error) };
  }
  if (!spec) return { file, bootError: 'spec never booted' };

  for (const step of spec.steps || []) {
    if (typeof step.setup !== 'function') continue;
    try {
      step.setup({
        draw: () => {}, set: () => {}, on: () => {},
        drag: () => {}, tween: () => {}, done: () => {}, el: () => null
      });
    } catch { /* a scene needing live DOM is not a notation problem */ }
  }
  return { file, spec, mathCalls, source };
}

/** Learner-visible copy, excluding generated SVG markup. */
export function copyStrings(spec) {
  const out = [];
  const walk = (node, path) => {
    if (node == null) return;
    if (typeof node === 'string') { out.push({ path, text: node }); return; }
    if (Array.isArray(node)) { node.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        if (typeof v === 'function') continue;
        walk(v, path ? `${path}.${k}` : k);
      }
    }
  };
  walk(spec, '');
  return out;
}

export const RULES = [
  {
    id: 'slope-intercept-n',
    severity: 'high',
    title: 'משוואת ישר בצורת y = mx + n במקום y = mx + b',
    check({ mathCalls, strings }) {
      const hits = [];
      for (const t of mathCalls) if (/\bm\s*x\s*\+\s*n\b/.test(t)) hits.push(`m(): ${t}`);
      for (const { path, text } of strings) {
        if (/y\s*=\s*m\s*x\s*\+\s*n\b/.test(text)) hits.push(`${path}: ${text.slice(0, 70)}`);
      }
      return hits;
    }
  },
  {
    id: 'intercept-named-n',
    severity: 'high',
    title: 'שיעור החיתוך מכונה n בטקסט במקום b',
    check({ strings }) {
      const hits = [];
      for (const { path, text } of strings) {
        // Only the explicit phrase is a drift. A bare n is usually a legitimate
        // independent variable, as in the cup-stack model h = 3n + 8.
        if (/(?:שיעור החיתוך|נקודת החיתוך|החותך)\s*(?:הוא\s*)?\u2066n\u2069/.test(text)) {
          hits.push(`${path}: ${text.slice(0, 80)}`);
        }
      }
      return hits;
    }
  },
  {
    id: 'hebrew-in-math',
    severity: 'high',
    title: 'טקסט עברי בתוך תיחום מתמטי',
    check({ mathCalls }) {
      return mathCalls.filter((t) => HEB.test(t)).map((t) => `m(${JSON.stringify(t.slice(0, 50))})`);
    }
  },
  {
    id: 'slash-fraction',
    severity: 'high',
    title: 'שבר בקו נטוי במקום רכיב שבר',
    check({ mathCalls }) {
      return mathCalls.filter((t) => /\d\s*\/\s*\d/.test(t)).map((t) => `m(${JSON.stringify(t)})`);
    }
  },
  {
    id: 'ascii-minus',
    severity: 'medium',
    title: 'מקף ASCII במקום סימן מינוס U+2212',
    check({ mathCalls }) {
      return mathCalls
        .filter((t) => !HEB.test(t) && /(?:^|[=(+*·×÷,\s])-\d/.test(t))
        .map((t) => `m(${JSON.stringify(t.slice(0, 50))})`);
    }
  },
  {
    id: 'ascii-multiply',
    severity: 'medium',
    title: 'כפל בכוכבית במקום · או ×',
    check({ mathCalls }) {
      return mathCalls
        .filter((t) => /\d\s*\*\s*\d|\)\s*\*\s*\(/.test(t))
        .map((t) => `m(${JSON.stringify(t.slice(0, 50))})`);
    }
  },
  {
    id: 'ascii-inequality',
    severity: 'medium',
    title: 'אי-שוויון בשני תווים במקום ≤ או ≥',
    check({ mathCalls }) {
      return mathCalls.filter((t) => /<=|>=/.test(t)).map((t) => `m(${JSON.stringify(t)})`);
    }
  },
  {
    id: 'ascii-pi',
    severity: 'medium',
    title: 'פאי באותיות לטיניות במקום π',
    check({ mathCalls }) {
      return mathCalls
        .filter((t) => /\bpi\b/i.test(t) && !/π/.test(t))
        .map((t) => `m(${JSON.stringify(t)})`);
    }
  },
  {
    id: 'degree-ascii',
    severity: 'medium',
    title: 'מעלות בתו ^0 או o במקום °',
    check({ mathCalls }) {
      return mathCalls
        .filter((t) => /\d\s*\^\s*0(?!\d)/.test(t) || /\b\d{1,3}\s*o(?![a-z0-9])/i.test(t))
        .map((t) => `m(${JSON.stringify(t.slice(0, 50))})`);
    }
  },
  {
    id: 'unisolated-variable',
    severity: 'low',
    title: 'משתנה לטיני בודד בתוך משפט עברי בלי תיחום מתמטי',
    check({ strings }) {
      const hits = [];
      for (const { path, text } of strings) {
        if (!HEB.test(text)) continue;
        if (/^\s*</.test(text) || /<(?:svg|g|path|line|circle|rect|text)\b/.test(text)) continue;
        const stripped = text.replace(/\u2066[^\u2069]*\u2069/g, '\u0001');
        if (/(?:^|[\s"'(])[a-zA-Z](?=[\s,.;:)"']|$)/.test(stripped)) hits.push(path);
      }
      return hits;
    }
  }
];

export function scanSpec(file, specsDir = SPECS_DIR) {
  const booted = bootSpec(file, specsDir);
  if (booted.bootError) return { file, bootError: booted.bootError, findings: [] };
  const ctx = {
    mathCalls: booted.mathCalls,
    strings: copyStrings(booted.spec),
    source: booted.source,
    spec: booted.spec
  };
  const findings = [];
  for (const rule of RULES) {
    let hits = [];
    try { hits = rule.check(ctx) || []; } catch { hits = []; }
    if (hits.length) findings.push({ id: rule.id, severity: rule.severity, title: rule.title, hits });
  }
  return { file, slug: booted.spec.slug, findings };
}

export function scanCatalogue(specsDir = SPECS_DIR) {
  const files = readdirSync(specsDir).filter((f) => f.endsWith('.js')).sort();
  const report = files.map((f) => scanSpec(f, specsDir));
  const bySeverity = { high: 0, medium: 0, low: 0 };
  for (const r of report) for (const f of r.findings) bySeverity[f.severity] += 1;
  return { scanned: files.length, bySeverity, report };
}

// CLI
const invokedDirectly = process.argv[1] && process.argv[1].endsWith('check-math-notation.mjs');
if (invokedDirectly) {
  const args = process.argv.slice(2);
  const jsonIdx = args.indexOf('--json');
  const jsonOut = jsonIdx > -1 ? args[jsonIdx + 1] : null;
  const only = args.filter((a) => !a.startsWith('--') && a !== jsonOut);

  const all = scanCatalogue();
  const report = only.length
    ? all.report.filter((r) => only.some((o) => r.file === o || r.file === `${o}.js` || r.slug === o))
    : all.report;

  let high = 0; let medium = 0; let low = 0;
  for (const r of report) {
    for (const f of r.findings) {
      if (f.severity === 'high') high++;
      else if (f.severity === 'medium') medium++;
      else low++;
    }
  }
  console.log(`specs scanned: ${report.length}`);
  console.log(`findings — high: ${high}  medium: ${medium}  low: ${low}`);
  for (const r of report) {
    if (!r.findings.length && !r.bootError) continue;
    console.log(`\n${r.file}${r.bootError ? '  BOOT ERROR: ' + r.bootError : ''}`);
    for (const f of r.findings) {
      console.log(`  [${f.severity}] ${f.id} — ${f.title}  (${f.hits.length})`);
      for (const h of f.hits.slice(0, 3)) console.log(`      ${h}`);
    }
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ scanned: report.length, report }, null, 2));
  process.exitCode = high + medium > 0 ? 1 : 0;
}
