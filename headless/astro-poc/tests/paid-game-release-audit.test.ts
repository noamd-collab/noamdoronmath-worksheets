import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { balanceBonusUsesBothSides, guestProtected } from '../scripts/audit-paid-game-release.mjs';

const origin = 'https://games.example';
const game = '/games/maznayim';
const location = '/teachers/login?returnTo=' + encodeURIComponent(game);
const privateHeaders = { 'cache-control': 'private, no-store', vary: 'Cookie' };

test('the upgraded balance bonus displays x on both sides and recognizes its solutions', () => {
  const spec = readFileSync(new URL('../src/games/specs/maznayim-2.js', import.meta.url), 'utf8');
  assert.equal(balanceBonusUsesBothSides(spec), true);
  assert.equal(balanceBonusUsesBothSides(spec.replace("coef(q.d) + sg(q.e)", "sn(q.e)")), false);
});

test('the release audit distinguishes a private login redirect from a playable or cacheable response', async () => {
  const check = (reply: Response) => guestProtected(origin, game + '/play', game, undefined, () => reply);
  assert.equal(await check(new Response(null, { status: 303, headers: { ...privateHeaders, location } })), true);
  assert.equal(await check(new Response('<h1>login</h1>', { status: 200 })), false);
  assert.equal(await check(new Response(null, { status: 303, headers: { location } })), false);
  assert.equal(await check(new Response(null, {
    status: 303, headers: { ...privateHeaders, location: 'https://other.example' + location },
  })), false);
});

test('a retired address may redirect once to its declared local replacement before login', async () => {
  const paths: string[] = [];
  const result = await guestProtected(origin, '/games', '/teachers/games', '/teachers/games', (url: URL) => {
    paths.push(url.pathname);
    if (url.pathname === '/games') return new Response(null, { status: 308, headers: { location: '/teachers/games' } });
    return new Response(null, {
      status: 303, headers: { ...privateHeaders, location: '/teachers/login?returnTo=%2Fteachers%2Fgames' },
    });
  });
  assert.equal(result, true);
  assert.deepEqual(paths, ['/games', '/teachers/games']);
});
