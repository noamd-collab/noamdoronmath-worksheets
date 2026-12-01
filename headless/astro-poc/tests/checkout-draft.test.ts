/**
 * The checkout draft: what a visitor typed on /payment before signing in.
 * It lives in the tab's sessionStorage only. These tests run the real module
 * against a storage double, including one that refuses every call.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CHECKOUT_DRAFT_FIELDS,
  CHECKOUT_DRAFT_KEY,
  draftEmailDiffers,
  saveCheckoutDraft,
  takeCheckoutDraft,
} from '../src/lib/checkoutDraft.ts';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const calls: string[] = [];
  return {
    data,
    calls,
    getItem: (key: string) => (calls.push(`get:${key}`), data.has(key) ? data.get(key)! : null),
    setItem: (key: string, value: string) => void (calls.push(`set:${key}`), data.set(key, value)),
    removeItem: (key: string) => void (calls.push(`remove:${key}`), data.delete(key)),
  };
}

const refusing = {
  getItem: () => { throw new Error('SecurityError'); },
  setItem: () => { throw new Error('QuotaExceededError'); },
  removeItem: () => { throw new Error('SecurityError'); },
};

const typed = {
  plan: 'yearly',
  firstName: ' דנה ',
  lastName: 'לוי',
  phone: '52-123-4567',
  country: 'ישראל',
  email: 'Dana@Example.test',
  terms: true,
  reminder: true,
  extra: 'x',
};

describe('checkout draft', () => {
  it('keeps the plan and the five typed fields, and never the consent', () => {
    assert.equal(CHECKOUT_DRAFT_KEY, 'noam-checkout-draft-v1');
    assert.deepEqual([...CHECKOUT_DRAFT_FIELDS], ['firstName', 'lastName', 'phone', 'country', 'email']);
    const storage = memoryStorage();
    assert.equal(saveCheckoutDraft(storage, typed), true);
    assert.deepEqual([...storage.data.keys()], [CHECKOUT_DRAFT_KEY]);
    assert.deepEqual(JSON.parse(storage.data.get(CHECKOUT_DRAFT_KEY)!), {
      plan: 'yearly',
      firstName: 'דנה',
      lastName: 'לוי',
      phone: '52-123-4567',
      country: 'ישראל',
      email: 'Dana@Example.test',
    });
  });

  it('a visitor who comes back without signing in gets the draft and it stays', () => {
    const storage = memoryStorage();
    saveCheckoutDraft(storage, typed);
    const draft = takeCheckoutDraft(storage, { remove: false });
    assert.equal(draft?.plan, 'yearly');
    assert.equal(draft?.firstName, 'דנה');
    assert.equal(storage.data.has(CHECKOUT_DRAFT_KEY), true);
  });

  it('the signed-in form takes the draft once and nothing is left in the tab', () => {
    const storage = memoryStorage();
    saveCheckoutDraft(storage, typed);
    assert.equal(takeCheckoutDraft(storage, { remove: true })?.lastName, 'לוי');
    assert.equal(storage.data.size, 0);
    assert.equal(takeCheckoutDraft(storage, { remove: true }), null, 'a second read finds nothing');
  });

  it('a corrupt or foreign value is removed and ignored', () => {
    for (const bad of ['{not json', '"text"', '[1,2]', 'null', '42']) {
      const storage = memoryStorage({ [CHECKOUT_DRAFT_KEY]: bad });
      assert.equal(takeCheckoutDraft(storage, { remove: true }), null, bad);
      assert.equal(storage.data.size, 0, `removed: ${bad}`);
      // The stored copy is deleted before it is parsed.
      assert.deepEqual(storage.calls, [`get:${CHECKOUT_DRAFT_KEY}`, `remove:${CHECKOUT_DRAFT_KEY}`]);
    }
  });

  it('an unknown plan falls back to monthly, and every field is a bounded string', () => {
    const storage = memoryStorage({
      [CHECKOUT_DRAFT_KEY]: JSON.stringify({ plan: '"><script>', firstName: 'א'.repeat(500), lastName: 7, phone: null, country: {}, email: ['a'] }),
    });
    const draft = takeCheckoutDraft(storage, { remove: true })!;
    assert.equal(draft.plan, 'monthly');
    assert.equal(draft.firstName.length, 120);
    assert.deepEqual([draft.lastName, draft.phone, draft.country, draft.email], ['', '', '', '']);
  });

  it('a browser that blocks storage only means the form is filled in again', () => {
    assert.equal(saveCheckoutDraft(refusing, typed), false);
    assert.equal(takeCheckoutDraft(refusing, { remove: true }), null);
    assert.equal(saveCheckoutDraft(null, typed), false);
    assert.equal(takeCheckoutDraft(null, { remove: false }), null);
  });

  it('tells a typed address from the account address without minding case or spaces', () => {
    assert.equal(draftEmailDiffers('Dana@Example.test ', 'dana@example.test'), false);
    assert.equal(draftEmailDiffers('dana@work.test', 'dana@example.test'), true);
    assert.equal(draftEmailDiffers('', 'dana@example.test'), false, 'nothing was typed');
    assert.equal(draftEmailDiffers('dana@work.test', ''), false, 'no account address to compare with');
  });
});
