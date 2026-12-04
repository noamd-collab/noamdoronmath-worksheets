// Run against the game catalogue belonging to the checked-out release.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { parseHTML } from 'linkedom';

const production = 'https://www.noamdoronmath.co.il';
const catalog = '/teachers/games';
const pythagoras = '/games/eliyahu-pythagoras';
const kefel = '/games/kefel-mekutsar-2';

function privateResponse(response) {
  return /(?:^|,)\s*no-store\b/i.test(response.headers.get('cache-control') || '') &&
    /(?:^|,)\s*cookie\s*(?:,|$)/i.test(response.headers.get('vary') || '');
}

async function batch(items, run) {
  // Bound concurrent reads on Wix and on the teacher subscription service.
  for (let i = 0; i < items.length; i += 4) {
    await Promise.all(items.slice(i, i + 4).map(run));
  }
}

// Inspect the redirect itself. Following it to a 200 login page cannot prove access.
export async function guestProtected(base, path, target, alias, fetcher = fetch) {
  const request = next => fetcher(new URL(next, base), { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  let response = await request(path);
  let location = new URL(response.headers.get('location') || '/', base);
  if (alias && [301, 302, 307, 308].includes(response.status) && location.href === new URL(alias, base).href) {
    await response.body?.cancel();
    response = await request(alias);
    location = new URL(response.headers.get('location') || '/', base);
  }
  const valid = response.status === 303 && privateResponse(response) &&
    location.origin === new URL(base).origin && location.pathname === '/teachers/login' &&
    location.searchParams.get('returnTo') === target;
  await response.body?.cancel();
  return valid;
}

// Exercise both equation generators from the reviewed local spec. This check
// also runs when the live site has no subscriber session configured for QA.
export function balanceBonusUsesBothSides(source) {
  for (const random of [0.25, 0.75]) {
    const { document } = parseHTML('<html><body><div id="bonus"></div></body></html>');
    const box = document.getElementById('bonus');
    const math = Object.create(Math);
    math.random = () => random;
    const game = { m: String, palette: {}, boot: spec => spec.bonus.setup(box, { sfx() {} }) };
    runInNewContext(source, { window: { NoamGame: game }, Math: math }, { timeout: 2000 });
    const sides = box.querySelector('[data-eq]').textContent.split('=');
    if (sides.length !== 2 || !sides.every(side => side.includes('x'))) return false;
    const check = box.querySelector('[data-check]');
    check.click();
    if (!box.querySelector('[data-ok]').textContent.includes('לא שווים')) return false;
    // At these fixed draws the parenthesized equation has root −3; the linear one has root 7.
    const root = random === 0.25 ? -3 : 7;
    const adjust = box.querySelector(`[data-d="${Math.sign(root)}"]`);
    for (let step = 0; step < Math.abs(root); step++) adjust.click();
    check.click();
    if (!box.querySelector('[data-ok]').textContent.includes('שני הצדדים שווים')) return false;
  }
  return true;
}

export async function auditPaidGames({ app, base, check }) {
  const specDir = join(app, 'src/games/specs');
  const manifest = JSON.parse(readFileSync(join(app, 'src/data/teacher-game-files.json'), 'utf8'));
  const slugs = Object.keys(manifest).filter(slug => slug !== 'eliyahu-pythagoras');
  const engine = slugs.map(slug => '/games/' + slug);
  const gamePaths = [...engine, pythagoras, kefel];
  const paths = [
    [catalog, catalog], ['/games', catalog, catalog],
    ...gamePaths.map(path => [path, path]),
    ...[...engine, pythagoras].map(path => [path + '/play', path]),
    [pythagoras + '.html', pythagoras, pythagoras + '/play'],
  ];
  const failed = [];
  await batch(paths, async ([path, target, alias]) => {
    if (!await guestProtected(base, path, target, alias)) failed.push(path);
  });
  check('guest access: catalog, every wrapper and play document, including old links', !failed.length,
    failed.length ? 'unexpected response at ' + failed.join(', ') : gamePaths.length + ' games, ' + paths.length + ' protected addresses');

  // The generic engine and its stylesheet remain shared public assets. Compare
  // their shipped bytes to the local build, as the public-games audit did.
  const assetsDir = ['dist/_astro', 'dist/client/_astro'].map(dir => join(app, dir)).find(existsSync);
  const assets = assetsDir ? readdirSync(assetsDir).filter(name => /^engine\.[\w-]+\.(css|js)$/.test(name)) : [];
  let engineOk = false, cssOk = false;
  for (const name of assets) {
    const built = readFileSync(join(assetsDir, name));
    if (name.endsWith('.js') && !built.includes('window.__lesson')) continue;
    const response = await fetch(new URL('/_astro/' + name, base), { redirect: 'error', signal: AbortSignal.timeout(15000) });
    const matches = response.status === 200 && Buffer.from(await response.arrayBuffer()).equals(built);
    if (name.endsWith('.js')) engineOk = matches;
    else cssOk = matches;
  }
  check('live shared game engine and stylesheet match the pinned build', engineOk && cssOk, 'checked compiled JS and CSS');

  // A broken upload can leave redirect tests green while every paying teacher gets a 503.
  // The bundle uses random encryption on every build; compare its format and length.
  const missingAssets = [];
  await batch(Object.entries(manifest), async ([slug, { sha256 }]) => {
    const path = '/teachers/sealed/' + sha256 + '.bin';
    const built = readFileSync(join(app, 'public', path));
    const response = await fetch(new URL(path, base), { redirect: 'error', signal: AbortSignal.timeout(15000) });
    const bytes = Buffer.from(await response.arrayBuffer());
    if (response.status !== 200 || bytes.length !== built.length ||
        !bytes.subarray(0, 5).equals(Buffer.from('NDTF1'))) missingAssets.push(slug);
  });
  check('live encrypted game assets match the build format and size', !missingAssets.length,
    missingAssets.length ? 'unexpected asset for ' + missingAssets.join(', ') : Object.keys(manifest).length + ' sealed assets');

  const bonus = readFileSync(join(specDir, 'maznayim-2.js'), 'utf8');
  check('pinned balance game: bonus labels and both-sides equations', bonus.split('מכונת המשוואות').length === 3 &&
    balanceBonusUsesBothSides(bonus), 'checked equations and answer feedback in both bonus modes');

  const cookie = process.env.GAMES_QA_SUBSCRIBER_SESSION;
  if (!cookie || base !== production) {
    console.log('Live subscriber gameplay was not checked. The browser and keyboard suite uses the pinned game sources.');
    return;
  }

  // The existing teacher session is used only at the fixed production origin.
  // Never forward it to a redirect, analytics, previews or workflow input hosts.
  if (!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/.test(cookie)) {
    check('subscriber session', false, 'configured QA session has an invalid format');
    return;
  }
  const memberPage = async path => {
    const response = await fetch(new URL(path, production), {
      redirect: 'manual', headers: { Cookie: '__Host-noam_teacher_session=' + cookie },
      signal: AbortSignal.timeout(20000),
    });
    if (response.status !== 200 || !privateResponse(response)) {
      await response.body?.cancel();
      return '';
    }
    return response.text();
  };
  const catalogHtml = await memberPage(catalog);
  const catalogOk = gamePaths.every(path => catalogHtml.includes('href="' + path + '"'));
  check('subscriber catalog', catalogOk, gamePaths.length + ' game links expected');
  if (!catalogOk) return;

  const badBodies = [];
  await batch(slugs, async slug => {
    const body = await memberPage('/games/' + slug + '/play');
    const spec = readFileSync(join(specDir, slug + '.js'), 'utf8').trim();
    if (!body.includes(spec.replace(/<\/script/gi, match => '<\\/' + match.slice(2)))) badBodies.push(slug);
  });
  const legacyBody = readFileSync(join(app, 'src/games/legacy/eliyahu-pythagoras.html'), 'utf8');
  if (await memberPage(pythagoras + '/play') !== legacyBody) badBodies.push('eliyahu-pythagoras');
  if (!(await memberPage(kefel)).includes('data-lesson="kefel-mekutsar"')) badBodies.push('kefel-mekutsar-2');
  check('subscriber play documents match the pinned games', !badBodies.length,
    badBodies.length ? 'unexpected body for ' + badBodies.join(', ') : gamePaths.length + ' games');
}
