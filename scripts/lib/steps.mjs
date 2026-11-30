/**
 * Declarative setup-step vocabulary shared by the screenshot harness
 * (scripts/capture-screenshots.mjs) and the scenario runner
 * (scripts/run-scenario.mjs). Extracted from capture-screenshots.mjs (2026-08)
 * — see server.mjs's header for the extraction rationale.
 *
 * A step is `[stepName, ...args]`; `runSetup(page, steps, baseUrl, opts)` runs
 * a sequence and returns a per-step result array `{index, name, args, ms, ok}`.
 * On failure it throws, attaching `.stepResults` (everything that succeeded
 * before the failure) and `.failedStep` to the error, so a caller can report
 * exactly which step in which beat broke.
 *
 * opts:
 *   allowCosmetic (default true)  — shrinkPanelToContent / shrinkModalToContent
 *     / showCursorOn / hideCursor deliberately break real app behaviour for a
 *     tight screenshot crop. They are meaningless — or actively misleading —
 *     in a behavioural scenario run, so passing `allowCosmetic: false` makes
 *     them throw instead of running.
 *   strict (default false)  — a handful of steps (hoverMap, hoverMapCard,
 *     openWmapDropdown, openSummaryPanel, clickFindingByText, closeSplitsDialog)
 *     historically no-op silently when their target isn't found, because a
 *     missing hover target still produces a usable (if slightly different)
 *     screenshot. A scenario run has no such tolerance — `strict: true` makes
 *     every one of these throw on a miss instead. The four Insights steps
 *     (selectInsightsTab, expandChartByTitle, setInsightsGroupBy,
 *     clickChartRowByTitle) already throw unconditionally — see their own
 *     comments — and are unaffected by this flag.
 *
 *   `callout` / `clearCallouts` draw and remove a highlight box (and optional
 *   numbered badge) over an element for the next screenshot. They overlay the
 *   page without changing it, so they run in either mode — see drawCallout.
 *
 * Screenshot captures keep the historical defaults (both false→lenient,
 * cosmetic allowed) so none of the 24 existing capture-definitions.mjs
 * targets change behaviour. The scenario runner passes
 * `{ allowCosmetic: false, strict: true }`.
 */

import { injectFile, injectFiles, addFile } from './inject.mjs';
import { mkdtemp, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';

// ─── Cursor helper (cosmetic only) ─────────────────────────────────────────

const CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="22" viewBox="0 0 18 22"><path d="M1 1 L1 18 L5.2 13.8 L8.6 21 L11 19.8 L7.6 12.5 L14 12.5 Z" fill="white" stroke="#333" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

async function injectCursor(page, x, y) {
  await page.evaluate(([svg, cx, cy]) => {
    const el = document.getElementById('__fake-cursor__');
    if (el) el.remove();
    const div = document.createElement('div');
    div.id = '__fake-cursor__';
    Object.assign(div.style, { position: 'fixed', left: `${cx}px`, top: `${cy}px`, width: '18px', height: '22px', pointerEvents: 'none', zIndex: '999999' });
    div.innerHTML = svg;
    document.body.appendChild(div);
  }, [CURSOR_SVG, x, y]);
}

async function removeCursor(page) {
  await page.evaluate(() => { document.getElementById('__fake-cursor__')?.remove(); });
}

// ─── Callouts (annotation drawn over the page at capture time) ────────────
//
// A callout is a highlight box, and optionally a numbered badge, drawn on top
// of an element's bounding box just before a screenshot. Because the box is
// measured from the live element at capture time, it follows the element
// wherever a layout change moves it; a hand-drawn annotation on a saved image
// would silently point at the wrong place instead.
//
// The overlay never takes part in the page: it is position:fixed with
// pointer-events:none, so it changes nothing a later step clicks or measures.
// That is why it is allowed with `allowCosmetic: false`, unlike the cosmetic
// steps below, which alter real layout. It always throws when its target is
// missing, hidden, or ambiguous: a callout drawn round the wrong element is the
// exact failure it exists to prevent.

const CALLOUT_ATTR = 'data-capture-callout';

/**
 * Resolve `target` (any Playwright selector) to the one element a callout or
 * crop should frame. More than one match is an error unless `nth` picks one;
 * `closest` then widens the frame to an ancestor (a CSS selector passed to
 * Element.closest), and `through` to also take in a second element (a row of
 * buttons from the first to the last), for regions with no hook of their own.
 */
export async function resolveFrame(page, target, { nth, closest, through } = {}, what = 'callout') {
  const all = page.locator(target);
  const count = await all.count();
  if (count === 0) throw new Error(`${what}: no element matches "${target}"`);
  if (count > 1 && nth === undefined) {
    throw new Error(`${what}: "${target}" matches ${count} elements — make it unique or pass nth`);
  }
  const el = nth === undefined ? all : all.nth(nth);
  if (nth !== undefined && nth >= count) throw new Error(`${what}: "${target}" has no match at nth=${nth} (found ${count})`);
  const box = await el.evaluate((node, sel) => {
    const frame = sel ? node.closest(sel) : node;
    if (!frame) return { missing: true };
    const r = frame.getBoundingClientRect();
    const cs = getComputedStyle(frame);
    // Only the part an ancestor does not clip away is on screen: a panel that
    // scrolls under the log bar is framed down to the bar, not through it.
    let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
    for (let a = frame.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const o = getComputedStyle(a);
      if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
      const c = a.getBoundingClientRect();
      x1 = Math.max(x1, c.left); y1 = Math.max(y1, c.top); x2 = Math.min(x2, c.right); y2 = Math.min(y2, c.bottom);
    }
    return { x: x1, y: y1, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1), hidden: cs.visibility === 'hidden' || cs.display === 'none' };
  }, closest ?? null);
  if (box.missing) throw new Error(`${what}: "${target}" has no ancestor matching "${closest}"`);
  if (box.hidden || box.width < 1 || box.height < 1) throw new Error(`${what}: "${target}" is not visible (zero size or hidden)`);
  if (through) {
    // Widen the frame to also take in a second element, for a group with no element of its own.
    const end = await resolveFrame(page, through, {}, `${what} (through)`);
    const x = Math.min(box.x, end.x), y = Math.min(box.y, end.y);
    box.width = Math.max(box.x + box.width, end.x + end.width) - x;
    box.height = Math.max(box.y + box.height, end.y + end.height) - y;
    box.x = x; box.y = y;
  }
  const vw = page.viewportSize();
  if (vw && (box.x + box.width <= 0 || box.y + box.height <= 0 || box.x >= vw.width || box.y >= vw.height)) {
    throw new Error(`${what}: "${target}" is outside the viewport`);
  }
  return box;
}

// The numbered label is a tab joined to the box's edge, flat and in the box's
// colour, so it reads as part of the annotation rather than as a control of the
// app. Every call re-places the labels of every callout drawn so far. A label
// may never cover another callout's box or another label; among the places
// left (the box's corners outside, then its sides, then its corners inside) it
// takes the one covering the least of the app's own text and icons, with
// `badgeAt` (tl, tr, bl, br) tried first on a tie. When no place is left, the
// step throws instead of drawing one label over another.
async function drawCallout(page, target, opts = {}) {
  const found = await resolveFrame(page, target, opts, 'callout');
  const pad = opts.pad ?? 4;
  // A frame taller or wider than the viewport (a long side panel) is drawn to
  // the viewport's edge, so all four sides of the box stay in the picture.
  const vp = page.viewportSize() ?? { width: Infinity, height: Infinity };
  const inset = pad + 3;
  const x = Math.max(found.x, inset), y = Math.max(found.y, inset);
  const box = {
    x, y,
    width: Math.min(found.x + found.width, vp.width - inset) - x,
    height: Math.min(found.y + found.height, vp.height - inset) - y,
  };
  const problem = await page.evaluate(([b, pad, badge, prefer, attr, target]) => {
    const colour = '#c2410c';
    const reg = (window.__captureCallouts ??= []);
    const outer = { x: b.x - pad, y: b.y - pad, w: b.width + 2 * pad, h: b.height + 2 * pad };
    const frame = document.createElement('div');
    frame.setAttribute(attr, '');
    Object.assign(frame.style, {
      position: 'fixed', left: `${outer.x}px`, top: `${outer.y}px`, width: `${outer.w}px`, height: `${outer.h}px`,
      border: `3px solid ${colour}`, borderRadius: '6px', boxSizing: 'border-box',
      boxShadow: '0 0 0 1.5px rgba(255,255,255,0.8)', pointerEvents: 'none', zIndex: '2147483646',
    });
    document.body.appendChild(frame);
    reg.push({ outer, badge, prefer, target, tab: null });

    const hit = (a, r, m = 0) => a.x < r.x + r.w + m && r.x < a.x + a.w + m && a.y < r.y + r.h + m && r.y < a.y + a.h + m;
    const area = (a, r) => Math.max(0, Math.min(a.x + a.w, r.x + r.w) - Math.max(a.x, r.x)) * Math.max(0, Math.min(a.y + a.h, r.y + r.h) - Math.max(a.y, r.y));
    for (const c of reg) { c.tab?.remove(); c.tab = null; }
    // What a label should not hide: the app's visible text and icons.
    const content = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || n.parentElement?.closest(`[${attr}]`)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width && r.height) content.push({ x: r.x, y: r.y, w: r.width, h: r.height });
    }
    for (const el of document.querySelectorAll('svg, img, input, select, textarea')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(el).visibility !== 'hidden') content.push({ x: r.x, y: r.y, w: r.width, h: r.height });
    }
    const placed = [];
    for (const c of reg) {
      if (c.badge === undefined || c.badge === null) continue;
      const tab = document.createElement('div');
      tab.setAttribute(attr, '');
      tab.textContent = String(c.badge);
      Object.assign(tab.style, {
        position: 'fixed', left: '0px', top: '0px', visibility: 'hidden', boxSizing: 'border-box',
        minWidth: '24px', padding: '2px 7px', background: colour, color: '#fff',
        font: '700 14px/18px system-ui, -apple-system, sans-serif', textAlign: 'center',
        pointerEvents: 'none', zIndex: '2147483647',
      });
      document.body.appendChild(tab);
      const w = tab.offsetWidth, h = tab.offsetHeight, o = c.outer;
      const at = {
        tl: { x: o.x, y: o.y - h + 3, r: '5px 5px 0 0' },
        tr: { x: o.x + o.w - w, y: o.y - h + 3, r: '5px 5px 0 0' },
        bl: { x: o.x, y: o.y + o.h - 3, r: '0 0 5px 5px' },
        br: { x: o.x + o.w - w, y: o.y + o.h - 3, r: '0 0 5px 5px' },
        'in-tr': { x: o.x + o.w - w, y: o.y, r: '0 5px 0 5px' },
        'in-tl': { x: o.x, y: o.y, r: '5px 0 5px 0' },
        'in-br': { x: o.x + o.w - w, y: o.y + o.h - h, r: '5px 0 5px 0' },
        'in-bl': { x: o.x, y: o.y + o.h - h, r: '0 5px 0 5px' },
        lt: { x: o.x - w + 3, y: o.y, r: '5px 0 0 5px' },
        rt: { x: o.x + o.w - 3, y: o.y, r: '0 5px 5px 0' },
        lb: { x: o.x - w + 3, y: o.y + o.h - h, r: '5px 0 0 5px' },
        rb: { x: o.x + o.w - 3, y: o.y + o.h - h, r: '0 5px 5px 0' },
      };
      const order = [c.prefer, ...['tl', 'tr', 'bl', 'br', 'lt', 'rt', 'lb', 'rb', 'in-tr', 'in-tl', 'in-br', 'in-bl'].filter((k) => k !== c.prefer)];
      let spot = null, best = Infinity;
      for (const p of order.map((k) => at[k])) {
        const r = { x: p.x, y: p.y, w, h };
        if (r.x < 0 || r.y < 0 || r.x + w > innerWidth || r.y + h > innerHeight) continue;
        if (reg.some((other) => other !== c && hit(r, other.outer))) continue;
        if (placed.some((q) => hit(r, q, 3))) continue;
        const covered = content.reduce((sum, t) => sum + area(r, t), 0);
        if (covered < best) { best = covered; spot = p; }
        if (covered === 0) break;
      }
      if (!spot) {
        tab.remove();
        return `callout: no room for label ${c.badge} on "${c.target}" without covering another callout — move a callout or give it a different badgeAt`;
      }
      Object.assign(tab.style, { left: `${spot.x}px`, top: `${spot.y}px`, borderRadius: spot.r, visibility: 'visible' });
      placed.push({ x: spot.x, y: spot.y, w, h });
      c.tab = tab;
    }
    return null;
  }, [box, pad, opts.badge, opts.badgeAt ?? 'tl', CALLOUT_ATTR, target]);
  if (problem) throw new Error(problem);
}

async function clearCallouts(page) {
  await page.evaluate((attr) => {
    for (const el of document.querySelectorAll(`[${attr}]`)) el.remove();
    window.__captureCallouts = [];
  }, CALLOUT_ATTR);
}

// ─── Wait helpers ───────────────────────────────────────────────────────────

export async function waitForSelector(page, selector, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = await page.$(selector);
    if (el) return el;
    await page.waitForTimeout(200);
  }
  throw new Error(`Timeout waiting for selector: ${selector}`);
}

export async function waitForWmapCanvas(page) {
  // WASM parse in headless Chromium can be slow — allow up to 60s for large files
  await waitForSelector(page, '#map-container canvas', 60000);
  // Extra settle time for wmap to finish rendering
  await page.waitForTimeout(800);
}

// ─── wmap toolbar helpers ───────────────────────────────────────────────────

export async function pinWmapToolbar(page, containerSel = '#map-container') {
  await page.evaluate((sel) => {
    const tb = document.querySelector(`${sel} [data-wmap-toolbar]`);
    if (tb) { tb.style.opacity = '1'; tb.style.visibility = 'visible'; }
  }, containerSel);
}

async function hoverMapCanvas(page, containerSel = '#map-container', strict = false) {
  const canvas = await page.$(`${containerSel} canvas`);
  if (!canvas) {
    if (strict) throw new Error(`hoverMap: no canvas found in ${containerSel}`);
    return;
  }
  const box = await canvas.boundingBox();
  if (!box) {
    if (strict) throw new Error(`hoverMap: canvas in ${containerSel} has no bounding box`);
    return;
  }
  await page.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.35);
  await page.waitForTimeout(400);
  await pinWmapToolbar(page, containerSel);
}

async function hoverMapCard(page, idx, strict = false) {
  const cards = await page.$$('#map-container canvas');
  const card = cards[idx];
  if (!card) {
    if (strict) throw new Error(`hoverMapCard: no canvas at index ${idx} (found ${cards.length})`);
    await page.waitForTimeout(400);
    return;
  }
  const box = await card.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
  } else if (strict) {
    throw new Error(`hoverMapCard: canvas at index ${idx} has no bounding box`);
  }
  await page.waitForTimeout(400);
  await pinWmapToolbar(page);
}

async function openSummaryPanel(page, containerSel = '#map-container', strict = false) {
  const status = await page.evaluate((sel) => {
    const root = document.querySelector(sel) ?? document;
    const btn = [...root.querySelectorAll('button')].find(b => b.ariaLabel === 'Summary');
    if (!btn) return 'not-found';
    if (btn.getAttribute('aria-pressed') === 'true') return 'already-open';
    btn.click();
    return 'opened';
  }, containerSel);
  if (status === 'not-found' && strict) {
    throw new Error(`openSummaryPanel: "Summary" button not found in ${containerSel}`);
  }
  await page.waitForTimeout(600);
  await hoverMapCanvas(page, containerSel, false);
}

async function clickFindingByText(page, textFragment, containerSel = '#map-container', strict = false) {
  const found = await page.evaluate(([sel, filter]) => {
    const root = document.querySelector(sel) ?? document;
    const rows = [...root.querySelectorAll('[data-wmap-finding]')];
    const matches = (r) => {
      if (filter && !r.textContent?.includes(filter)) return false;
      let el = r.parentElement;
      while (el && el !== root) { if (el.style.display === 'none') return false; el = el.parentElement; }
      return true;
    };
    let row = rows.find(matches);
    // Sections start closed: open each in turn until one shows the row, and close the others again.
    if (!row) {
      for (const head of root.querySelectorAll('button[aria-expanded="false"]')) {
        head.click();
        row = [...root.querySelectorAll('[data-wmap-finding]')].find(matches);
        if (row) break;
        head.click();
      }
    }
    if (!row) return false;
    let panel = row.parentElement;
    while (panel) { const oy = getComputedStyle(panel).overflowY; if (oy === 'auto' || oy === 'scroll') break; panel = panel.parentElement; }
    if (panel) panel.scrollTop = Math.max(0, row.offsetTop - 40);
    row.dataset.wmapFindingTarget = 'pending';
    return true;
  }, [containerSel, textFragment]);
  if (!found) {
    if (strict) throw new Error(`clickFindingByText: no finding matching "${textFragment}" in ${containerSel}`);
    return;
  }
  await page.click('[data-wmap-finding-target="pending"]');
  await page.evaluate(() => { delete document.querySelector('[data-wmap-finding-target="pending"]')?.dataset.wmapFindingTarget; });
  await page.waitForTimeout(400);
}

// Every wafermap toolbar menu is a `[role="menu"]`, and its rows are `[role^="menuitem"]`, named by their `aria-label` when they
// have one (the View menu's icon buttons, the legend positions, the columns) and otherwise by their text without the tick.
// The controls were regrouped under View, so a step written for an old button name finds the menu that holds the item now.
function wmapMenuTarget(btnLabel, itemLabel) {
  if (btnLabel === 'Overlays' || btnLabel === 'Orientation') return ['View', itemLabel];
  if (btnLabel === 'Legend style') return ['View', itemLabel === undefined || itemLabel === null ? itemLabel : `Legend position: ${itemLabel}`];
  if (btnLabel === 'Columns') return ['View', itemLabel === 'Auto' ? 'Columns: Auto' : itemLabel];
  return [btnLabel, itemLabel];
}

/** Click the visible button with this aria-label (the chrome row's, not a hidden gallery card's). */
async function clickWmapButton(page, label) {
  await page.locator(`button[aria-label="${label}"]:visible, button[data-wmap-mode-button][aria-label^="${label}: "]:visible`).first().click();
  await page.waitForTimeout(300);
}

/** Click the open menu's row named `itemLabel` (its aria-label, else its text without the tick, else its text's start). */
async function clickWmapMenuItem(page, itemLabel) {
  return page.evaluate((label) => {
    const rows = [...document.querySelectorAll('[role="menu"] [role^="menuitem"]')];
    const name = (r) => r.getAttribute('aria-label') ?? r.textContent?.replace('✓', '').trim();
    const row = rows.find(r => name(r) === label) ?? rows.find(r => name(r)?.startsWith(label));
    if (!row) return false;
    row.click();
    return true;
  }, itemLabel);
}

async function selectWmapDropdownItem(page, btnAriaLabel, itemLabel) {
  const [btn, item] = wmapMenuTarget(btnAriaLabel, itemLabel);
  await clickWmapButton(page, btn);
  if (!await clickWmapMenuItem(page, item)) throw new Error(`Dropdown item not found: "${item}" in "${btn}"`);
  await page.waitForTimeout(200);
  // A check row or an icon button leaves its menu open, and Escape returns focus to the button: no focus ring in a picture.
  if (await page.$('[role="menu"]')) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  await page.evaluate(() => document.activeElement?.blur?.());
}

async function openWmapDropdown(page, btnAriaLabel, highlightItem = null, strict = false) {
  const [btn, item] = wmapMenuTarget(btnAriaLabel, highlightItem ?? undefined);
  try {
    await clickWmapButton(page, btn);
  } catch (e) {
    if (strict) throw new Error(`openWmapDropdown: button not found for aria-label "${btn}"`);
    return;
  }
  if (item) {
    await page.evaluate((label) => {
      const name = (r) => r.getAttribute('aria-label') ?? r.textContent?.replace('✓', '').trim();
      const row = [...document.querySelectorAll('[role="menu"] [role^="menuitem"]')].find(r => name(r) === label);
      if (row) row.style.fontWeight = 'bold';
    }, item);
  }
  await pinWmapToolbar(page);
  await page.waitForTimeout(100);
}

// Keeps what the dialog changed: Apply when there is something to apply, else Cancel (Apply is disabled).
async function closeSplitsDialog(page, strict = false) {
  const clicked = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('div[role="dialog"] button')];
    const b = btns.find(b => /^Apply/.test(b.textContent?.trim() ?? '') && !b.disabled)
      ?? btns.find(b => b.textContent?.trim() === 'Cancel');
    if (!b) return false;
    b.click();
    return true;
  });
  if (!clicked && strict) {
    throw new Error('closeSplitsDialog: no Apply or Cancel button found in an open dialog');
  }
  await page.waitForTimeout(400);
}

// ─── Test-selector dismissal (also used directly by capture-definitions.mjs's
// screenshotFn entries — exported, not just switch-case-local) ─────────────

const SELECTOR_SEL = '#tsmap-test-selector-overlay';

// A small lot imports every test with no selector (main.ts isCheapToImportAll)
// and says so in the log: "N tests imported". Per page: how many such lines
// have been accounted for, and whether one was seen by waitForOverlay but not
// yet consumed by a dismiss step.
const importState = new WeakMap();

async function importedLineCount(page) {
  return page.evaluate(() => [...document.querySelectorAll('#log-list *')]
    .filter(e => !e.children.length && /\d+ tests? imported/.test(e.textContent ?? '')).length);
}

/**
 * Wait for the outcome of a load's test step: 'selector' when the selector
 * overlay is up, 'imported' when a small lot took every test with no selector.
 * A pending 'imported' outcome is remembered until a dismiss step consumes it,
 * so `waitForOverlay` followed by `dismissSelector*` sees one event, not two.
 */
export async function awaitTestStep(page, { consume = false, timeout = 30000 } = {}) {
  const st = importState.get(page) ?? { seen: 0, pending: false };
  importState.set(page, st);
  const start = Date.now();
  for (;;) {
    if (await page.$(SELECTOR_SEL)) return 'selector';
    if (st.pending) { if (consume) st.pending = false; return 'imported'; }
    const n = await importedLineCount(page);
    if (n > st.seen) {
      st.seen = n;
      st.pending = !consume;
      return 'imported';
    }
    if (Date.now() - start > timeout) throw new Error('Timeout waiting for the test selector or an automatic test import');
    await page.waitForTimeout(200);
  }
}

/** Open Setup ▾ → Tests… on a loaded lot and wait for the selector overlay. */
export async function openTestsDialog(page) {
  await waitForWmapCanvas(page);
  await page.click('#lot-btn');
  await page.waitForTimeout(150);
  const opened = await page.evaluate(() => {
    const row = [...document.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Tests…'));
    if (!row) return false;
    row.click();
    return true;
  });
  if (!opened) throw new Error('openTestsDialog: no "Tests…" row found in the Setup menu');
  await waitForSelector(page, SELECTOR_SEL);
  await page.waitForTimeout(300);
}

/** Click a selector-overlay button by its exact label, then the confirm button (Import…/Apply…). */
async function chooseAndConfirm(page, label) {
  await page.evaluate((label) => {
    const btns = [...document.querySelectorAll('#tsmap-test-selector-overlay button')];
    btns.find(b => b.textContent?.trim() === label)?.click();
  }, label);
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#tsmap-test-selector-overlay button')];
    const b = btns.find(b => /^(Import|Apply)/.test(b.textContent?.trim() ?? ''));
    if (b) b.id = '__import-btn__';
  });
  await page.click('#__import-btn__');
}

/** Click "Select all" then Import — loads all tests. A small lot has already imported them all. */
export async function dismissSelector(page) {
  if (await awaitTestStep(page, { consume: true }) === 'imported') { await waitForWmapCanvas(page); return; }
  await chooseAndConfirm(page, 'Select all');
  await waitForWmapCanvas(page);
}

/** Like dismissSelector, but waits for the rename overlay afterward (multi-file loads). */
export async function dismissSelectorThenRename(page) {
  if (await awaitTestStep(page, { consume: true }) === 'selector') await chooseAndConfirm(page, 'Select all');
  await waitForSelector(page, '#tsmap-rename-overlay');
  await page.waitForTimeout(300);
}

/** Click "Select none" then Import — loads bin data only, no test values. */
export async function dismissSelectorSelectNone(page) {
  if (await awaitTestStep(page, { consume: true }) === 'imported') {
    // No selector was offered: take the tests away afterwards, through Setup ▾ → Tests….
    await openTestsDialog(page);
    await chooseAndConfirm(page, 'Select none');
    await page.waitForSelector(SELECTOR_SEL, { state: 'detached', timeout: 30000 });
    await page.waitForTimeout(1500);
    return;
  }
  await chooseAndConfirm(page, 'Select none');
  await waitForWmapCanvas(page);
}

// ─── Step runner ────────────────────────────────────────────────────────────

async function runStep(page, name, args, baseUrl, { allowCosmetic, strict, tempDirs = [] }) {
  switch (name) {

    case 'loadFile': {
      await injectFile(page, args[0], baseUrl);
      await page.waitForTimeout(500);
      break;
    }

    case 'loadFiles': {
      await injectFiles(page, args[0], baseUrl);
      await page.waitForTimeout(500);
      break;
    }

    case 'addFiles': {
      await addFile(page, args[0]);
      await page.waitForTimeout(500);
      break;
    }

    case 'filterFiles': {
      // The standalone "Filter files…" toolbar button is gone — it was a third
      // sibling to Open/Add that differed on a different axis (how to pick, not
      // what to do). The filter table is now reached by scanning a folder, so
      // this drives the Open files menu's Scan a folder… row instead.
      //
      // That input is `webkitdirectory`, and Chromium REFUSES a list of
      // individual files for one ("requires passing a path to a directory") —
      // this step used to hand setFiles the file list directly and had been
      // failing ever since, which is why docs/images/file-filter.png went
      // stale while every other capture kept refreshing. Passing the shared
      // testdata/ folder instead would fix the throw but change the picture:
      // 17 entries would be scanned where the doc text promises four. So the
      // requested files are staged into a temp directory and THAT is scanned,
      // which keeps the caller's file list meaningful.
      //
      // The staged copy CANNOT be removed when this step returns: setFiles
      // only hands Chromium the path, and the scan that actually reads those
      // files is still in flight until waitForFilterScan. So the dir is
      // registered with the run and torn down by runSetup's finally instead.
      // Without that it leaked a full copy of every requested fixture per
      // run — on a tmpfs /tmp that is leaked RAM, not disk (40 abandoned
      // dirs / 2.5 GB had accumulated before this was fixed).
      const files = Array.isArray(args[0]) ? args[0] : [args[0]];
      const scanDir = await mkdtemp(join(tmpdir(), 'tsmap-scan-'));
      tempDirs.push(scanDir);
      await Promise.all(files.map(f => copyFile(f, join(scanDir, basename(f)))));
      // Chromium has `showDirectoryPicker`, which the web build prefers
      // (platform.ts `pickFolderViaHandle`) and which Playwright cannot drive —
      // it raises no `filechooser` event, so this step timed out from b859cbf
      // on. Hiding it sends the scan down the `webkitdirectory` fallback, the
      // same scan pipeline and the same table.
      await page.evaluate(() => { window.showDirectoryPicker = undefined; });
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        (async () => { await page.click('#open-btn'); await page.getByText('Scan a folder…').first().click(); })(),
      ]);
      await chooser.setFiles(scanDir);
      break;
    }

    case 'waitForFilterScan': {
      // The table is only constructed once every scan has resolved, so its
      // presence in the modal IS the completion signal — no fixed sleep.
      await waitForSelector(page, '.tsmap-modal-box table tbody tr');
      await page.waitForTimeout(300);
      break;
    }

    case 'waitForWafers':
      await waitForWmapCanvas(page);
      break;

    case 'waitForOverlay':
      // The test selector is skipped for a small lot, so wait for either outcome
      // for it; any other overlay is awaited as before.
      if ((args[0] ?? SELECTOR_SEL) === SELECTOR_SEL) await awaitTestStep(page);
      else await waitForSelector(page, args[0]);
      await page.waitForTimeout(300);
      break;

    case 'openTestsDialog':
      await openTestsDialog(page);
      break;

    case 'desktopMode': {
      // ['desktopMode', true|false] — reload the page as the desktop app (Tauri bridge stood in, see lib/desktop-mock.mjs)
      // or as the browser build again. A reload drops whatever was loaded, so use it between parts of a lesson.
      await page.evaluate((on) => {
        if (on) localStorage.setItem('lesson:desktop', '1'); else localStorage.removeItem('lesson:desktop');
      }, args[0] !== false);
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      break;
    }

    case 'dismissSelector':
      await dismissSelector(page);
      break;

    case 'dismissSelectorThenRename':
      await dismissSelectorThenRename(page);
      break;

    case 'dismissSelectorSelectNone':
      await dismissSelectorSelectNone(page);
      break;

    case 'openInsights': {
      // The Insights side of wmap's Maps | Insights switch — tsmap's bespoke Charts view
      // (#charts-btn, .chart-card) was removed and folded into wmap.
      await page.click('[data-wmap-view="insights"]');
      await page.waitForTimeout(1200);
      break;
    }

    case 'selectInsightsTab': {
      // Insights tab-bar buttons have no class/id — wmap's insightsTab.ts sets
      // only textContent — so match on exact label text. Always throws on a
      // miss (see file header): a silent no-op here would produce a
      // screenshot of the wrong sub-tab under the right filename.
      const label = args[0];
      const tabbed = await page.evaluate((lbl) => {
        const btn = [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === lbl);
        if (!btn) return false;
        btn.click();
        return true;
      }, label);
      if (!tabbed) throw new Error(`Insights sub-tab not found: "${label}" (renamed in wmap?)`);
      await page.waitForTimeout(500);
      break;
    }

    case 'expandChartByTitle': {
      // wmap's chart cards carry no class/id on the card or the Expand button
      // — match the card by its heading text, then find the Expand button
      // among that heading's siblings by its `aria-label` (was matched on a
      // native `title="Expand"` attribute, but wmap's `attachChartTip`
      // — themed tooltips replacing native `title` on chart-card header
      // controls, wmap 0.25.0 — removed that attribute entirely, so every
      // capture through this matcher started failing at once; `aria-label`
      // was always present alongside it and is the more robust choice
      // anyway, being semantic rather than a tooltip implementation detail).
      // Always throws on a miss (see file header).
      const wanted = args[0];
      const expanded = await page.evaluate((titleText) => {
        const headings = [...document.querySelectorAll('div')]
          .filter(d => d.children.length === 0 && d.textContent?.trim().startsWith(titleText));
        for (const h of headings) {
          const headingRow = h.parentElement;
          const btn = headingRow && [...headingRow.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Expand');
          if (btn) { btn.click(); return true; }
        }
        return false;
      }, wanted);
      if (!expanded) throw new Error(`Chart card / Expand button not found for title: "${wanted}" (renamed in wmap?)`);
      await page.waitForTimeout(800);
      break;
    }

    case 'hoverMap':
      await hoverMapCanvas(page, args[0] ?? '#map-container', strict);
      break;

    case 'hoverMapCard':
      await hoverMapCard(page, args[0] ?? 0, strict);
      break;

    case 'clickToolbarBtn': {
      const label = args[0];
      await page.evaluate((lbl) => {
        const btn = [...document.querySelectorAll('button')].find(b => (b.dataset.wmapModeButton ? 'Plot mode' : b.ariaLabel) === lbl);
        if (!btn) return;
        let el = btn.parentElement;
        while (el) { if (el.hasAttribute('data-wmap-toolbar')) { el.style.opacity = '1'; el.style.visibility = 'visible'; break; } el = el.parentElement; }
      }, label);
      await page.click(`button[aria-label="${label}"], button[data-wmap-mode-button][aria-label^="${label}: "]`);
      await page.waitForTimeout(300);
      break;
    }

    case 'openWmapDropdown':
      await openWmapDropdown(page, args[0], args[1] ?? null, strict);
      break;

    case 'selectWmapMenuItem':
      // ['selectWmapMenuItem', toolbarAriaLabel, itemLabel] — any wmap toolbar
      // dropdown (Columns, Overlays, …); throws if the item is missing.
      await selectWmapDropdownItem(page, args[0], args[1]);
      break;

    case 'selectWmapMode':
      await selectWmapDropdownItem(page, 'Plot mode', args[0]);
      break;

    case 'openSummaryPanel':
      await openSummaryPanel(page, args[0] ?? '#map-container', strict);
      break;

    case 'clickFindingByText':
      await clickFindingByText(page, args[0], args[1] ?? '#map-container', strict);
      break;

    case 'openSplitsDialog': {
      // Splits… lives in the Setup ▾ menu — open the menu first, then pick the
      // row by its visible label (built in JS, carries no id/selector).
      await page.click('#lot-btn');
      await page.waitForTimeout(150);
      const opened = await page.evaluate(() => {
        const row = [...document.querySelectorAll('button')]
          .find(b => b.textContent?.trim().startsWith('Splits'));
        if (!row) return false;
        row.click();
        return true;
      });
      if (!opened) throw new Error('openSplitsDialog: no "Splits…" row found in the Lot menu');
      await waitForSelector(page, 'div[role="dialog"]');
      await page.waitForTimeout(300);
      break;
    }

    case 'closeSplitsDialog':
      await closeSplitsDialog(page, strict);
      break;

    case 'loadSplitsFile': {
      // Splits are loaded via a real file picker, so this must arm
      // Playwright's filechooser listener before the click. .first(): when
      // nothing is assigned yet the empty-state banner shows its own
      // "Load splits…" button alongside the footer one — both trigger the
      // same load.
      const filePath = args[0];
      // The web app prefers showOpenFilePicker() in Chromium, which does not
      // emit Playwright's filechooser event. Use the hidden input fallback for
      // scripted captures, just as addFile() does for data files.
      await page.evaluate(() => { window.showOpenFilePicker = undefined; });
      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.locator('div[role="dialog"] button', { hasText: 'Load splits…' }).first().click(),
      ]);
      await chooser.setFiles(filePath);
      await page.waitForTimeout(500);
      break;
    }

    case 'setInsightsGroupBy': {
      // The Insights "Group by:" picker is a themed button + popup listbox
      // (chartShell.ts makeListSelect, reached via makeLabeledSelect), NOT a
      // native <select> — it stopped being one when wmap converted these so
      // they'd follow the host theme on WebKitGTK. So it has to be *driven*,
      // not assigned: click the trigger, then click the option row by its
      // text. Always throws on a miss.
      const label = args[0];
      const opened = await page.evaluate(() => {
        const labels = [...document.querySelectorAll('label')];
        const groupByLabel = labels.find(l => l.textContent?.trim().startsWith('Group by:'));
        const trigger = groupByLabel?.querySelector('button');
        if (!trigger) return false;
        trigger.click();
        return true;
      });
      if (!opened) throw new Error('Insights "Group by:" trigger not found (renamed/restructured in wmap?)');
      await page.waitForTimeout(150);
      const picked = await page.evaluate((optionLabel) => {
        const row = [...document.querySelectorAll('[role="option"]')]
          .find(o => o.textContent?.trim().startsWith(optionLabel));
        if (!row) return false;
        row.click();
        return true;
      }, label);
      if (!picked) throw new Error(`Insights "Group by:" option not found: "${label}"`);
      await page.waitForTimeout(600);
      break;
    }

    case 'clickChartRowByTitle': {
      // Click a specific row inside the canvas of the chart card whose
      // heading starts with the given title — row geometry matches
      // chartShell.ts PADDING=12 and barPanel.ts ROW_HEIGHT=24/ROW_GAP=5.
      const wanted = args[0];
      const rowIdx = args[1] ?? 0;
      const box = await page.evaluate((titleText) => {
        const headings = [...document.querySelectorAll('div')]
          .filter(d => d.children.length === 0 && d.textContent?.trim().startsWith(titleText));
        for (const h of headings) {
          const card = h.parentElement?.parentElement;
          const canvas = card?.querySelector('canvas');
          if (canvas) {
            const r = canvas.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
          }
        }
        return null;
      }, wanted);
      if (!box) throw new Error(`Chart card canvas not found for title: "${wanted}" (renamed in wmap?)`);
      const PADDING = 12, ROW_HEIGHT = 24, ROW_GAP = 5;
      const y = box.y + PADDING + rowIdx * (ROW_HEIGHT + ROW_GAP) + ROW_HEIGHT / 2;
      const x = box.x + box.width / 2;
      await page.mouse.click(x, y);
      // Park the pointer off the canvas afterwards: wmap's charts show a
      // hover tooltip that follows the cursor and stays pinned over the data
      // for as long as the pointer sits there.
      await page.mouse.move(2, 2);
      await page.waitForTimeout(500);
      break;
    }

    case 'clickChartColumnByTitle': {
      // Column-hit-test click for capability.ts's per-test grid (e.g.
      // "Process capability" — one column per test, not the row-based
      // layout clickChartRowByTitle/expandChartByTitle target). Unlike
      // those two (which walk headings by text — see their own comments on
      // why, predating the data-wmap-* hooks), this locates the card via
      // data-wmap-chart-card/data-wmap-chart-title directly — added
      // alongside those hooks, so new steps should
      // prefer them over the heading-text walk.
      // `plotInset` is the width (px) of the chart's own left margin (its y axis) that
      // the columns do not use; without it a click lands in the margin, not a column.
      const [wanted, colIdx, numCols, plotInset = 0] = args;
      const box = await page.evaluate((titleText) => {
        const card = [...document.querySelectorAll('[data-wmap-chart-card]')]
          .find(c => c.dataset.wmapChartTitle === titleText);
        const canvas = card?.querySelector('canvas');
        if (!canvas) return null;
        const r = canvas.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }, wanted);
      if (!box) throw new Error(`Chart card canvas not found for data-wmap-chart-title: "${wanted}"`);
      const x = box.x + plotInset + (colIdx + 0.5) / numCols * (box.width - plotInset);
      const y = box.y + box.height / 2;
      await page.mouse.click(x, y);
      await page.mouse.move(2, 2);
      await page.waitForTimeout(400);
      break;
    }

    case 'expandLogPanel':
      await page.click('#log-toggle');
      await page.waitForTimeout(300);
      break;

    case 'showCursorOn': {
      if (!allowCosmetic) throw new Error('showCursorOn: cosmetic steps are disabled for this run');
      const target = args[0];
      const ox = args[1] ?? 0;
      const oy = args[2] ?? 0;
      const isSel = /^[.#\[a-z]/i.test(target) && !/\s/.test(target.split('[')[0]);
      const el = isSel ? await page.$(target) : (await page.$(`[aria-label="${target}"]`) ?? await page.$(target));
      if (el) {
        const box = await el.boundingBox();
        if (box) await injectCursor(page, box.x + box.width / 2 + ox, box.y + box.height / 2 + oy);
      }
      break;
    }

    case 'hideCursor':
      if (!allowCosmetic) throw new Error('hideCursor: cosmetic steps are disabled for this run');
      await removeCursor(page);
      break;

    case 'shrinkPanelToContent': {
      if (!allowCosmetic) throw new Error('shrinkPanelToContent: cosmetic steps are disabled for this run');
      await page.evaluate(() => {
        const panel = document.querySelector('.mapping-panel');
        if (panel) { panel.style.flex = 'none'; panel.style.maxHeight = 'none'; }
        const scroll = document.querySelector('.mapping-scroll');
        if (scroll) { scroll.style.flex = 'none'; scroll.style.overflow = 'visible'; scroll.style.maxHeight = 'none'; }
      });
      await page.waitForTimeout(100);
      break;
    }

    case 'shrinkModalToContent': {
      if (!allowCosmetic) throw new Error('shrinkModalToContent: cosmetic steps are disabled for this run');
      await page.evaluate(() => {
        const box = document.querySelector('.tsmap-modal-box');
        if (!box) return;
        box.style.height = 'auto';
        box.style.maxHeight = 'none';
        box.style.width = 'max-content';
        box.style.maxWidth = 'none';
        for (const el of box.querySelectorAll('*')) {
          const cs = getComputedStyle(el);
          if (cs.overflowY === 'auto' || cs.overflowY === 'scroll'
            || cs.overflowX === 'auto' || cs.overflowX === 'scroll') {
            el.style.flex = 'none';
            el.style.overflow = 'visible';
            el.style.maxHeight = 'none';
          }
        }
      });
      await page.waitForTimeout(150);
      break;
    }

    case 'callout':
      // ['callout', target, { badge?, badgeAt?: 'tl'|'tr'|'bl'|'br', nth?, closest?, through?, pad? }] — see drawCallout.
      // Throws when the target is missing, ambiguous or hidden, or when a label has nowhere to go.
      await drawCallout(page, args[0], args[1] ?? {});
      break;

    case 'clearCallouts':
      await clearCallouts(page);
      break;

    case 'click': {
      // Generic CSS-selector click — Playwright throws on its own if it
      // doesn't resolve. For elements with a real id/unique selector; when
      // the only handle is visible button text, use clickButtonByText.
      // ['click', selector, [x, y]] clicks at a point given as fractions of the
      // element's box, as rightClick does (a map's empty corner, say).
      if (Array.isArray(args[1])) {
        const box = await page.locator(args[0]).first().boundingBox({ timeout: 5000 });
        if (!box) throw new Error(`click: "${args[0]}" has no bounding box`);
        await page.mouse.click(box.x + box.width * args[1][0], box.y + box.height * args[1][1]);
      } else {
        await page.click(args[0]);
      }
      break;
    }

    case 'ctrlClick':
      // ['ctrlClick', selector]: a click with Ctrl held, as a card header's "pick this wafer" asks for.
      await page.click(args[0], { modifiers: ['Control'] });
      break;

    case 'clickButtonByText': {
      // Click a <button> inside containerSelector matched on exact,
      // trimmed textContent — for dialogs whose buttons carry no id/class/
      // aria-label of their own (e.g. filterTable.ts's toolbar). Always
      // throws on a miss, regardless of `strict` — this step has no
      // existing lenient caller to stay compatible with (new in the
      // scenario runner), so there's no reason to allow a silent no-op.
      const [containerSelector, text] = args;
      const clicked = await page.evaluate(([sel, t]) => {
        const root = document.querySelector(sel);
        if (!root) return 'no-container';
        const btn = [...root.querySelectorAll('button')].find(b => b.textContent?.trim() === t);
        if (!btn) return 'no-button';
        btn.click();
        return 'ok';
      }, [containerSelector, text]);
      if (clicked === 'no-container') throw new Error(`clickButtonByText: container not found: ${containerSelector}`);
      if (clicked === 'no-button') throw new Error(`clickButtonByText: no button with text "${text}" in ${containerSelector}`);
      break;
    }

    case 'hover':
      // Playwright-native hover on any selector — throws if it doesn't resolve.
      // Also the way to park the pointer somewhere neutral before a capture, so
      // no tooltip from an earlier click is left open in the picture.
      await page.hover(args[0]);
      await page.waitForTimeout(200);
      break;

    case 'selectOption':
      // ['selectOption', selector, label] — pick an option of a native <select> by its visible label; throws if
      // the select or the option is missing.
      await page.selectOption(args[0], { label: args[1] }, { timeout: 5000 });
      await page.waitForTimeout(200);
      break;

    case 'press':
      // ['press', key] — a keyboard press on whatever has focus (e.g. 'Escape' to close a menu).
      await page.keyboard.press(args[0]);
      await page.waitForTimeout(200);
      break;

    case 'fillInput': {
      // page.fill throws on its own if the selector doesn't resolve — no
      // strict-mode gating needed, matches every other Playwright-native step.
      const [selector, value] = args;
      await page.fill(selector, value);
      break;
    }

    case 'wait':
      await page.waitForTimeout(args[0] ?? 300);
      break;

    case 'scroll':
      await page.evaluate(([x, y]) => window.scrollTo(x, y), [args[0] ?? 0, args[1] ?? 0]);
      break;

    case 'drag': {
      // ['drag', selector, [x1, y1], [x2, y2]] — press at one point of the element, move to another and release. The
      // points are fractions of the element's box (0 to 1), so the drag follows the element wherever the layout puts it;
      // with several matches the first is used. Throws if the selector matches nothing.
      const [selector, [x1, y1], [x2, y2]] = args;
      const box = await page.locator(selector).first().boundingBox({ timeout: 5000 });
      if (!box) throw new Error(`drag: "${selector}" has no bounding box`);
      await page.mouse.move(box.x + box.width * x1, box.y + box.height * y1);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * x2, box.y + box.height * y2, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(600);
      break;
    }

    case 'chooseFile': {
      // ['chooseFile', buttonSelector, filePath] — click a button that opens a file picker and give the picker a file. The web
      // app prefers showOpenFilePicker(), which Playwright cannot see, so it is switched off to use the hidden input instead.
      const [selector, filePath] = args;
      await page.evaluate(() => { window.showOpenFilePicker = undefined; });
      const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 10000 }), page.locator(selector).first().click()]);
      await chooser.setFiles(filePath);
      await page.waitForTimeout(800);
      break;
    }

    case 'rightClick': {
      // ['rightClick', selector, [x, y]?] — a right click on the element's first match, at a point given as fractions (0 to 1)
      // of its box (the centre when omitted), for menus that open on a context click. Throws if the selector matches nothing.
      const [selector, at = [0.5, 0.5]] = args;
      const box = await page.locator(selector).first().boundingBox({ timeout: 5000 });
      if (!box) throw new Error(`rightClick: "${selector}" has no bounding box`);
      await page.mouse.click(box.x + box.width * at[0], box.y + box.height * at[1], { button: 'right' });
      await page.waitForTimeout(500);
      break;
    }

    case 'expand': {
      // ['expand', selector]: click a disclosure button only when it is closed (aria-expanded is not "true"),
      // so a step reads the same whether or not an earlier one already opened it.
      const btn = page.locator(args[0]).first();
      if ((await btn.getAttribute('aria-expanded', { timeout: 5000 })) !== 'true') { await btn.click(); await page.waitForTimeout(300); }
      break;
    }

    case 'scrollTop':
      // ['scrollTop', selector, y = 0] — set one element's own scroll position, e.g. '#map-container' back to the top after
      // a click scrolled it. Throws if the selector matches nothing.
      await page.locator(args[0]).evaluate((el, y) => { el.scrollTop = y; }, args[1] ?? 0, { timeout: 5000 });
      await page.waitForTimeout(300);
      break;

    case 'setViewport':
      // ['setViewport', width, height] — resize the page, so a wide card can be shot at a narrower layout (its
      // table wraps and reads larger on a slide). Set it back in a later step; the size lasts for the run.
      await page.setViewportSize({ width: args[0], height: args[1] });
      await page.waitForTimeout(800);
      break;

    case 'scrollIntoView':
      // ['scrollIntoView', selector] — scroll the element's nearest scrolling ancestor, such as the Summary panel
      // (which scrolls inside itself), until the element is at its top, below any sticky header inside it. The page itself never moves. Throws if the
      // selector matches nothing or nothing scrolls.
      // An optional second argument leaves that many more pixels above it, for a bar that sticks outside the scroller (Insights' tab bar).
      await page.locator(args[0]).first().evaluate((el, extra) => {
        let box = el.parentElement;
        while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
        if (!box) throw new Error('scrollIntoView: nothing scrolls round the element');
        // A sticky header inside the scroller (the Summary panel's title) would cover the element, so leave room for it.
        // Several can stick (the Summary panel's title; Insights' tab bar), so leave room for the tallest.
        const room = Math.max(0, ...[...box.querySelectorAll('*')].filter((e) => getComputedStyle(e).position === 'sticky').map((e) => e.getBoundingClientRect().height));
        box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - room - extra;
      }, args[1] ?? 0, { timeout: 5000 });
      await page.waitForTimeout(300);
      break;

    default:
      throw new Error(`Unknown setup step: "${name}"`);
  }
}

/**
 * Runs a sequence of steps, returning per-step results. Throws on the first
 * failure — the thrown error carries `.stepResults` (everything that
 * succeeded before the failure) and `.failedStep` for callers that want to
 * report exactly where things broke.
 *
 * Owns the lifetime of any scratch directory a step stages files into
 * (currently only filterFiles): steps push onto `tempDirs` and every entry is
 * removed here, on the success and failure paths alike. Run-scoped rather
 * than step-scoped because a step's directory is still being read by the app
 * after the step itself returns.
 *
 * A caller whose later steps still read those files passes its own
 * `opts.tempDirs` list and removes the directories itself (`removeTempDirs`):
 * a scenario's next beat loads what the previous beat scanned, so removing
 * them when the first beat's steps end left the app reading deleted files
 * ("A requested file or directory could not be found").
 */
export async function runSetup(page, steps, baseUrl, opts = {}) {
  const allowCosmetic = opts.allowCosmetic ?? true;
  const strict = opts.strict ?? false;
  const results = [];
  const callerOwnsDirs = opts.tempDirs !== undefined;
  const tempDirs = opts.tempDirs ?? [];
  try {
    for (let i = 0; i < steps.length; i++) {
      const [name, ...args] = steps[i];
      const t0 = Date.now();
      try {
        await runStep(page, name, args, baseUrl, { allowCosmetic, strict, tempDirs });
        results.push({ index: i, name, args, ms: Date.now() - t0, ok: true });
      } catch (err) {
        results.push({ index: i, name, args, ms: Date.now() - t0, ok: false, error: err.message });
        const wrapped = new Error(`step ${i} [${name}] failed: ${err.message}`);
        wrapped.cause = err;
        wrapped.stepResults = results;
        wrapped.failedStep = { index: i, name, args };
        throw wrapped;
      }
    }
    return results;
  } finally {
    if (!callerOwnsDirs) await removeTempDirs(tempDirs);
  }
}

/**
 * Remove scratch directories staged by `runSetup` steps. Never lets teardown mask a step failure: a scratch dir that
 * won't delete is a disk-space nuisance, not a reason to lose the error that says which step broke.
 */
export async function removeTempDirs(dirs) {
  for (const dir of dirs) {
    try {
      await rm(dir, { recursive: true, force: true });
    } catch (err) {
      console.warn(`warning: could not remove scratch dir ${dir}: ${err.message}`);
    }
  }
}
