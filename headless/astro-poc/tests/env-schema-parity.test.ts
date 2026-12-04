/**
 * Two Astro configs build the same pages: astro.config.mjs on Wix and
 * astro.config.preview.mjs in CI. A secret declared in one and missing from
 * the other passes locally and fails the CI build with "not exported by
 * astro:env/server", so the key lists must match exactly.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

function schemaKeys(file: string): string[] {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  return [...text.matchAll(/^\s+([A-Z][A-Z0-9_]{2,}):\s*envField\./gm)].map((match) => match[1]).sort();
}

describe('env schema parity', () => {
  it('declares the same keys in both Astro configs', () => {
    const site = schemaKeys('astro.config.mjs');
    const preview = schemaKeys('astro.config.preview.mjs');
    assert.ok(site.length > 5, 'expected the site config to declare its env schema');
    assert.deepEqual(preview, site);
  });

  it('declares both Grow secrets', () => {
    for (const key of ['GROW_IPN_SECRET', 'NOAM_TEACHER_GRANT_SECRET']) {
      assert.ok(schemaKeys('astro.config.mjs').includes(key), `${key} missing from astro.config.mjs`);
      assert.ok(schemaKeys('astro.config.preview.mjs').includes(key), `${key} missing from the preview config`);
    }
  });

  it('declares every setting middleware reads for the purchase, including the regular and December Grow plan links', () => {
    const middleware = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
    const imported = /import \{([^}]+)\} from 'astro:env\/server';/.exec(middleware);
    assert.ok(imported, 'middleware imports its settings from astro:env/server');
    const names = imported[1].split(',').map((name) => name.trim()).filter(Boolean);
    const checkoutLinks = [
      'GROW_PAYMENT_URL_MONTHLY', 'GROW_PAYMENT_URL_YEARLY', 'GROW_PAYMENT_URL_YEARLY_390',
      'GROW_PAYMENT_URL_DEC2026_MONTHLY', 'GROW_PAYMENT_URL_DEC2026_YEARLY',
    ];
    for (const key of [...checkoutLinks, 'GROW_IPN_SECRET', 'NOAM_TEACHER_GRANT_SECRET', 'SUPABASE_URL', 'SUPABASE_ANON_KEY']) {
      assert.ok(names.includes(key), `middleware does not read ${key}`);
    }
    for (const key of names) {
      assert.ok(schemaKeys('astro.config.mjs').includes(key), `${key} missing from astro.config.mjs`);
      assert.ok(schemaKeys('astro.config.preview.mjs').includes(key), `${key} missing from the preview config`);
    }
    for (const file of ['astro.config.mjs', 'astro.config.preview.mjs']) {
      const config = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
      for (const key of [...checkoutLinks, 'GROW_PAYMENT_URL_PRIVATE_LESSON_200', 'GROW_NEW_PURCHASES_OPEN']) {
        assert.ok(
          config.includes(`${key}: envField.string({ context: 'server', access: 'secret', optional: true })`),
          `${file}: ${key} must be an optional server secret`
        );
      }
      assert.equal(/https:\/\/[^\s'"]*grow/i.test(config), false, `${file} must not contain a payment link`);
    }
  });
});
