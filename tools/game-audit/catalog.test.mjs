import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {games,selectGames} from './catalog.mjs';
test('54 unique live catalog entries, 52 engine and 2 legacy',()=>{
 assert.equal(games.length,54);assert.equal(new Set(games.map(g=>g.slug)).size,54);
 assert.equal(games.filter(g=>g.engine==='engine').length,52);
 assert.equal(games.filter(g=>g.engine==='legacy').length,2);
 assert.equal(games.filter(g=>g.previousSuite).length,21);
});
test('parabola first; explicit subsets and invalid slugs',()=>{
 assert.equal(selectGames()[0].slug,'maabadat-haparabolot');
 assert.equal(selectGames('maznayim-2,maabadat-haparabolot')[0].slug,'maabadat-haparabolot');
 assert.throws(()=>selectGames('not-a-game'));
});
test('native legacy URLs and complete catalog metadata',()=>{
 assert.equal(games.find(g=>g.slug==='kefel-mekutsar-2').playPath,'/games/kefel-mekutsar-2');
 for(const g of games){assert.ok(g.title&&g.grade&&g.url&&g.playPath);assert.ok(g.playPath.startsWith('/games/'));}
});
for(const g of games)test(`flow contract ${g.slug}`,async()=>{
 const url=new URL(`./flows/${g.slug}.mjs`,import.meta.url);
 const source=fs.readFileSync(url,'utf8');
 assert.ok(source.length>300,'a scaffold is not a flow');
 assert.ok(!/\.__lesson\.goStep\s*\(/.test(source),'full flow must not jump steps');
 assert.ok(!/__lesson\.state\.[\w.]+\s*=(?!=)/.test(source),'full flow must not write engine state');
 const mod=await import(url.href);assert.equal(typeof mod.default,'function');
 if(g.engine==='legacy'){assert.equal(mod.auditMeta?.expectedScore,300);assert.equal(typeof mod.verifyFinal,'function');assert.ok(mod.auditMeta.localPath);}
});
