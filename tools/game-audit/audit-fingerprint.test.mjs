// Tests for the fingerprint that lets live-games-audit skip its browser part.
// A wrong "unchanged" here silently skips an audit, so every input must move the hash.
// Most tests start the script the way the workflow does, as a command.
//   node --test tools/game-audit/audit-fingerprint.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { APP_INPUTS, GENERATED_DIRS, SPEC_DIR } from './audit-fingerprint.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(HERE, 'audit-fingerprint.mjs');

/** A small app and harness with every kind of file the audit reads. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'audit-fingerprint-'));
  const app = join(root, 'app');
  const tools = join(root, 'tools');
  const put = (path, body) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
  };
  put(join(app, 'src/games/engine/engine.js'), 'window.__lesson = {};');
  put(join(app, 'src/games/engine/engine.css'), '#app{display:block}');
  put(join(app, 'src/games/engine/fonts.css'), "@font-face{src:url('./fonts/math.woff2')}");
  put(join(app, 'src/games/engine/mascot.html'), '<div id="float"></div>');
  put(join(app, 'src/games/engine/fonts/math.woff2'), 'math');
  put(join(app, 'src/games/specs/one.js'), 'spec one');
  put(join(app, 'src/games/specs/two.js'), 'spec two');
  put(join(app, 'src/games/specs/other.js'), 'a game outside the suite');
  put(join(app, 'src/lib/eliyahuGames.ts'), "slug: 'one', theme: BLUE");
  put(join(app, 'public/fonts/heebo.woff2'), 'heebo');
  put(join(app, 'src/pages/index.astro'), 'the home page');
  put(join(app, 'node_modules/puppeteer-core/package.json'), '{"version":"25.12.0"}');
  put(join(tools, 'live_audit.sh'), 'echo audit');
  put(join(tools, 'shots-live.mjs'), 'shots');
  put(join(tools, 'flows/one.mjs'), 'export default 1;');
  return { root, app, tools, put, drop: () => rmSync(root, { recursive: true, force: true }) };
}

const DEFAULT_EXTRA = ['browser=143', 'workflow=abc'];

function run(fx, { slugs = ['one', 'two'], extra = DEFAULT_EXTRA, script = SCRIPT, more = [] } = {}) {
  const args = [script, '--app', fx.app, '--tools', fx.tools, ...extra.flatMap((text) => ['--extra', text]), ...more, ...slugs];
  const result = spawnSync(process.execPath, args, { encoding: 'utf8' });
  return { code: result.status, out: result.stdout.trim(), err: result.stderr };
}

const hashOf = (fx, options) => {
  const result = run(fx, options);
  assert.equal(result.code, 0, result.err);
  assert.match(result.out, /^[0-9a-f]{64}$/);
  return result.out;
};

function withFixture(body) {
  const fx = fixture();
  try {
    return body(fx);
  } finally {
    fx.drop();
  }
}

test('the same files give the same fingerprint', () => withFixture((fx) => {
  assert.equal(hashOf(fx), hashOf(fx));
}));

test('every file the audit reads moves the fingerprint', () => withFixture((fx) => {
  const changes = {
    'the engine script': ['app', 'src/games/engine/engine.js'],
    'the engine stylesheet': ['app', 'src/games/engine/engine.css'],
    'the font stylesheet': ['app', 'src/games/engine/fonts.css'],
    'the mascot markup': ['app', 'src/games/engine/mascot.html'],
    'an engine font': ['app', 'src/games/engine/fonts/math.woff2'],
    'a site font': ['app', 'public/fonts/heebo.woff2'],
    'the themes file': ['app', 'src/lib/eliyahuGames.ts'],
    'the spec of the first game': ['app', 'src/games/specs/one.js'],
    'the spec of the second game': ['app', 'src/games/specs/two.js'],
    'the audit driver': ['tools', 'live_audit.sh'],
    'the screenshot script': ['tools', 'shots-live.mjs'],
    'a flow': ['tools', 'flows/one.mjs'],
  };
  const seen = new Set([hashOf(fx)]);
  for (const [what, [where, path]] of Object.entries(changes)) {
    const file = join(fx[where], path);
    writeFileSync(file, `${readFileSync(file, 'utf8')} changed`);
    const value = hashOf(fx);
    assert.ok(!seen.has(value), what);
    seen.add(value);
  }
  fx.put(join(fx.app, 'src/games/engine/new-part.js'), 'a new engine file');
  assert.ok(!seen.has(hashOf(fx)), 'a new engine file');
}));

test('the other inputs move the fingerprint', () => withFixture((fx) => {
  const baseline = hashOf(fx);
  const others = {
    'the browser version': hashOf(fx, { extra: ['browser=144', 'workflow=abc'] }),
    'the workflow file': hashOf(fx, { extra: ['browser=143', 'workflow=abd'] }),
    'one game fewer': hashOf(fx, { slugs: ['one'] }),
    'another game': hashOf(fx, { slugs: ['one', 'other'] }),
  };
  fx.put(join(fx.app, 'node_modules/puppeteer-core/package.json'), '{"version":"25.13.0"}');
  others['the puppeteer-core version'] = hashOf(fx);
  for (const [what, value] of Object.entries(others)) assert.notEqual(value, baseline, what);
  assert.equal(new Set(Object.values(others)).size, Object.keys(others).length);
}));

test('files the audit does not read leave the fingerprint alone', () => withFixture((fx) => {
  const baseline = hashOf(fx);
  fx.put(join(fx.app, 'src/games/specs/other.js'), 'a game outside the suite, changed');
  fx.put(join(fx.app, 'src/pages/index.astro'), 'the home page, changed');
  fx.put(join(fx.app, 'src/lib/other.ts'), 'another library file');
  assert.equal(hashOf(fx), baseline);
}));

test('what the audit writes into the harness directory leaves the fingerprint alone', () => withFixture((fx) => {
  const baseline = hashOf(fx);
  for (const dir of GENERATED_DIRS) fx.put(join(fx.tools, dir, 'one', 'output.txt'), 'written by the audit');
  assert.equal(hashOf(fx), baseline);
  // Only at the top level: a folder of the same name deeper down is harness.
  fx.put(join(fx.tools, 'flows', 'pages', 'helper.mjs'), 'a helper');
  assert.notEqual(hashOf(fx), baseline);
}));

test('a missing input is an error, not a fingerprint', () => {
  const missing = {
    'a spec of the suite': 'src/games/specs/two.js',
    'the themes file': 'src/lib/eliyahuGames.ts',
    'the engine folder': 'src/games/engine',
    'the fonts folder': 'public/fonts',
    'puppeteer-core': 'node_modules/puppeteer-core/package.json',
  };
  for (const [what, path] of Object.entries(missing)) {
    withFixture((fx) => {
      rmSync(join(fx.app, path), { recursive: true });
      const result = run(fx);
      assert.equal(result.code, 1, what);
      assert.equal(result.out, '', what);
      assert.match(result.err, /audit-fingerprint: /, what);
    });
  }
});

test('bad arguments are an error, not a fingerprint', () => withFixture((fx) => {
  for (const options of [{ slugs: [] }, { more: ['--unknown'] }, { more: ['--json'] , slugs: [] }]) {
    const result = run(fx, options);
    assert.equal(result.code, 1);
    assert.equal(result.out, '');
  }
}));

test('--json records what was hashed', () => withFixture((fx) => {
  const file = join(fx.root, 'out.json');
  const value = hashOf(fx, { more: ['--json', file] });
  const recorded = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(recorded.fingerprint, value);
  assert.deepEqual(recorded.slugs, ['one', 'two']);
  assert.deepEqual(recorded.extra, DEFAULT_EXTRA);
  assert.equal(recorded.puppeteerCore, '25.12.0');
  assert.deepEqual(recorded.game.map((entry) => entry.path), [
    'src/games/engine/engine.css', 'src/games/engine/engine.js', 'src/games/engine/fonts/math.woff2',
    'src/games/engine/fonts.css', 'src/games/engine/mascot.html', 'src/lib/eliyahuGames.ts',
    'public/fonts/heebo.woff2', 'src/games/specs/one.js', 'src/games/specs/two.js',
  ]);
  assert.deepEqual(recorded.harness.map((entry) => entry.path), ['flows/one.mjs', 'live_audit.sh', 'shots-live.mjs']);
}));

test('the script also works when it is started through a symlink', () => withFixture((fx) => {
  const link = join(fx.root, 'linked-fingerprint.mjs');
  symlinkSync(SCRIPT, link);
  assert.equal(hashOf(fx, { script: link }), hashOf(fx));
}));

test('the fingerprint covers every path shots-live.mjs reads under the app', () => {
  const source = readFileSync(join(HERE, 'shots-live.mjs'), 'utf8');
  // shots-live.mjs names its inputs as join(APP, '<path>'...) and join(eng, '<name>'...),
  // where eng is the engine folder.
  const underApp = [...source.matchAll(/join\(APP,\s*'([^']+)'/g)].map((hit) => hit[1]);
  const covered = (path) => [...APP_INPUTS, SPEC_DIR].some((input) => path === input || path.startsWith(`${input}/`));
  // package.json only locates node_modules; the version of puppeteer-core is hashed instead.
  const uncovered = underApp.filter((path) => path !== 'package.json' && !covered(path));
  assert.deepEqual(uncovered, [], 'add these to APP_INPUTS in audit-fingerprint.mjs');
  assert.ok(underApp.includes('src/games/engine') && underApp.includes('src/lib/eliyahuGames.ts'));
  assert.match(source, /const eng = join\(APP, 'src\/games\/engine'\)/);
  // Nothing else in the page it builds comes from outside those paths.
  const fileUrls = [...source.matchAll(/pathToFileURL\(join\((\w+),/g)].map((hit) => hit[1]);
  assert.deepEqual([...new Set(fileUrls)].sort(), ['APP', 'eng']);
});
