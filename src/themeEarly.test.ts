// The page applies the saved theme from a small script in index.html, before the app loads, so a reader's own theme is
// there from the first paint. That script cannot import the storage registry, so these tests hold it to the registry's
// key names and check what it does with each stored value.

import { describe, it, expect } from 'vitest';
import html from '../index.html?raw';
import { STORED_ITEMS } from './storageKeys';

const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('tsmap:theme'));
const item = STORED_ITEMS.find(i => i.key === 'tsmap:theme')!;

/** Run the script against a stored map and return the data-theme it set, or null. */
function applied(stored: Record<string, string>, throwing = false): string | null {
  let attr: string | null = null;
  const localStorage = { getItem: (k: string) => { if (throwing) throw new Error('blocked'); return stored[k] ?? null; } };
  const document = { documentElement: { setAttribute: (k: string, v: string) => { if (k === 'data-theme') attr = v; } } };
  new Function('localStorage', 'document', script!)(localStorage, document);
  return attr;
}

describe('the early theme script in index.html', () => {
  it('is present and reads the registry key and its legacy name', () => {
    expect(script).toBeDefined();
    expect(script).toContain(`'${item.key}'`);
    for (const legacy of item.legacyKeys ?? []) expect(script).toContain(`'${legacy}'`);
  });
  it('sets a saved theme', () => {
    expect(applied({ 'tsmap:theme': 'nord' })).toBe('nord');
  });
  it('reads the older key when the current one is not there', () => {
    expect(applied({ 'tsmap-theme': 'dracula' })).toBe('dracula');
  });
  it('leaves Auto, an empty store and an odd value alone', () => {
    expect(applied({ 'tsmap:theme': 'auto' })).toBeNull();
    expect(applied({})).toBeNull();
    expect(applied({ 'tsmap:theme': '"><x' })).toBeNull();
  });
  it('does nothing when storage is blocked', () => {
    expect(applied({ 'tsmap:theme': 'nord' }, true)).toBeNull();
  });
});
