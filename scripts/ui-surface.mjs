#!/usr/bin/env node
/**
 * Writes down the whole interactive surface, so it can be reviewed as one page
 * and so a change to it shows up as a diff.
 *
 * Every other check here asks whether the UI is built *correctly* — one shared
 * button class, values on the scale, contrast against every ground. None of them
 * asks what the UI actually *says*, or whether the surface makes sense read end
 * to end. Those two gaps produced most of a session's worth of defects:
 *
 *   - a toolbar tooltip advertising a die list that had moved to another panel
 *   - a dialog describing "Save/Load list" buttons renamed two releases earlier
 *   - two menu entries that loaded the same file to the same effect
 *   - an About row sitting in the middle of the menu instead of the end
 *
 * Every one was found by a person opening a menu and reading it. None was
 * findable by any check in either repo, because the label, the hint and the
 * ordering are data no test looked at.
 *
 * So: drive the real UI, open every menu, and serialise what a user would read —
 * labels, accessible names, hints, ordering, disabled state — into a committed
 * text file. Two things fall out of that:
 *
 *   1. **Drift is a diff.** Rename a button and the snapshot moves; the reviewer
 *      sees it next to the code that caused it.
 *   2. **Incoherence becomes visible.** Reading the entire surface as one page is
 *      what makes "these two menu items do the same thing" and "About is not
 *      last" obvious — they are invisible while each menu is only ever seen
 *      alone.
 *
 * It is deliberately NOT an assertion about what the UI should contain: that
 * would be a second copy of the design, needing its own maintenance. It records
 * what is there and makes changing it deliberate.
 *
 * Run:    node scripts/ui-surface.mjs           (regenerate)
 * Check:  node scripts/ui-surface.mjs --check   (fail on drift; used by `npm run check`)
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve, join, extname, basename } from 'path';
import { mkdtemp, copyFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { openTestsDialog } from './lib/steps.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'docs', 'ui-surface.txt');
const CHECK = process.argv.includes('--check');

// Chromium is not installed by Playwright here; the system browser is used for
// every other capture in this repo too (see capture-screenshots.mjs).
const CHROME = process.env.CHROME_PATH ?? '/opt/google/chrome/chrome';

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.csv': 'text/csv',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.zip': 'application/zip', '.wasm': 'application/wasm',
};

// ── The scenes to walk ───────────────────────────────────────────────────────
//
// tsmap's chrome depends on what is loaded, so a scene is "the app in a state",
// reached by driving it — not a URL. Two states matter: the start screen (which
// a user sees before anything else and which carries its own affordances), and a
// loaded lot (which is where every menu lives).
//
// The bundled sample is used deliberately: it is committed, it is what the
// tutorial walks, and it carries splits, so the split-dependent chrome appears
// without a fixture of its own.
const SAMPLE = (name) => join(ROOT, 'sample_data', name);

/** A load has FINISHED when the Summary button exists (its report is in the Reports menu) and Add files is enabled again. */
async function waitLoaded(page) {
  await page.locator('button[aria-label="Summary"]').first().waitFor({ timeout: 60000 });
  await page.waitForFunction(() => {
    const add = [...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Add files'));
    return add !== undefined && !add.disabled;
  }, null, { timeout: 60000 });
  await page.waitForTimeout(1500); // findings and legends settle after the busy state clears
}

/** Click the first visible button, tab or switch segment (a radio's label) whose text starts with `text`; throw if there is none. */
async function press(page, text) {
  const ok = await page.evaluate((text) => {
    const el = [...document.querySelectorAll('button,[role="button"],[role="tab"],[role="radiogroup"] label')]
      .filter(e => e.offsetParent !== null)
      .find(e => {
        const t = (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
        // endsWith: the Log button carries a warnings badge in front of its label once a load has any.
        return t.startsWith(text) || t.endsWith(text);
      });
    if (!el) return false;
    el.click();
    return true;
  }, text);
  if (!ok) throw new Error(`no visible "${text}" button`);
  await page.waitForTimeout(900);
}

/** Open a file through the page's own file input; confirm the column-mapping dialog when it appears. */
async function openFile(page, name, { mapping = false } = {}) {
  await page.setInputFiles('input[type="file"]', SAMPLE(name));
  if (mapping) {
    await page.locator('div[role="dialog"] button', { hasText: /Continue/ }).first().click();
  }
  await waitLoaded(page);
}

/** Sample lot, then Insights — the starting state for every Insights view. */
async function sampleInsights(page) {
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await page.getByRole('menuitem', { name: /^Process corner lot/ }).click();
  await waitLoaded(page);
  await press(page, 'Insights');
}

/**
 * Open every collapsed section of the Summary panel (its evidence, tests, more and reference toggles start closed), so the
 * rows inside them are on the page. Throws when the panel has nothing to open or to show.
 */
async function openCategories(page) {
  const n = await page.evaluate(() => {
    const root = document.querySelector('[data-wmap-results]') ?? document;
    const toggles = () => [...root.querySelectorAll('button[aria-expanded="false"]')];
    const total = toggles().length;
    // A toggle can hold others: open again until none is left, at most a few levels.
    for (let pass = 0; pass < 4; pass++) {
      const closed = toggles();
      if (!closed.length) break;
      for (const t of closed) t.click();
    }
    return total;
  });
  if (!n) throw new Error('no Summary panel section to open');
  await page.waitForTimeout(600);
}

// `menus`: true walks every menu the scene's toolbar offers (the default); an array
// names the ones worth recording; false skips them. The big loaded-lot scene records
// them all once, so later scenes only record the menus their own data changes.
//
// `views`: further states reached from the scene without reloading, each recorded
// under its own heading. Order matters: a view that opens an editor goes last.
const SCENES = [
  {
    name: 'Start screen (nothing loaded)',
    setup: async () => {},
  },
  {
    name: 'Sample lot loaded',
    dialogs: true,
    // The bundled sample is used deliberately: it is committed, it is what the
    // tutorial walks, and it carries splits, so the split-dependent chrome appears
    // without a fixture of its own. The sample is small, so every test imports with
    // no selector. Wait for the load to have FINISHED, not for a fixed time: a flat
    // 6s was outgrown once test-value findings and lot-wide bin colours began
    // running on their own, and the scene was then recorded mid-load.
    setup: async (page) => {
      await page.getByRole('button', { name: 'Load sample data' }).click();
      await page.getByRole('menuitem', { name: /^Process corner lot/ }).click();
      await waitLoaded(page);
    },
    views: [{ name: 'Summary panel, categories open', setup: openCategories, menus: false }],
  },
  {
    // Everything inside the Insights tab: each sub-tab's chart controls, the test
    // and wafer pickers, the Data tab's table switch, the My plots tab's buttons and
    // the editor that + New plot opens (and its Sweep chart type, in its own scene below).
    name: 'Insights (sample lot)',
    setup: sampleInsights,
    views: [
      { name: 'Overview', setup: (p) => press(p, 'Overview') },
      { name: 'Distributions', setup: (p) => press(p, 'Distributions') },
      { name: 'Correlation', setup: (p) => press(p, 'Correlation') },
      { name: 'Data', setup: (p) => press(p, 'Data') },
      { name: 'Data › Wafers', setup: async (p) => { await press(p, 'Data'); await press(p, 'Wafers'); } },
      { name: 'Data › Dies', setup: async (p) => { await press(p, 'Data'); await press(p, 'Dies'); } },
      { name: 'Data › Dies › Plot columns', setup: async (p) => { await press(p, 'Data'); await press(p, 'Dies'); await press(p, 'Plot columns'); }, menus: false },
      { name: 'My charts', setup: (p) => press(p, 'My charts') },
      { name: 'My charts › Examples', setup: (p) => press(p, 'Examples') },
      { name: 'My charts › + New chart editor', setup: (p) => press(p, '+ New chart'), menus: ['X axis', 'Y axis', 'Colour'] },
      { name: 'My charts › + New chart editor › Customise', setup: (p) => press(p, 'Customise'), menus: false },
    ],
  },
  {
    name: 'Insights (sample lot) › + New chart editor › Sweep',
    menus: false,
    setup: async (page) => { await sampleInsights(page); await press(page, 'My charts'); await press(page, '+ New chart'); await press(page, 'Sweep'); },
  },
  {
    // One wafer opened from the gallery: its own toolbar, with the Map | Insights switch.
    name: 'Single wafer (full view)',
    menus: false,
    setup: async (page) => {
      await page.getByRole('button', { name: 'Load sample data' }).click();
      await page.getByRole('menuitem', { name: /^Process corner lot/ }).click();
      await waitLoaded(page);
      await press(page, 'Open full view');
    },
  },
  {
    // A file holding one wafer: one map with its own toolbar and the Summary panel open, and an
    // Insights with nothing to group or compare. Its controls differ from a gallery's.
    name: 'One wafer loaded',
    menus: false,
    setup: (page) => openFile(page, 'EDGE-LOT-01_W01.stdf'),
    views: [{ name: 'Summary panel, categories open', setup: openCategories, menus: false }, { name: 'Insights', setup: (p) => press(p, 'Insights') }],
  },
  {
    // A lot whose top item is a spatial pattern: its Summary panel row carries the pattern, bin and test buttons, which the
    // sample lot's top item (a comparison of groups of wafers) does not.
    name: 'Lot with a spatial pattern',
    menus: false,
    setup: (page) => openFile(page, 'EDGE-LOT-01.zip'),
    views: [{ name: 'Summary panel, categories open', setup: openCategories, menus: false }],
  },
  {
    // A lot with 77 tests and derived-test definitions to load: the selector's own controls.
    name: 'Test selector (Setup ▾ → Tests…)',
    menus: false,
    setup: async (page) => {
      await openFile(page, 'SWEEP-LOT-06.zip');
      await openTestsDialog(page);
    },
  },
  {
    // The mapping dialog a flat file raises; then the lot it produces, whose repeated
    // die positions are treated as retests and reported in the log.
    name: 'Column mapping (CSV)',
    menus: false,
    setup: async (page) => {
      await page.setInputFiles('input[type="file"]', SAMPLE('RETEST-LOT-07.csv'));
      await page.locator('div[role="dialog"]').first().waitFor({ timeout: 20000 });
    },
    views: [
      {
        name: 'Lot with retests loaded',
        setup: async (page) => {
          await page.locator('div[role="dialog"] button', { hasText: /Continue/ }).first().click();
          await waitLoaded(page);
        },
      },
      { name: 'Log panel', setup: (p) => press(p, 'Log') },
    ],
  },
  {
    // Compact layout is offered only when the occupied rows and columns repeat.
    name: 'Multi-project wafer (compact layout offered)',
    menus: ['View'],
    setup: (page) => openFile(page, 'MPW-LOT-08.csv', { mapping: true }),
  },
  {
    name: 'Wafers with no die positions',
    menus: false,
    setup: (page) => openFile(page, 'COORDLESS-LOT-01.stdf'),
  },
  {
    // Folder scan reads headers only; the table it builds is the filter dialog.
    name: 'Filter files (folder scan)',
    menus: false,
    setup: async (page) => {
      const dir = await mkdtemp(join(tmpdir(), 'tsmap-surface-'));
      try {
        for (const f of ['EDGE-LOT-01.zip', 'CLUST-LOT-03.zip', 'PARAM-LOT-02.zip', 'HY-LOT-04.zip']) {
          await copyFile(SAMPLE(f), join(dir, basename(f)));
        }
        // Chromium's showDirectoryPicker raises no filechooser event; hiding it sends the
        // scan down the webkitdirectory fallback, the same pipeline and the same table.
        await page.evaluate(() => { window.showDirectoryPicker = undefined; });
        const [chooser] = await Promise.all([
          page.waitForEvent('filechooser'),
          (async () => { await page.locator('#open-btn').click(); await page.getByText('Scan a folder…').first().click(); })(),
        ]);
        await chooser.setFiles(dir);
        await page.locator('.tsmap-modal-box table tbody tr').first().waitFor({ timeout: 30000 });
        await page.waitForTimeout(500);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    },
  },
];

// Dialogs worth recording, opened from the Setup ▾ / Help menus once a lot is
// loaded. Named by the menu row that opens them, so a renamed row shows up here
// as a failure to open rather than as a silently missing section. A dialog a
// toolbar button opens itself (Report…) is named by the button's text, with no
// menu: `[button, text, { direct: true }]`.
const DIALOGS = [
  ['#report-btn', 'Presentation…', { direct: true }],
  ['#lot-btn', 'Splits…'],
  ['#lot-btn', 'Bin definitions…'],
  ['#lot-btn', 'Diameter & edge exclusion…'],
  ['#lot-btn', 'Reticle…'],
  ['#lot-btn', 'Retests…'],
  ['#help-btn', 'Definitions file formats…'],
  ['#lot-btn', 'Setup file…'],
  ['#preferences-btn', 'Reset saved settings…'],
  ['#preferences-btn', 'Export or import settings…'],
  ['#help-btn', 'About tsmap…'],
];

/**
 * Close every open dialog before the next is opened: Escape first, then the
 * dialog's own Close or Cancel button for one that does not take Escape.
 */
async function closeDialogs(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  for (let tries = 0; tries < 3; tries++) {
    const left = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('div[role="dialog"]')].filter(b => b.offsetParent !== null);
      for (const box of boxes) {
        const btn = [...box.querySelectorAll('button')].find(b => /^(Close|Cancel|Done)/.test(b.getAttribute('aria-label') || b.textContent?.trim() || ''));
        btn?.click();
      }
      return boxes.length;
    });
    if (left === 0) return;
    await page.waitForTimeout(400);
  }
}

// ── Serialisation ────────────────────────────────────────────────────────────

/**
 * Volatile text that would make the snapshot differ run to run for no real
 * change. Kept as narrow as possible: over-normalising hides the very drift this
 * exists to show.
 */
function normalise(text) {
  return text
    .replace(/\b\d{4}-\d{2}-\d{2}T[\d:.]+Z?\b/g, '<timestamp>')
    .replace(/\bv?\d+\.\d+\.\d+\b/g, '<version>')
    .replace(/\bseg-[a-z0-9]{5,}\b/g, '<generated-id>')
    .replace(/\s+/g, ' ')
    .trim();
}

// Buttons, menu rows and tabs, plus the form inputs (checkboxes, radios, number
// fields, native selects) that chart cards and editors use. Inputs have no text of
// their own, so they are named by their aria-label, an associated <label>, or the
// text beside them. Without them the Insights charts' own controls (log-scale and
// limit toggles, bin-count fields, mode radios) were invisible to this snapshot.
const controlsIn = (scope) => `
  [...${scope}.querySelectorAll('button,[role="button"],[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],[role="option"],[role="tab"],input[type="checkbox"],input[type="radio"],input[type="number"],input[type="range"],select')]
    .filter(e => e.offsetParent !== null)
    .map(e => {
      const isInput = e.tagName === 'INPUT' || e.tagName === 'SELECT';
      const beside = isInput
        ? ((e.labels && e.labels[0]?.textContent) || e.closest('label')?.textContent || e.parentElement?.textContent || '').trim().slice(0, 60)
        : '';
      return {
        // wafermap's Plot mode button shows the current mode and names it in its label: list it by the control's name.
        label: isInput ? beside : e.dataset?.wmapModeButton ? '' : (e.textContent || '').trim(),
        aria:  e.dataset?.wmapModeButton ? 'Plot mode' : e.getAttribute('aria-label') || '',
        hint:  e.getAttribute('data-tip') || e.getAttribute('data-wmap-tip') || e.getAttribute('title') || '',
        role:  e.getAttribute('role') || e.tagName.toLowerCase(),
        kind:  isInput ? (e.tagName === 'SELECT' ? 'select' : e.type) : '',
        pop:   e.getAttribute('aria-haspopup') || '',
        disabled: e.disabled === true || e.getAttribute('aria-disabled') === 'true',
        checked:  e.getAttribute('aria-checked') || ((e.type === 'checkbox' || e.type === 'radio') ? String(e.checked) : ''),
      };
    })
`;

function renderControl(c, indent = '  ') {
  const name = normalise(c.label || c.aria || '(unnamed)');
  const bits = [];
  if (c.kind) bits.push(c.kind);
  if (c.aria && c.label && normalise(c.aria) !== name) bits.push(`aria="${normalise(c.aria)}"`);
  if (c.checked) bits.push(c.checked === 'true' ? 'checked' : 'unchecked');
  if (c.disabled) bits.push('disabled');
  if (c.pop) bits.push(`opens ${c.pop}`);
  const suffix = bits.length ? `  [${bits.join(', ')}]` : '';
  const hint = c.hint ? `\n${indent}    hint: ${normalise(c.hint)}` : '';
  return `${indent}· ${name}${suffix}${hint}`;
}

// ── Walk ─────────────────────────────────────────────────────────────────────

async function captureView(page, lines, seenMenus, opts) {
  const top = await page.evaluate(`(${controlsIn('document')})`);
  lines.push('Controls:');
  // A gallery repeats one card's chrome per wafer — 13 identical zoom/pan sets
  // would bury every real change in the diff. Collapse repeats to one line with
  // a count, keeping first-occurrence order so the toolbar's own ordering (which
  // is the thing worth reviewing) survives intact.
  const counts = new Map();
  for (const c of top) {
    const line = renderControl(c);
    counts.set(line, (counts.get(line) ?? 0) + 1);
  }
  const emitted = new Set();
  for (const c of top) {
    const line = renderControl(c);
    if (emitted.has(line)) continue;
    emitted.add(line);
    const n = counts.get(line);
    lines.push(n > 1 ? `${line}   (×${n})` : line);
  }
  lines.push('');

  // Descend into anything that says it opens a menu. Identified by accessible
  // name rather than position, so reordering the toolbar does not reshuffle the
  // whole snapshot and drown the real change in noise.
  const wanted = opts.menus ?? true;
  const menus = wanted === false ? [] : top.filter(c =>
    c.pop === 'menu' && (wanted === true || wanted.includes(normalise(c.aria || c.label))));
  for (const m of menus) {
    const name = normalise(m.aria || m.label);
    const opened = await page.evaluate((wanted) => {
      const btn = [...document.querySelectorAll('button,[role="button"]')]
        .filter(e => e.offsetParent !== null)
        .find(e => ((e.dataset.wmapModeButton ? 'Plot mode' : e.getAttribute('aria-label') || e.textContent || '').trim()) === wanted);
      if (!btn) return false;
      btn.click();
      return true;
    }, m.aria || m.label);

    const block = [`Menu — ${name}:`];
    if (!opened) {
      block.push('    (could not be opened by name — see ui-surface.mjs)');
    } else {
      await page.waitForTimeout(400);
      // Menu rows live in a popup appended to the body, so read the whole document
      // and subtract what was already on the page.
      const after = await page.evaluate(`(${controlsIn('document')})`);
      const before = new Set(top.map(c => `${c.label}|${c.aria}`));
      const rows = after.filter(c => !before.has(`${c.label}|${c.aria}`));
      for (const r of rows) block.push(renderControl(r, '    '));
      if (rows.length === 0) block.push('    (no rows captured)');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
    }
    // A gallery has one identical "Charts and tables" menu per card: record it once.
    const key = block.join('\n');
    if (!seenMenus.has(key)) {
      seenMenus.add(key);
      lines.push(...block, '');
    }
  }

  // Dialogs, for the loaded scene only — they need data. Opened via the menu row
  // that reaches them, so a renamed row surfaces here as a failure to open
  // rather than as a section quietly vanishing from the snapshot.
  if (opts.dialogs) {
    for (const [trigger, row, how] of DIALOGS) {
      const opened = await page.evaluate(({ trigger, row, direct }) => {
        const button = document.querySelector(trigger);
        if (direct) {
          if (!button || button.offsetParent === null || !(button.textContent || '').trim().startsWith(row)) return false;
          button.click();
          return true;
        }
        button?.click();
        const found = [...document.querySelectorAll('button')]
          .filter(e => e.offsetParent !== null)
          .find(e => (e.textContent || '').trim().startsWith(row));
        if (!found) return false;
        found.click();
        return true;
      }, { trigger, row, direct: !!how?.direct });

      lines.push(`Dialog — ${row}`);
      if (!opened) {
        lines.push('    (menu row not found — renamed or removed?)');
        lines.push('');
        continue;
      }
      await page.waitForTimeout(900);
      // The newest visible dialog is the one this row opened: reading the first
      // one in the document recorded a dialog that had not closed under the
      // name of every row after it.
      const inDialog = await page.evaluate(`(() => {
        const boxes = [...document.querySelectorAll('div[role="dialog"]')].filter(b => b.offsetParent !== null);
        const box = boxes[boxes.length - 1];
        if (!box) return null;
        return {
          open: boxes.length,
          title: (box.querySelector('[id^="modal-title"], h2, h3, [class*=title]')?.textContent || '').trim(),
          controls: ${controlsIn('box')},
        };
      })()`);
      if (!inDialog) {
        lines.push('    (opened but no dialog found)');
      } else {
        if (inDialog.open > 1) lines.push(`    (${inDialog.open} dialogs open — an earlier one did not close)`);
        for (const c of inDialog.controls) lines.push(renderControl(c, '    '));
      }
      await closeDialogs(page);
      lines.push('');
    }
  }
}

async function walkScene(page, scene, port) {
  const lines = [`## ${scene.name}`, ''];

  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle' });
  // A clean slate each time: remembered themes, mappings or splits would make
  // the snapshot depend on whoever ran it last.
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await scene.setup(page);
  await page.waitForTimeout(800);

  const seenMenus = new Set();
  await captureView(page, lines, seenMenus, scene);

  for (const view of scene.views ?? []) {
    lines.push(`## ${scene.name} › ${view.name}`, '');
    try {
      await view.setup(page);
      await page.waitForTimeout(800);
    } catch (err) {
      // Said in the snapshot, not thrown: a renamed tab or button then shows up as
      // a changed line next to the code that renamed it.
      lines.push(`    (view not reachable: ${String(err.message).split('\n')[0]})`, '');
      continue;
    }
    // A view may name its own menus: an open editor must not have Group by walked behind it,
    // because the Escape that closes a menu would close the editor with it.
    await captureView(page, lines, seenMenus, { menus: view.menus ?? scene.menus });
  }
  return lines;
}

// ── Static server (same shape as capture-screenshots.mjs) ────────────────────

function startServer() {
  return new Promise((res) => {
    const server = createServer((req, out) => {
      let path = req.url.split('?')[0];
      if (path === '/') path = '/index.html';
      const fsPath = join(DIST, path);
      if (!existsSync(fsPath)) { out.writeHead(404); out.end('Not found: ' + fsPath); return; }
      out.writeHead(200, { 'Content-Type': MIME[extname(fsPath)] ?? 'application/octet-stream' });
      out.end(readFileSync(fsPath));
    });
    server.listen(0, '127.0.0.1', () => res({ server, port: server.address().port }));
  });
}

// ── Main ─────────────────────────────────────────────────────────────────────

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('ui-surface: dist/ not found — run `npm run build:web` first.');
  process.exit(1);
}

const { server, port } = await startServer();
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const out = [
  '# tsmap — interactive surface',
  '',
  'GENERATED by scripts/ui-surface.mjs — do not edit. Regenerate with:',
  '    node scripts/ui-surface.mjs',
  '',
  'Every control a user can reach, with its accessible name, hint and state.',
  'Read it end to end when reviewing UI changes: a rename shows up as a diff, and',
  'reading the whole surface at once is what makes duplicated or oddly-ordered',
  'entries visible — they are invisible while each menu is only ever seen alone.',
  '',
];

try {
  for (const scene of SCENES) out.push(...await walkScene(page, scene, port));
} finally {
  await browser.close();
  server.close();
}

const text = out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';

if (CHECK) {
  const existing = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (existing !== text) {
    console.error('ui-surface check failed — the interactive surface has changed.\n');
    console.error('  Review the difference, then commit the regenerated file:');
    console.error('    node scripts/ui-surface.mjs\n');
    console.error('  This is not an error in itself: it means a control, label, hint,');
    console.error('  ordering or disabled state moved. Confirm the change is intended.\n');
    process.exit(1);
  }
  const controls = (text.match(/^\s+· /gm) ?? []).length;
  console.log(`ui surface OK — ${controls} controls across ${SCENES.length} scenes, unchanged`);
} else {
  writeFileSync(OUT, text);
  const controls = (text.match(/^\s+· /gm) ?? []).length;
  console.log(`ui surface written — ${controls} controls across ${SCENES.length} scenes → docs/ui-surface.txt`);
}
