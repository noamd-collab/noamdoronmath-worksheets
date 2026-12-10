/**
 * Catch assignments to names a spec never declares.
 *
 * Every spec runs in strict mode, so assigning to an undeclared name throws at
 * run time — a half-finished rename is invisible to the structural checker,
 * which never executes a scene or a bonus machine.
 *
 *   node scripts/check-spec-globals.mjs            # every spec
 *   node scripts/check-spec-globals.mjs achuzim    # one spec
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';

const here = dirname(fileURLToPath(import.meta.url));
const specsDir = resolve(here, '../src/games/specs');

const ALLOWED = new Set([
  'window', 'document', 'console', 'Math', 'Number', 'String', 'Boolean', 'Array', 'Object',
  'JSON', 'Date', 'Promise', 'Set', 'Map', 'RegExp', 'Error', 'parseInt', 'parseFloat',
  'isNaN', 'isFinite', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'undefined', 'NaN', 'Infinity', 'globalThis'
]);
const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

function collectPattern(pattern, names) {
  if (!pattern) return;
  if (pattern.type === 'Identifier') names.add(pattern.name);
  else if (pattern.type === 'ObjectPattern') pattern.properties.forEach((p) => collectPattern(p.value || p.argument, names));
  else if (pattern.type === 'ArrayPattern') pattern.elements.forEach((e) => collectPattern(e, names));
  else if (pattern.type === 'AssignmentPattern') collectPattern(pattern.left, names);
  else if (pattern.type === 'RestElement') collectPattern(pattern.argument, names);
}
/** Hoist var, function and class names through blocks but not through functions. */
function hoist(nodes, names) {
  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue;
    if (node.type === 'VariableDeclaration') node.declarations.forEach((d) => collectPattern(d.id, names));
    else if (node.type === 'FunctionDeclaration' && node.id) names.add(node.id.name);
    else if (node.type === 'ClassDeclaration' && node.id) names.add(node.id.name);
    else if (node.type === 'BlockStatement') hoist(node.body, names);
    else if (node.type === 'IfStatement') hoist([node.consequent, node.alternate].filter(Boolean), names);
    else if (node.type === 'ForStatement') hoist([node.init, node.body].filter(Boolean), names);
    else if (node.type === 'ForInStatement' || node.type === 'ForOfStatement') hoist([node.left, node.body], names);
    else if (node.type === 'WhileStatement' || node.type === 'DoWhileStatement') hoist([node.body], names);
    else if (node.type === 'TryStatement') {
      hoist([node.block, node.handler && node.handler.body, node.finalizer].filter(Boolean), names);
      if (node.handler && node.handler.param) collectPattern(node.handler.param, names);
    } else if (node.type === 'SwitchStatement') node.cases.forEach((c) => hoist(c.consequent, names));
    else if (node.type === 'LabeledStatement') hoist([node.body], names);
  }
}
function scopeOf(fn) {
  const names = new Set();
  (fn.params || []).forEach((p) => collectPattern(p, names));
  if (fn.id && fn.id.name) names.add(fn.id.name);
  const body = fn.body && fn.body.type === 'BlockStatement' ? fn.body.body : [];
  hoist(body, names);
  names.add('arguments');
  return names;
}

function check(file) {
  const source = readFileSync(join(specsDir, file), 'utf8');
  const tree = parse(source, { ecmaVersion: 2020, sourceType: 'script', locations: true });
  const problems = [];
  const scopes = [new Set()];
  hoist(tree.body, scopes[0]);

  function known(name) {
    return ALLOWED.has(name) || scopes.some((scope) => scope.has(name));
  }
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (typeof node.type !== 'string') return;
    if (FUNCTIONS.has(node.type)) {
      (node.params || []).forEach(visit);
      scopes.push(scopeOf(node));
      visit(node.body);
      scopes.pop();
      return;
    }
    if (node.type === 'MemberExpression' && !node.computed) {
      visit(node.object);
      return;
    }
    if (node.type === 'Property' && !node.computed) {
      visit(node.value);
      return;
    }
    if ((node.type === 'AssignmentExpression' && node.left.type === 'Identifier')
      || (node.type === 'UpdateExpression' && node.argument.type === 'Identifier')) {
      const target = node.type === 'AssignmentExpression' ? node.left : node.argument;
      if (!known(target.name)) {
        problems.push(`line ${node.loc.start.line}: assigns to undeclared "${target.name}"`);
      }
    }
    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'start' || key === 'end' || key === 'range') continue;
      visit(node[key]);
    }
  }
  visit(tree.body);
  return problems;
}

const only = process.argv[2];
const files = readdirSync(specsDir)
  .filter((f) => f.endsWith('.js'))
  .filter((f) => !only || f === `${only}.js` || f === only);
let bad = 0;
for (const file of files.sort()) {
  const problems = check(file);
  if (problems.length) {
    bad += 1;
    console.log(`FAIL ${file}`);
    problems.forEach((p) => console.log(`  - ${p}`));
  } else {
    console.log(`ok   ${file}`);
  }
}
if (bad) {
  console.log(`${bad} spec(s) assign to a name they never declare.`);
  process.exit(1);
}
