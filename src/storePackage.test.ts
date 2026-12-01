import { describe, expect, it } from 'vitest';
// @ts-expect-error — a build script with no type declarations
import { storeVersion, stampManifest } from '../scripts/package-msix.mjs';

describe('the Store version number', () => {
  it('starts at 1 or more and ends in 0', () => {
    expect(storeVersion('0.3.0')).toBe('1.3.0.0');
    expect(storeVersion('1.0.0')).toBe('2.0.0.0');
  });

  it('rises with every release', () => {
    const releases = ['0.3.0', '0.3.1', '0.4.0', '0.10.0', '1.0.0', '1.0.1', '2.0.0'];
    const numbers = releases.map((v) => (storeVersion(v) as string).split('.').map((p) => p.padStart(5, '0')).join('.'));
    expect([...numbers].sort()).toEqual(numbers);
    expect(new Set(numbers).size).toBe(releases.length);
  });

  it('refuses a version the Store cannot carry', () => {
    for (const bad of ['0.3', '0.3.0-beta.1', '0.70000.0', 'v0.3.0']) {
      expect(() => storeVersion(bad), bad).toThrow();
    }
  });
});

describe('the manifest', () => {
  it('takes the version in its placeholder and nowhere else', () => {
    const xml = '<?xml version="1.0"?><Identity Version="0.0.0.0" /><TargetDeviceFamily MinVersion="10.0.17763.0" />';
    expect(stampManifest(xml, '0.3.0')).toBe('<?xml version="1.0"?><Identity Version="1.3.0.0" /><TargetDeviceFamily MinVersion="10.0.17763.0" />');
  });

  it('must hold the placeholder once', () => {
    expect(() => stampManifest('<Identity />', '0.3.0')).toThrow();
    expect(() => stampManifest('Version="0.0.0.0" Version="0.0.0.0"', '0.3.0')).toThrow();
  });
});
