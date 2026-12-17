import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createWordFigureResponder } from '../src/lib/teacherWordFigure';
import { baselineRoutesFromManifest, finalizeNativeSvg, generateNativeSvg, matchesRoute, projectRoot, sha256 } from '../scripts/bundle-native-svg.mjs';
import { collectWordFigurePacks, generateWordFigurePacks, verifyBuiltWordFigurePacks, wordFigurePrefix, wordFigureRoute } from '../scripts/lib/teacher-word-figure-packs.mjs';

const origin = 'https://www.noamdoronmath.co.il';
const request = new Request(origin + '/teachers/word-figures/test.png');

test('every original Word figure is served byte for byte at its existing scoped or canonical URL', async () => {
  const directory = join(projectRoot, 'public');
  const { paths, descriptor, packs } = await collectWordFigurePacks(directory);
  assert.ok(paths.length > 3500 && packs.size <= 64);
  let requests = 0;
  const respond = createWordFigureResponder(descriptor, async (url, init) => {
    requests++;
    assert.match(String(url), /^https:\/\/www\.noamdoronmath\.co\.il\/teachers\/word-packs\/[a-f0-9]{64}\.bin$/);
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.redirect, 'error');
    return new Response(new Uint8Array(packs.get(String(url).split('/').pop())));
  });
  // Exercise each shard in turn, including multiple URLs sharing one fetch.
  const assets: string[] = paths.map((path: string) => path.slice(wordFigurePrefix.length));
  assets.sort((a, b) => a.slice(-68).localeCompare(b.slice(-68)));
  for (const asset of assets) {
    const response = await respond(asset, request);
    assert.equal(response.status, 200, asset);
    assert.equal(response.headers.get('Content-Type'), 'image/png');
    assert.match(response.headers.get('Cache-Control')!, /immutable/);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(response.headers.get('ETag'), '"' + sha256(bytes) + '"');
    assert.deepEqual(bytes, await readFile(join(directory, wordFigurePrefix, asset)));
  }
  assert.equal(requests, packs.size);
});

test('Word image requests reject traversal and unapproved origins, then recover after a corrupt pack', async () => {
  const { paths, descriptor, packs } = await collectWordFigurePacks(join(projectRoot, 'public'));
  const asset = paths[0].slice(wordFigurePrefix.length);
  let requests = 0;
  const respond = createWordFigureResponder(descriptor, async url => {
    const data = new Uint8Array(packs.get(String(url).split('/').pop()));
    if (++requests === 1) data[data.length - 1] ^= 1;
    return new Response(data);
  });
  for (const name of [undefined, '', '../' + asset, 'unknown/' + asset, asset + '?', '%2f' + asset]) {
    assert.equal((await respond(name, request)).status, 404);
  }
  assert.equal((await respond(asset, new Request('https://invalid.example/'))).status, 503);
  assert.equal(requests, 0);
  const first = await Promise.all([respond(asset, request), respond(asset, request)]);
  assert.deepEqual(first.map(response => response.status), [503, 503]);
  assert.equal(requests, 1);
  const forwarded = new Request('http://internal/asset', { headers: { 'x-wix-forwarded-url': origin + '/asset' } });
  assert.equal((await respond(asset, forwarded)).status, 200);
  assert.equal(requests, 2);
});

test('Wix postbuild verifies Word PNGs, removes only built copies and sends their URLs to Astro', async () => {
  const root = await mkdtemp(join(tmpdir(), 'word-figure-deploy-'));
  try {
    const source = join(root, 'public'), dist = join(root, 'dist'), worker = join(dist, '_worker.js');
    const svg = 'noam-ai/native/G9-T40/a/figures/test.svg';
    await mkdir(join(source, 'noam-ai/native/G9-T40/a/figures'), { recursive: true });
    await writeFile(join(source, svg), '<svg/>');
    await generateNativeSvg(root);
    const original = join(projectRoot, 'public', wordFigurePrefix, 'elementary');
    const file = (await readdir(original))[0];
    const bytes = await readFile(join(original, file));
    const png = wordFigurePrefix + 'elementary/' + file;
    await mkdir(join(source, wordFigurePrefix, 'elementary'), { recursive: true });
    await writeFile(join(source, png), bytes);
    await mkdir(join(source, 'teachers/sheets'));
    await writeFile(join(source, 'teachers/sheets/keep.json'), '{}');
    await generateWordFigurePacks(root);
    await cp(source, dist, { recursive: true });
    await mkdir(worker);
    const word = await verifyBuiltWordFigurePacks(root);
    assert.ok(word);
    const routes = ['/noam-ai/native/[...asset]', wordFigureRoute, '/teachers/app'].map(route => ({
      styles: [], routeData: { route, type: 'endpoint', prerender: false, fallbackRoutes: [],
        segments: route.slice(1).split('/').map(s => [{ content: s.replace(/[\[\]]/g, ''), dynamic: s.startsWith('['), spread: s.includes('...') }]) },
    }));
    const manifest = { base: '/', routes, assets: ['/' + svg, '/' + png, '/' + word.packPaths[0], '/teachers/sheets/keep.json'],
      renderers: [], entryModules: {}, adapterName: 'test', hrefRoot: 'file:///tmp/word-test/' };
    const before = await baselineRoutesFromManifest(manifest, root);
    await writeFile(join(dist, '_routes.json'), JSON.stringify(before));
    const manifestPath = join(worker, 'manifest_test.mjs');
    await writeFile(manifestPath, [
      'function deserializeManifest(m) { m.assets = new Set(m.assets);',
      "for (const {routeData: r} of m.routes) r.pattern = new RegExp('^' + r.route.replace('[...asset]', '(.+)') + '$'); return m; }",
      'const manifest = deserializeManifest(' + JSON.stringify(manifest) + ');', 'export { manifest };',
    ].join('\n'));
    const native = await readFile(join(root, 'src/generated/native-svg-bundle.json'), 'utf8');
    const workerPath = join(worker, 'assets.mjs');
    await writeFile(workerPath, 'export default ' + native);
    await assert.rejects(finalizeNativeSvg(root, undefined, word), /Word figure pack descriptors absent/);
    await writeFile(workerPath, 'export default [' + native + ',' + JSON.stringify(word.descriptor) + ']');
    await writeFile(join(dist, png), 'incorrect');
    await assert.rejects(verifyBuiltWordFigurePacks(root), /Word figure digest changed/);
    await writeFile(join(dist, png), bytes);
    const packPath = join(dist, word.packPaths[0]), packBytes = await readFile(packPath);
    await writeFile(packPath, 'incorrect');
    await assert.rejects(verifyBuiltWordFigurePacks(root), /Word figure pack changed/);
    assert.deepEqual(await readFile(join(dist, png)), bytes);
    await writeFile(packPath, packBytes);
    const result = await finalizeNativeSvg(root, undefined, await verifyBuiltWordFigurePacks(root));
    assert.equal(result.removedWordFigures, 1);
    await assert.rejects(readFile(join(dist, png)), { code: 'ENOENT' });
    assert.deepEqual(await readFile(join(source, png)), bytes);
    assert.deepEqual(await readFile(packPath), packBytes);
    assert.equal((await readFile(manifestPath, 'utf8')).includes(file), false);
    const deployed = JSON.parse(await readFile(join(dist, '_routes.json'), 'utf8'));
    const isStatic = (path: string) => deployed.exclude.some((rule: string) => matchesRoute(rule, '/' + path));
    assert.equal(isStatic(word.packPaths[0]), true);
    assert.equal(isStatic('teachers/sheets/keep.json'), true);
    assert.equal(isStatic(png), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
