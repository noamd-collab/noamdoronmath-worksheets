import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const source=fs.readFileSync(new URL('./live_audit.sh',import.meta.url),'utf8');
const tail=source.slice(source.indexOf('rc=0\npids=()'));
for(const concurrency of [1,2,3])for(const fail of [false,true])test(`shell queue concurrency=${concurrency} failure=${fail}`,()=>{
 const script=`set -u\nTOOLS=/unused\nCONCURRENCY=${concurrency}\nSLUGS_TO_RUN=(one two three)\nrun_game() { ${fail?'[ "$1" != two ]':'return 0'}; }\npython3() { echo SUMMARY; }\n${tail}`;
 const r=spawnSync('/bin/bash',['-c',script],{encoding:'utf8'});
 assert.equal(r.status,fail?1:0,r.stderr);assert.match(r.stdout,/SUMMARY/);assert.doesNotMatch(r.stderr,/unbound variable/);
});
