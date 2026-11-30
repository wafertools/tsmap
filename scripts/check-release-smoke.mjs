#!/usr/bin/env node
// Release gate: open the sample data the way a reader does, in the web build that ships, and fail on anything less
// than a clean load. Unit tests and validators prove the parts; this proves the whole app opens its own samples.
//
// Checks:
//   1. Every file tauri.conf.json bundles exists, and every name the app asks bundled_resource for is bundled.
//   2. Load sample data in the built web app (dist/), each lot in turn: the gallery appears with the lot's 25 wafers,
//      named after the zip, and the log holds no warning or error.
//   3. A lesson's zip link (?dataUrl=…&dataFormat=zip): one lot of 8 wafers, no wafer labels step, no warning or error.
//
// The desktop app (Rust zip extraction, Tauri resource lookup) cannot be driven from here, so its check is printed as
// the release step it is: open Load sample data in the `npm run release` build before pushing the tag.
//
// Run:  npm run check:release   (needs dist/ — `npm run build:web` first; `npm version` does both via preversion)
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { DIST, ROOT } from './lib/paths.mjs';
import { startServer } from './lib/server.mjs';
import { launchBrowser, newCapturePage } from './lib/browser.mjs';

const problems = [];
const fail = (msg) => problems.push(msg);

// 1. Bundled resources.
const conf = JSON.parse(readFileSync(join(ROOT, 'src-tauri', 'tauri.conf.json'), 'utf8'));
const resources = conf.bundle?.resources ?? {};
for (const src of Object.keys(resources)) {
  if (!existsSync(join(ROOT, 'src-tauri', src))) fail(`tauri.conf.json bundles ${src}, which does not exist`);
}
const bundledNames = new Set(Object.values(resources));
const platformSrc = readFileSync(join(ROOT, 'src', 'platform.ts'), 'utf8');
// The names asked for literally, and the sample lots' table (SAMPLE_LOTS: resource, splitsResource).
const asked = [...platformSrc.matchAll(/'bundled_resource',\s*\{\s*name:\s*'([^']+)'/g), ...platformSrc.matchAll(/\b(?:resource|splitsResource):\s*'([^']+)'/g)];
for (const [, name] of asked) {
  if (!bundledNames.has(name)) fail(`src/platform.ts asks for the resource ${name}, which tauri.conf.json does not bundle`);
}

// 2 and 3. The web build.
if (!existsSync(join(DIST, 'index.html'))) {
  fail('dist/ has no build — run `npm run build:web` first');
} else {
  const { server, port } = await startServer();
  const browser = await launchBrowser();
  const origin = `http://localhost:${port}`;
  const logProblems = (page) => page.$$eval('.log-entry.log-warn, .log-entry.log-error', (els) => els.map((e) => e.textContent.trim()));
  const cards = (page) => page.$$eval('.wmap-gallery-card', (els) => els.length);
  try {
    const { page } = await newCapturePage(browser);
    for (const [row, zip] of [['Process corner lot', 'PVT-LOT-05.zip'], ['Production lot', 'PROD-LOT-12.zip']]) {
      await page.goto(`${origin}/`);
      await page.getByRole('button', { name: 'Load sample data' }).click();
      await page.getByRole('menuitem', { name: new RegExp(`^${row}`) }).click();
      await page.waitForSelector('.wmap-gallery-card', { timeout: 180_000 }).catch(() => {});
      // The load is named when it has finished, after the first cards are on screen.
      await page.waitForFunction((name) => document.querySelector('#file-label')?.textContent?.includes(name), zip, { timeout: 60_000 }).catch(() => {});
      const n = await cards(page);
      const title = await page.textContent('#file-label').catch(() => '');
      if (n !== 25) fail(`Load sample data, ${row}: ${n} wafer cards, expected 25`);
      if (!title?.includes(zip)) fail(`Load sample data, ${row}: the load is named "${title}", expected ${zip}`);
      for (const line of await logProblems(page)) fail(`Load sample data, ${row}, logged: ${line}`);
    }

    await page.goto(`${origin}/?dataUrl=${encodeURIComponent(`${origin}/docs-samples/tsmap-edge-ring-lot.zip`)}&dataFormat=zip`);
    await page.waitForSelector('.wmap-gallery-card, #tsmap-rename-overlay', { timeout: 180_000 }).catch(() => {});
    if (await page.$('#tsmap-rename-overlay')) fail('lesson zip link: the wafer labels step was shown for one lot');
    const m = await cards(page);
    if (m !== 8) fail(`lesson zip link: ${m} wafer cards, expected 8`);
    for (const line of await logProblems(page)) fail(`lesson zip link logged: ${line}`);
  } finally {
    await browser.close();
    server.close();
  }
}

if (problems.length) {
  console.error(`\n  ✗ release smoke check failed (${problems.length}):\n`);
  for (const p of problems) console.error(`    • ${p}`);
  console.error('');
  process.exit(1);
}
console.log('release smoke OK — bundled resources present; Load sample data and a lesson zip load cleanly in the web build');
console.log('  Desktop: before pushing the tag, open Load sample data in the `npm run release` build and read the log.');
