import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { RULES, SPECS_DIR, scanCatalogue, scanSpec } from '../scripts/check-math-notation.mjs';

// One Grade 8 expansion renamed the slope intercept from b to n across an
// already-published game. A game-specific test caught it, but only because
// that one game happened to have a test. These assertions cover every topic
// in the catalogue so the next drift cannot reach the live site unnoticed.

const catalogue = scanCatalogue();

const countBy = (severity) =>
  catalogue.report.flatMap((entry) =>
    entry.findings.filter((finding) => finding.severity === severity));

const describe = (findings) =>
  findings
    .map((finding) => {
      const owner = catalogue.report.find((entry) => entry.findings.includes(finding));
      return `${owner?.file}: ${finding.id} — ${finding.hits.slice(0, 2).join(' | ')}`;
    })
    .join('\n');

test('every spec in the catalogue boots without error', () => {
  const broken = catalogue.report.filter((entry) => entry.bootError);
  assert.deepEqual(broken.map((entry) => `${entry.file}: ${entry.bootError}`), []);
  assert.ok(catalogue.scanned >= 168, `catalogue shrank to ${catalogue.scanned} specs`);
  assert.equal(catalogue.report.length, readdirSync(SPECS_DIR).filter((f) => f.endsWith('.js')).length);
});

test('no spec uses a high-severity notation that contradicts the published site', () => {
  const found = countBy('high');
  assert.equal(found.length, 0, `high-severity notation drift:\n${describe(found)}`);
});

test('no spec uses an ASCII stand-in where the site uses a typographic symbol', () => {
  const found = countBy('medium');
  assert.equal(found.length, 0, `medium-severity notation drift:\n${describe(found)}`);
});

test('the slope intercept is b across every topic that teaches linear functions', () => {
  const linear = catalogue.report.filter((entry) => {
    const name = entry.file;
    return /shipua|line|linear|function|graph|axis|kavi|yashar|makbil/i.test(name);
  });
  assert.ok(linear.length >= 6, `expected several linear-function specs, found ${linear.length}`);
  for (const entry of linear) {
    const drift = entry.findings.filter((finding) =>
      finding.id === 'slope-intercept-n' || finding.id === 'intercept-named-n');
    assert.deepEqual(drift, [], `${entry.file} names the intercept n`);
  }
});

test('unisolated Latin variables do not spread beyond the known baseline', () => {
  // A long-standing pattern in Hebrew copy, not a regression. The ceiling stops
  // it growing; lowering the number is a welcome, separate piece of work.
  const BASELINE_FILES = 103;
  const BASELINE_HITS = 1002;
  const found = countBy('low');
  const hits = found.reduce((total, finding) => total + finding.hits.length, 0);
  assert.ok(
    found.length <= BASELINE_FILES,
    `unisolated variables spread to ${found.length} files (baseline ${BASELINE_FILES})`);
  assert.ok(
    hits <= BASELINE_HITS,
    `unisolated variables grew to ${hits} occurrences (baseline ${BASELINE_HITS})`);
});

test('the notation rules themselves still fire on a deliberately broken spec', () => {
  // A guard that cannot fail is not a guard. Exercise each rule directly.
  const probe = (ruleId, context) => {
    const rule = RULES.find((candidate) => candidate.id === ruleId);
    assert.ok(rule, `rule ${ruleId} is missing`);
    return rule.check(context);
  };
  assert.ok(probe('slope-intercept-n', { mathCalls: ['y = mx + n'], strings: [] }).length);
  assert.equal(probe('slope-intercept-n', { mathCalls: ['y = mx + b'], strings: [] }).length, 0);

  assert.ok(probe('intercept-named-n', {
    strings: [{ path: 'tip', text: 'שיעור החיתוך \u2066n\u2069 נקבע לפי הנקודה' }]
  }).length);
  assert.equal(probe('intercept-named-n', {
    strings: [{ path: 'tip', text: 'מספר הכוסות \u2066n\u2069 גדל באחד' }]
  }).length, 0);

  assert.ok(probe('hebrew-in-math', { mathCalls: ['3 תפוחים'] }).length);
  assert.ok(probe('slash-fraction', { mathCalls: ['3/4'] }).length);
  assert.ok(probe('ascii-minus', { mathCalls: ['x = -5'] }).length);
  assert.equal(probe('ascii-minus', { mathCalls: ['x = \u22125'] }).length, 0);
  assert.ok(probe('ascii-multiply', { mathCalls: ['3 * 4'] }).length);
  assert.ok(probe('ascii-inequality', { mathCalls: ['x <= 5'] }).length);
  assert.equal(probe('ascii-inequality', { mathCalls: ['x ≤ 5'] }).length, 0);
  assert.ok(probe('ascii-pi', { mathCalls: ['2 pi r'] }).length);
  assert.equal(probe('ascii-pi', { mathCalls: ['2πr'] }).length, 0);
  assert.ok(probe('degree-ascii', { mathCalls: ['45^0'] }).length);
  assert.equal(probe('degree-ascii', { mathCalls: ['45°'] }).length, 0);
});

test('a single spec can be scanned on its own for a targeted check', () => {
  const one = scanSpec('shipua-kavi.js');
  assert.equal(one.slug, 'shipua-kavi');
  assert.deepEqual(
    one.findings.filter((finding) => finding.severity !== 'low'),
    [],
    'shipua-kavi must stay on the published b notation');
});
