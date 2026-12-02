/**
 * The structural spec check is the only place that loads every game spec and
 * compares its scored skills with its quiz steps. The engine derives the top
 * score from `skills`, so a spec with more quizzes than skills lets a player
 * pass the maximum. Run the checker here so continuous integration sees it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(script: string) {
  const result = spawnSync(process.execPath, [join(root, 'scripts', script)], { cwd: root, encoding: 'utf8' });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  return { status: result.status, report: output.split('\n').filter((line) => !line.startsWith('ok ')).join('\n') };
}

describe('game spec structure', () => {
  it('passes scripts/check-game-specs.mjs for every spec', () => {
    const { status, report } = run('check-game-specs.mjs');
    assert.equal(status, 0, report);
  });

  it('never assigns to a name a spec did not declare', () => {
    const { status, report } = run('check-spec-globals.mjs');
    assert.equal(status, 0, report);
  });
});
