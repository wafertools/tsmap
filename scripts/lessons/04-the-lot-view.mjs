/**
 * Lesson 04 — The lot view: gallery, stack and splits. Screenshots for docs/learn/04-the-lot-view.md.
 *
 * EDGE-LOT-01, whose edge-ring defect stacks into a clear pattern, as a gallery and then stacked on the gallery
 * toolbar's Plot mode (hard bins, soft bins, test values and the aggregation method). Then the sample lot: the toggle
 * that selects the same dies on every wafer (after one selection on a single card), a wafer detached with Open full
 * view and put back with Reattach to gallery, and Setup ▾ → Splits…: the dialog, split names in the map labels, and
 * assigning a split to some wafers. Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';
import { SAMPLEDATA } from '../lib/paths.mjs';

const EDGE = `${SAMPLEDATA}/EDGE-LOT-01.zip`;
const GT = '[data-wmap-chrome-row]:has([data-wmap-view-switch])';
const CARD = '.wmap-gallery-card';
const BIN = '[role="dialog"]:has(input[aria-label="Tick every row that matches the filter"])';
const DIALOG = 'div[role="dialog"]';
const btn = (label) => `${GT} button:is([aria-label="${label}"], [aria-label^="${label}:"])`;
// The mode is switched on in View → Selection; while it is on, a pill in the top row says so and counts the selected die positions.
const SAME = `${GT} button[data-wmap-select-across]`;
const SAME_ROW = `[role="menu"][aria-label="View"] [role^="menuitem"]:has-text("Select the same dies on every wafer")`;
const menu = (label) => `[role="menu"][aria-label="${label}"]`;
const row = (text) => `[role^="menuitem"]:has-text("${text}")`;
const PARK = ['hover', '#toolbar-title'];
const dlg = (text) => `${DIALOG} ${text}`;
const rowBox = (wafer) => dlg(`label:has-text("${wafer}")`);

/** A shot of an open toolbar menu: the menu and its button, with room round them. */
const menuShot = (name, label, callouts = []) => ({
  name,
  clip: { target: menu(label), pad: 70 },
  callouts: [[btn(label), { pad: 2 }], ...callouts],
});

/** The header strip of the first three cards, where the split shows after the wafer ID. */
const HEADERS = { target: `${CARD} >> nth=0`, through: `${CARD} >> nth=2`, maxHeight: 56, pad: 8 };
const firstHeader = (describe, expect) => ({
  name: 'first-card-header',
  describe,
  get: (page) => page.locator(CARD).first().innerText(),
  expect,
});
const chooseMode = (name) => [['click', btn('Plot mode')], ['wait', 300], ['click', `${menu('Plot mode')} ${row(name)}`], ['wait', 1000], PARK];

export const scenario = {
  session: '04',
  title: 'The lot view: gallery, stack and splits',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-gallery',
      title: 'EDGE-LOT-01 as a gallery, with the Summary panel closed to give the cards room',
      steps: [['loadFile', EDGE], ['waitForWafers'], ['click', 'button[data-wmap-summary-toggle]:visible'], ['wait', 800], PARK],
      checks: [{
        name: 'eight-cards',
        describe: 'the gallery shows 8 wafer cards',
        get: (page) => page.locator(CARD).count(),
        expect: (n) => n === 8,
      }],
      // The header, the legend and the first row of cards: enough to show a gallery, and large on a slide.
      shots: [{ name: 'gallery', clip: { rect: { x: 0, y: 50, width: 1280, height: 570 } } }],
    },
    {
      id: '02-plot-mode-menu',
      title: 'Plot mode lists the stacked modes under Lot aggregation',
      steps: [['click', btn('Plot mode')], ['wait', 300]],
      checks: [isVisible(menu('Plot mode'), 'the Plot mode menu is open')],
      shots: [menuShot('plot-mode-stacked', 'Plot mode', [
        [`${menu('Plot mode')} ${row('Stacked Test Values')}`, { pad: 2 }],
        [`${menu('Plot mode')} ${row('Stacked Hard Bins')}`, { pad: 2 }],
        [`${menu('Plot mode')} ${row('Stacked Soft Bins')}`, { pad: 2 }],
        [`${menu('Plot mode')} ${row('Stacked Fails')}`, { pad: 2 }],
      ])],
    },
    {
      id: '03-stack-hard',
      title: 'Stacked Hard Bins: one card per bin, coloured by how many wafers had it at each die position',
      steps: [['click', `${menu('Plot mode')} ${row('Stacked Hard Bins')}`], ['wait', 1000], PARK],
      checks: [hasText('[data-wmap-gallery-meta]', '8 wafers stacked')],
      shots: [{ name: 'stack-hard', clip: { rect: { x: 0, y: 0, width: 1280, height: 520 } }, callouts: [['[data-wmap-gallery-meta]', { pad: 2 }]] }],
    },
    {
      id: '04-stack-soft',
      title: 'Stacked Soft Bins: the same, for soft bins',
      steps: chooseMode('Stacked Soft Bins'),
      checks: [hasText('[data-wmap-gallery-meta]', '8 wafers stacked')],
      shots: [{ name: 'stack-soft', clip: { rect: { x: 0, y: 0, width: 1280, height: 520 } } }],
    },
    {
      id: '05-stack-values',
      title: 'Stacked Test Values: one card per test, with the values combined across wafers',
      steps: chooseMode('Stacked Test Values'),
      checks: [hasText('[data-wmap-gallery-meta]', '8 wafers stacked'), isVisible(btn('Aggregation method'), 'the Aggregation method button has appeared')],
      shots: [{ name: 'stack-values', clip: { rect: { x: 0, y: 50, width: 1280, height: 470 } }, callouts: [[btn('Aggregation method'), { pad: 2 }]] }],
    },
    {
      id: '06-aggregation',
      title: 'Aggregation method: how values from several wafers are combined at each die position',
      steps: [['click', btn('Aggregation method')], ['wait', 300]],
      checks: [isVisible(menu('Aggregation method'), 'the Aggregation method menu is open')],
      shots: [menuShot('aggregation-menu', 'Aggregation method')],
    },
    {
      id: '07-back-to-gallery',
      title: 'Back to Hard Bin: one card per wafer again',
      steps: [['press', 'Escape'], ['wait', 300], ...chooseMode('Hard Bin')],
      checks: [{
        name: 'eight-cards-again',
        describe: 'the gallery shows 8 wafer cards again',
        get: (page) => page.locator(CARD).count(),
        expect: (n) => n === 8,
      }],
    },
    {
      id: '07b-sample-lot',
      title: 'The sample lot for the rest of the session: its corners are already assigned as splits',
      steps: [['click', '#reset-btn'], ['wait', 800], ['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'], ['click', 'button[data-wmap-summary-toggle]:visible'], ['wait', 800], PARK],
      checks: [{
        name: 'full-lot-cards',
        describe: 'the gallery shows 25 wafer cards',
        get: (page) => page.locator(CARD).count(),
        expect: (n) => n === 25,
      }],
    },
    {
      id: '07c-open-full-view',
      title: "Each card's header carries the Open full view button",
      steps: [PARK],
      checks: [isVisible(`${CARD} >> nth=0 >> button[aria-label="Open full view"]`, 'the first card shows Open full view')],
      shots: [{
        name: 'open-full-view',
        clip: { target: `${CARD} >> nth=0 >> button[aria-label="Open full view"]`, closest: 'div:has(> button[aria-label="Open full view"])', pad: 8 },
        callouts: [[`${CARD} >> nth=0 >> button[aria-label="Open full view"]`, { pad: 2 }]],
      }],
    },
    {
      id: '07d-detached',
      title: 'Open full view detaches the wafer; its card becomes a placeholder with a Reattach button',
      steps: [['click', `${CARD} >> nth=0 >> button[aria-label="Open full view"]`], ['wait', 1500], PARK],
      checks: [isVisible('button[aria-label="Reattach to gallery"]', 'the placeholder shows Reattach to gallery')],
      shots: [{
        name: 'reattach',
        clip: { target: `${CARD} >> nth=0`, pad: 8, maxHeight: 200 },
        callouts: [['button[aria-label="Reattach to gallery"]', { pad: 2 }]],
      }],
    },
    {
      id: '07e-reattached',
      title: 'Reattach to gallery puts the wafer back',
      steps: [['click', 'button[aria-label="Reattach to gallery"]'], ['wait', 1000], PARK],
      checks: [{
        name: 'no-placeholder',
        describe: 'no Reattach button is left: the wafer is back in the gallery',
        get: (page) => page.locator('button[aria-label="Reattach to gallery"]').count(),
        expect: (n) => n === 0,
      }],
    },
    {
      id: '07f-select-one',
      title: 'Drag a box on one wafer: its dies are selected there, and only there',
      steps: [
        ['drag', `${CARD} canvas`, [0.5, 0.4], [0.7, 0.6]], PARK,
      ],
      shots: [{ name: 'select-one', clip: { rect: { x: 0, y: 50, width: 1280, height: 420 } } }],
    },
    {
      id: '07g-clear-one',
      title: 'A click in an empty corner of the map clears the selection',
      steps: [['click', `${CARD} canvas`, [0.03, 0.03]], ['wait', 400], PARK],
    },
    {
      id: '07h-pick-wafers',
      title: 'Ctrl + click a card header to pick that wafer: the toolbar counts the picked wafers',
      steps: [['ctrlClick', `${CARD} >> nth=0 >> text=/^W01/`], ['wait', 300], ['ctrlClick', `${CARD} >> nth=2 >> text=/^W03/`], ['wait', 500], PARK],
      shots: [{ name: 'pick-wafers', clip: { rect: { x: 0, y: 50, width: 1280, height: 420 } } }],
    },
    {
      id: '07i-unpick-wafers',
      title: 'Ctrl + click again to put them back',
      steps: [['ctrlClick', `${CARD} >> nth=0 >> text=/^W01/`], ['wait', 300], ['ctrlClick', `${CARD} >> nth=2 >> text=/^W03/`], ['wait', 400], PARK],
    },
    {
      id: '08-same-dies-off',
      title: 'View → Selection → Select the same dies on every wafer, off',
      steps: [['click', btn('View')], ['wait', 300], PARK, ['wait', 300]],
      checks: [{
        name: 'same-dies-off',
        describe: 'the Selection row is not ticked',
        get: (page) => page.locator(SAME_ROW).getAttribute('aria-checked'),
        expect: (v) => v === 'false',
      }],
      shots: [{ name: 'same-dies-toggle', clip: { target: menu('View'), pad: 70 }, callouts: [[SAME_ROW, { pad: 2 }], [btn('View'), { pad: 2 }]] }],
    },
    {
      id: '09-same-dies-on',
      title: 'On, a box dragged on one wafer selects the same die positions on all of them',
      steps: [['click', SAME_ROW], ['wait', 400], ['press', 'Escape'], ['wait', 300], ['drag', `${CARD} canvas`, [0.5, 0.4], [0.7, 0.6]], PARK],
      checks: [{
        name: 'positions-selected',
        describe: 'the pill in the top row counts the selected die positions',
        get: (page) => page.locator(SAME).getAttribute('aria-label'),
        expect: (v) => v.includes('die positions selected'),
      }],
      shots: [{ name: 'same-dies-selected', clip: { rect: { x: 0, y: 50, width: 1280, height: 420 } }, callouts: [[SAME, { pad: 2 }]] }],
    },
    {
      id: '10-same-dies-clear',
      title: 'Clicking the pill clears the selection; once more turns the mode off',
      steps: [['click', SAME], ['wait', 400], ['click', SAME], ['wait', 400], PARK],
      checks: [{
        name: 'same-dies-off-again',
        describe: 'the pill has gone: the mode is off again',
        get: (page) => page.locator(SAME).isVisible(),
        expect: (v) => v === false,
      }],
    },
    {
      id: '11-setup-menu',
      title: 'Setup ▾ → Splits… opens the wafer splits dialog',
      steps: [['click', '#lot-btn'], ['wait', 300]],
      checks: [isVisible('button:has-text("Splits…")', 'the Splits… item is showing')],
      shots: [{
        name: 'setup-menu',
        clip: { rect: { x: 280, y: 10, width: 300, height: 290 } },
        callouts: [['button:has-text("Splits…")', { pad: 2 }]],
      }],
    },
    {
      id: '12-splits-dialog',
      title: 'The dialog, with the sample lot\'s corners already assigned',
      steps: [['press', 'Escape'], ['wait', 300], ['openSplitsDialog']],
      checks: [hasText(DIALOG, '5 splits assigned to 25 of 25 wafers')],
      shots: [{ name: 'splits-dialog', clip: { target: DIALOG, pad: 12 } }],
    },
    {
      id: '13-labels-on',
      title: 'With the box ticked, the split follows the wafer ID on every card',
      steps: [['closeSplitsDialog'], PARK],
      checks: [firstHeader('the first card reads W01 · TT', (t) => t.includes('W01 · TT'))],
      shots: [{ name: 'labels-on', clip: HEADERS }],
    },
    {
      id: '14-labels-off',
      title: 'Untick Show split in wafer map labels and the cards show the plain wafer ID',
      steps: [['openSplitsDialog'], ['click', dlg('label:has-text("Show split in wafer map labels")')], ['closeSplitsDialog'], PARK],
      checks: [firstHeader('the first card reads W01 with no split', (t) => t.includes('W01') && !t.includes('· TT'))],
      shots: [{ name: 'labels-off', clip: HEADERS }],
    },
    {
      id: '15-assign-ready',
      title: 'Clear all, tick the TT wafers and type the split name',
      steps: [
        ['openSplitsDialog'],
        ['click', dlg('label:has-text("Show split in wafer map labels")')],
        ['click', dlg('button:has-text("Clear all")')], ['wait', 500],
        ...['W01', 'W03', 'W05', 'W07', 'W09', 'W12', 'W14', 'W17', 'W19', 'W23'].map((w) => ['click', rowBox(w)]),
        ['fillInput', dlg('input[placeholder^="Split name"]'), 'TT'],
        ['wait', 300],
      ],
      checks: [{
        name: 'assign-enabled',
        describe: 'Assign to selected is enabled',
        get: (page) => page.locator(dlg('button:has-text("Assign to")')).isEnabled(),
        expect: (v) => v === true,
      }],
      shots: [{
        name: 'splits-assign-ready',
        clip: { target: DIALOG, pad: 12 },
        callouts: [
          [dlg('input[placeholder^="Split name"]'), { badge: 1, pad: 2 }],
          [dlg('button:has-text("Assign to")'), { badge: 2, pad: 2 }],
          [dlg('button:has-text("Clear split")'), { badge: 3, pad: 2 }],
        ],
      }],
    },
    {
      id: '16-assigned',
      title: 'Assign to selected applies at once; the name now shows under In use',
      steps: [['click', dlg('button:has-text("Assign to")')], ['wait', 500]],
      checks: [hasText(DIALOG, '1 split assigned to 10 of 25 wafers')],
      shots: [
        { name: 'splits-assigned', clip: { target: DIALOG, pad: 12 } },
        {
          name: 'splits-save-load',
          clip: { target: DIALOG, pad: 12 },
          callouts: [
            [dlg('button:has-text("Save splits…")'), { badge: 1, pad: 2 }],
            [dlg('button:has-text("Load splits…")'), { badge: 2, pad: 2, nth: 1 }],
            [dlg('button:has-text("Apply")'), { badge: 3, pad: 2 }],
          ],
        },
      ],
    },
    {
      id: '17-bin-definitions',
      title: 'Setup ▾ → Bin definitions…: every hard and soft bin with its die count, name, pass flag and colour',
      steps: [['click', `${DIALOG} button:has-text("Apply")`], ['wait', 500], ['click', '#lot-btn'], ['wait', 300], ['click', 'button:has-text("Bin definitions")'], ['wait', 800]],
      checks: [isVisible(BIN, 'the Bin definitions window is open')],
      shots: [{ name: 'bin-editor', clip: { target: BIN, pad: 12 } }],
    },
    {
      id: '18-bin-rename-and-pass',
      title: 'Tick hard bin 2 and Mark pass: the lot yield is shown now and with the new pass bins',
      steps: [
        ['click', `${BIN} input[data-select="1"] >> nth=1`], ['click', `${BIN} button:has-text("Mark pass")`], ['wait', 500],
      ],
      checks: [hasText(BIN, 'with these pass bins')],
      shots: [{ name: 'bin-editor-pass', clip: { target: BIN, pad: 12 }, callouts: [[`${BIN} input[data-select="1"] >> nth=1`, { badge: 1, pad: 2 }], [`${BIN} button:has-text("Mark pass")`, { badge: 2, pad: 2 }], [`${BIN} [role="status"] >> nth=1`, { badge: 3, pad: 2, badgeAt: 'tr' }]] }],
    },
    {
      id: '19-bin-apply-confirm',
      title: 'Apply asks you to confirm a changed pass flag before the lot is re-judged',
      steps: [['click', `${BIN} button:has-text("Apply")`], ['wait', 500]],
      checks: [isVisible(`${BIN} button:text-is("Change pass bins")`, 'the confirmation is showing')],
      shots: [{ name: 'bin-editor-confirm', clip: { target: BIN, pad: 12 } }],
    },
    {
      id: '20-bin-close',
      title: 'Back, then Cancel: the lot is left as it was',
      steps: [['click', `${BIN} button:text-is("Back")`], ['wait', 300], ['click', `${BIN} button:text-is("Cancel")`], ['wait', 500], PARK],
      shots: [],
    },
    ],
};
