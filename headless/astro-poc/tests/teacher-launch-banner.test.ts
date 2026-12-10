/**
 * The homepage worksheet-builder promo was removed (Noam, 8 Dec 2026).
 * The strip must not render on the home page, the teachers area, or the layout.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('teacher launch banner', () => {
  it('is not included on the homepage, the teachers page, or the layout', () => {
    const index = read('../src/pages/index.astro');
    const teachers = read('../src/pages/teachers.astro');
    const layout = read('../src/layouts/BaseLayout.astro');
    for (const source of [index, teachers, layout]) {
      assert.doesNotMatch(source, /TeachersAdvertisement|teachers-launch-promo|data-teachers-ad|חדש באזור המורים/);
    }
    assert.equal((index.match(/<h1\b/g) || []).length, 1);
    assert.throws(() => read('../src/components/TeachersAdvertisement.astro'));
  });
});
