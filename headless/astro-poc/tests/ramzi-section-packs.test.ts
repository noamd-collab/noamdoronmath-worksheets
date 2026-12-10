import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { generateSectionPacks, verifyBuiltSectionPacks } from '../scripts/lib/section-asset-packs.mjs';
import { createSectionAssetResponder } from '../src/lib/sectionAssetResponse';

const production = 'https://www.noamdoronmath.co.il';
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('all packed public section JSON and JPEG endpoints preserve the exact original bytes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ramzi-parity-'));
  try {
    const publicData = join(root, 'public/noam-ai');
    await mkdir(publicData, {recursive:true});
    for (const dir of ['section-chat','section-figures']) {
      await symlink(join(process.cwd(),'public/noam-ai',dir), join(publicData,dir));
    }
    const generated = await generateSectionPacks(root);
    const descriptors = JSON.parse(await readFile(join(root,'src/generated/section-asset-packs.json'),'utf8'));
    const respond = createSectionAssetResponder(descriptors, async (url, options) => {
      const destination = new URL(String(url));
      assert.equal(destination.origin, production);
      assert.match(destination.pathname, /^\/noam-ai\/section-packs\/[a-f0-9]{64}\.bin$/);
      assert.equal(options?.credentials,'omit');
      assert.equal(options?.redirect,'error');
      return new Response(await readFile(join(root,'public',destination.pathname)));
    });
    let count = 0;
    for (const [dir, kind] of [['section-chat','json'],['section-figures','jpg']] as const) {
      for (const name of (await readdir(join(publicData,dir))).sort()) {
        const response = await respond(kind, name, new Request(production + '/noam-ai/' + dir + '/' + name));
        assert.equal(response.status,200,name);
        assert.equal(response.headers.get('Content-Type'),kind === 'jpg' ? 'image/jpeg' : 'application/json; charset=utf-8');
        const output = Buffer.from(await response.arrayBuffer());
        assert.deepEqual(output,await readFile(join(publicData,dir,name)),name);
        if (kind === 'jpg') assert.equal(digest(output) + '.jpg',name);
        count++;
      }
    }
    assert.equal(count, generated.sectionAssets);
    assert.ok(generated.sectionPacks <= 256);
  } finally { await rm(root,{recursive:true,force:true}); }
});

test('a corrupt or untrusted shard fails closed, an unknown file stays missing and a later fetch can recover', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ramzi-shard-'));
  try {
    const doc = '11'.repeat(16) + '.json';
    const image = Buffer.from([255,216,255,217]);
    const figure = digest(image)+'.jpg';
    for (const base of ['public','dist']) {
      for (const [dir,name,bytes] of [['section-chat',doc,Buffer.from('{"hello":"שלום"}\r\n')],['section-figures',figure,image]] as const) {
        await mkdir(join(root,base,'noam-ai',dir),{recursive:true});
        await writeFile(join(root,base,'noam-ai',dir,name),bytes);
      }
    }
    await generateSectionPacks(root);
    const packs = 'noam-ai/section-packs';
    await mkdir(join(root,'dist',packs),{recursive:true});
    for (const name of await readdir(join(root,'public',packs))) {
      await copyFile(join(root,'public',packs,name),join(root,'dist',packs,name));
    }
    const {descriptor,paths} = await verifyBuiltSectionPacks(root);
    assert.equal(paths.length,2);
    let attempts = 0;
    const respond = createSectionAssetResponder(descriptor, async url => {
      attempts++;
      const bytes = await readFile(join(root,'public',new URL(String(url)).pathname));
      if (attempts===1) bytes[bytes.length-1] ^= 1;
      return new Response(bytes);
    });
    const trusted = new Request(production);
    assert.equal((await respond('json',doc,new Request('https://unrelated.invalid'))).status,503);
    assert.equal((await respond('jpg',doc,trusted)).status,404);
    assert.equal(attempts,0);
    assert.equal((await respond('json',doc,trusted)).status,503);
    assert.equal((await respond('json',doc,trusted)).status,200);
    assert.equal((await respond('json','11'+'00'.repeat(15)+'.json',trusted)).status,404);
    assert.equal(attempts,2);
    await writeFile(join(root,'dist/noam-ai/section-chat',doc),'edited');
    await assert.rejects(verifyBuiltSectionPacks(root), /changed after generation/);
  } finally { await rm(root,{recursive:true,force:true}); }
});

test('small neighboring prefixes share a pack and oversized pairs retain independent digests', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ramzi-paired-packs-'));
  try {
    const publicData = join(root, 'public/noam-ai');
    const chat = join(publicData, 'section-chat');
    const figures = join(publicData, 'section-figures');
    await mkdir(chat, {recursive:true});
    await mkdir(figures, {recursive:true});
    const image = Buffer.from([255,216,255,217]);
    await writeFile(join(figures, digest(image) + '.jpg'), image);
    const file = (prefix: string) => join(chat, prefix + '0'.repeat(30) + '.json');
    for (const prefix of ['10','11']) await writeFile(file(prefix), JSON.stringify({prefix}));
    // The two bodies fit in 512 KiB together, but their index and header do not.
    for (const prefix of ['12','13']) await writeFile(file(prefix), JSON.stringify('x'.repeat(256 * 1024 - 16)));
    const generate = async () => {
      await generateSectionPacks(root);
      return JSON.parse(await readFile(join(root, 'src/generated/section-asset-packs.json'), 'utf8'));
    };
    const before = await generate();
    assert.deepEqual(before['10'], before['11']);
    assert.notEqual(before['12'].sha256, before['13'].sha256);
    await writeFile(file('11'), JSON.stringify({updated:true}));
    const after = await generate();
    assert.deepEqual(after['10'], after['11']);
    assert.notEqual(after['10'].sha256, before['10'].sha256);
    assert.deepEqual(after['12'], before['12']);
    assert.deepEqual(after['13'], before['13']);
    const packed = await readdir(join(publicData, 'section-packs'));
    assert.ok(!packed.includes(before['10'].sha256 + '.bin'));
    assert.ok(packed.includes(after['10'].sha256 + '.bin'));
  } finally { await rm(root,{recursive:true,force:true}); }
});
