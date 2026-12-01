#!/usr/bin/env node
// Fingerprint of everything the browser part of the audit reads.
//
// In the workflow (CI_USE_VERIFIED_PAGES=1) the ENGINE browser part of live_audit.sh never loads
// the live site. shots-live.mjs builds each game page from the checked-out release: the
// engine folder, the game's spec, its theme in eliyahuGames.ts and the fonts. page_audit.mjs
// and drag_probe.mjs open that same file. The verdict therefore depends only on those
// files, on this harness, on puppeteer-core and on the browser. This script reduces them
// to one hash. The workflow stores the verdict of every browser audit under that hash, and
// a publish that leaves the hash unchanged skips a browser audit that already passed.
//
//   node audit-fingerprint.mjs --app <headless/astro-poc> --tools <dir>
//        [--extra <text>]... [--json <file>] <slug> [<slug> ...]
//
// It prints the fingerprint on stdout and writes nothing but the --json file. It exits 1
// when something the audit reads is missing, so the caller falls back to running the audit.
//
// When shots-live.mjs starts reading another file, add it to APP_INPUTS below. A test
// compares the two lists.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// What shots-live.mjs reads under the app directory, apart from one spec per game.
export const APP_INPUTS = ['src/games/engine', 'src/lib/eliyahuGames.ts', 'public/fonts'];
export const SPEC_DIR = 'src/games/specs';
// Output of the audit itself, including the page that shots-live.mjs builds under pages/.
// Everything else under the harness directory is an input.
export const GENERATED_DIRS = ['shots-live', 'audit-live', 'verify-live', 'contact', 'pages', 'node_modules', 'catalog-results', 'mobile-smoke', '__pycache__'];

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const posix = (path) => path.split(sep).join('/');

/** Every file under `start` (a file or a folder), as paths relative to `root`, with its hash. */
export function fileEntries(root, start, skipTopLevel = []) {
  const base = resolve(root);
  const first = resolve(base, start);
  if (!existsSync(first)) throw new Error(`missing: ${first}`);
  const entries = [];
  const walk = (path, depth) => {
    const info = statSync(path);
    if (info.isDirectory()) {
      for (const name of readdirSync(path).sort()) {
        if (depth === 0 && skipTopLevel.includes(name)) continue;
        walk(join(path, name), depth + 1);
      }
    } else if (info.isFile()) {
      entries.push({ path: posix(relative(base, path)), sha256: sha256(readFileSync(path)) });
    }
  };
  walk(first, 0);
  return entries;
}

/** The version of puppeteer-core the audit will load, the way shots-live.mjs finds it. */
export function puppeteerCoreVersion(appDir) {
  const manifest = join(resolve(appDir), 'node_modules', 'puppeteer-core', 'package.json');
  if (!existsSync(manifest)) throw new Error(`missing: ${manifest}`);
  const { version } = JSON.parse(readFileSync(manifest, 'utf8'));
  if (!version) throw new Error(`no version in ${manifest}`);
  return version;
}

/** The fingerprint and everything it was computed from. */
export function measure({ app, tools, slugs, extra = [] }) {
  if (!slugs.length) throw new Error('no game slugs');
  const game = [
    ...APP_INPUTS.flatMap((input) => fileEntries(app, input)),
    ...slugs.flatMap((slug) => fileEntries(app, join(SPEC_DIR, `${slug}.js`))),
  ];
  const harness = fileEntries(tools, '.', GENERATED_DIRS);
  const puppeteerCore = puppeteerCoreVersion(app);
  const lines = [
    'live-games-audit fingerprint v2',
    ...slugs.map((slug) => ['slug', slug].join('\t')),
    ...game.map((file) => ['game', file.path, file.sha256].join('\t')),
    ...harness.map((file) => ['harness', file.path, file.sha256].join('\t')),
    ['puppeteer-core', puppeteerCore].join('\t'),
    ...extra.map((text) => ['extra', text].join('\t')),
  ];
  return { fingerprint: sha256(lines.join('\n')), slugs, extra, puppeteerCore, game, harness };
}

function parseArgs(argv) {
  const options = { extra: [], slugs: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      index += 1;
      if (index >= argv.length) throw new Error(`${arg} needs a value`);
      return argv[index];
    };
    if (arg === '--app') options.app = value();
    else if (arg === '--tools') options.tools = value();
    else if (arg === '--json') options.json = value();
    else if (arg === '--extra') options.extra.push(value());
    else if (arg.startsWith('--')) throw new Error(`unknown option ${arg}`);
    else options.slugs.push(arg);
  }
  if (!options.app || !options.tools || options.slugs.length === 0) {
    throw new Error('usage: audit-fingerprint.mjs --app <dir> --tools <dir> [--extra <text>]... [--json <file>] <slug>...');
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const result = measure(options);
  if (options.json) writeFileSync(options.json, `${JSON.stringify(result, null, 2)}\n`);
  console.error(
    `fingerprint ${result.fingerprint}: ${result.slugs.length} games, ${result.game.length} game files, `
    + `${result.harness.length} harness files, puppeteer-core ${result.puppeteerCore}`,
  );
  console.log(result.fingerprint);
}

// Compare real paths: Node resolves a symlinked script before it sets import.meta.url.
const invoked = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : '';
if (invoked === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    main();
  } catch (error) {
    console.error(`audit-fingerprint: ${error.message}`);
    process.exit(1);
  }
}
