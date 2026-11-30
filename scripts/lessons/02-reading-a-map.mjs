/**
 * Lesson 02 — Reading a map and the toolbar. Screenshots for
 * docs/learn/02-reading-a-map.md.
 *
 * First a file holding one wafer (EDGE-LOT-01_W01): the map with its Summary
 * panel, its one top row and its Insights. Then the sample lot: the top row's menus one at a time (plot
 * mode, colour scheme, the View menu: overlays, orientation, legend, columns), a test
 * value map, a highlighted bin, then one wafer close up — its toolbar, zoom,
 * the die tooltip and the wafer's details. Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';
import { SAMPLEDATA } from '../lib/paths.mjs';

const GT = '[data-wmap-chrome-row]:has([data-wmap-view-switch])';
const CARD = '.wmap-gallery-card';
const btn = (label) => `${GT} button:is([aria-label="${label}"], [aria-label^="${label}:"])`;
// Colours ▾ sits in the chrome row beside Maps | Insights, outside the gallery toolbar.
const colours = 'button[aria-label="Data colours"] >> nth=0';
const menu = (label) => `[role="menu"][aria-label="${label}"]`;
const row = (text) => `[role^="menuitem"]:has-text("${text}")`;
// A View-menu icon button or a one-line choice has no text, only a name.
const item = (name) => `[role^="menuitem"][aria-label="${name}"]`;
const cardBtn = (label) => `${CARD} >> nth=0 >> button:is([aria-label="${label}"], [aria-label^="${label}:"])`;
const PARK = ['hover', '#toolbar-title'];
const SELECTOR = '#tsmap-test-selector-overlay [role="dialog"]';
const LIMITS = '[role="dialog"]:has(p:has-text("Rename tests and set the limits"))';
const SINGLE = '[data-wmap-chrome-row]:has([data-wmap-view-switch])';
const one = (label) => `${SINGLE} button:is([aria-label="${label}"], [aria-label^="${label}:"])`;
const SWITCH = '[data-wmap-view-switch]';
// Expand and Help are a group of their own at the right edge of the row, after Map | Insights.
const WINDOW = '[data-wmap-toolbar="window"]';
const win = (label) => `${WINDOW} button:is([aria-label="${label}"], [aria-label^="${label}:"])`;

/** A shot of an open toolbar menu: the menu and its button, with room round them. */
const menuShot = (name, label) => ({
  name,
  clip: { target: menu(label), pad: 70 },
  callouts: [[btn(label), { pad: 2 }]],
});

/** A check that an Overlays row is ticked: opens the menu, reads aria-checked, closes it. */
const overlayOn = (label) => ({
  name: `overlay-${label}`,
  describe: `View → ${label} is ticked`,
  get: async (page) => {
    await page.click(btn('View'));
    await page.waitForTimeout(300);
    const v = await page.locator(`${menu('View')} ${row(label)}`).getAttribute('aria-checked');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    return v;
  },
  expect: (v) => v === 'true',
});

export const scenario = {
  session: '02',
  title: 'Reading a map and the toolbar',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '00a-one-wafer',
      title: 'A file holding one wafer opens as one map, with the Summary panel open',
      steps: [['loadFile', `${SAMPLEDATA}/EDGE-LOT-01_W01.stdf`], ['wait', 3000], PARK],
      checks: [isVisible(win('Expand (E)'), 'the one-wafer toolbar is showing'), hasText(SWITCH, 'Map')],
      shots: [
        { name: 'one-wafer' },
        {
          name: 'one-wafer-toolbar',
          clip: { target: GT, pad: 14 },
          callouts: [
            [one('Download PNG'), { badge: 1, pad: 2, through: one('Charts and tables for this wafer (or right-click)') }],
            [one('Plot mode'), { badge: 2, pad: 2, through: one('View') }],
            [one('Summary'), { badge: 3, pad: 2, through: one('Filter…') }],
            [one('Reports'), { badge: 4, pad: 2, through: win('Expand (E)') }],
          ],
        },
      ],
    },
    {
      id: '00b-one-wafer-insights',
      title: 'Insights on one wafer: no Group by, since there is nothing to group',
      steps: [['click', '[data-wmap-view="insights"]'], ['wait', 1500], PARK],
      checks: [isVisible('[role="tab"]:has-text("Overview")', 'Insights is showing')],
      shots: [{ name: 'one-wafer-insights', clip: { rect: { x: 0, y: 30, width: 1280, height: 560 } } }],
    },
    {
      id: '01-sample-lot',
      title: 'The sample lot in Hard Bin mode, and the top row',
      steps: [['click', '#reset-btn'], ['wait', 800], ['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'], PARK],
      checks: [hasText('[data-wmap-gallery-meta]', 'PVT-LOT-05'), hasText('[data-wmap-gallery-legend]', 'HARD BIN')],
      shots: [{ name: 'gallery-toolbar', clip: { target: GT, pad: 14 } }],
    },
    {
      id: '02-plot-mode-menu',
      title: 'Plot mode lists what a die can be coloured by',
      steps: [['click', btn('Plot mode')], ['wait', 300]],
      checks: [isVisible(menu('Plot mode'), 'the Plot mode menu is open')],
      shots: [menuShot('plot-mode-menu', 'Plot mode')],
    },
    {
      id: '03-soft-bin',
      title: 'Soft Bin colours each die by its failure category',
      steps: [['click', `${menu('Plot mode')} ${row('Soft Bin')}`], ['wait', 800], PARK],
      checks: [hasText('[data-wmap-gallery-legend]', 'SOFT BIN')],
      shots: [{ name: 'soft-bin', callouts: [['[data-wmap-gallery-legend]', {}]] }],
    },
    {
      id: '04-data-colours',
      title: 'Data colours: five sets, one of them colour-blind safe',
      steps: [
        ['click', btn('Plot mode')], ['wait', 300], ['click', `${menu('Plot mode')} ${row('Hard Bin')}`], ['wait', 600],
        ['click', colours], ['wait', 300],
      ],
      checks: [isVisible(menu('Data colours'), 'the Data colours menu is open')],
      shots: [{ name: 'data-colours-menu', clip: { target: menu('Data colours'), pad: 70 }, callouts: [[colours, { pad: 2 }]] }],
    },
    {
      id: '05-test-value',
      title: 'Test Value ▶ fmax_MHz colours each die by its reading',
      steps: [
        ['press', 'Escape'],
        ['click', btn('Plot mode')], ['wait', 300],
        ['hover', `${menu('Plot mode')} ${row('Test Value')}`], ['wait', 400],
        ['click', '[role="menu"] >> nth=1 >> [role^="menuitem"]:has-text("fmax_MHz")'],
        ['wait', 1000], PARK,
      ],
      checks: [
        isVisible(`${GT} button[aria-label^="Colour bar range"]`, 'the Colour bar range button has appeared'),
        isVisible(`${GT} button[aria-label="Toggle log scale"]`, 'the Log scale button has appeared'),
      ],
      shots: [
        {
          name: 'test-value',
          clip: { rect: { x: 0, y: 40, width: 1280, height: 520 } },
          callouts: [
            [`${GT} button[aria-label="Toggle log scale"]`, { badge: 1, pad: 2 }],
            [`${GT} button[aria-label^="Colour bar range"]`, { badge: 2, pad: 2 }],
          ],
        },
        { name: 'test-value-card', clip: { target: CARD, nth: 3, pad: 8 } },
      ],
    },
    {
      id: '05a-passfail-menu',
      title: 'In Test Value mode, View adds Limit pass/fail and Test pass/fail',
      // The pointer is parked off the menu: a disabled row under it opens a tooltip that the crop would cut off.
      steps: [['click', btn('View')], ['wait', 300], PARK, ['wait', 300]],
      checks: [
        isVisible(`${menu('View')} ${row('Limit pass/fail')}`, 'Limit pass/fail is offered'),
        isVisible(`${menu('View')} ${row('Test pass/fail')}`, 'Test pass/fail is offered'),
      ],
      shots: [{
        name: 'passfail-menu',
        clip: { target: menu('View'), pad: 70 },
        callouts: [
          [`${menu('View')} ${row('Limit pass/fail')}`, { badge: 1, pad: 2 }],
          [`${menu('View')} ${row('Test pass/fail')}`, { badge: 2, pad: 2 }],
        ],
      }],
    },
    {
      id: '05b-limit-passfail',
      title: 'Limit pass/fail: each die judged against the test limits, below and above apart',
      steps: [['click', `${menu('View')} ${row('Limit pass/fail')}`], ['wait', 300], ['press', 'Escape'], ['wait', 600], PARK],
      checks: [overlayOn('Limit pass/fail')],
      shots: [{ name: 'limit-passfail', clip: { target: CARD, nth: 3, pad: 8 } }],
    },
    {
      id: '05c-test-passfail',
      title: "Test pass/fail: each die coloured by the tester's own recorded verdict",
      steps: [
        ['click', btn('View')], ['wait', 300],
        ['click', `${menu('View')} ${row('Test pass/fail')}`], ['wait', 300], ['press', 'Escape'], ['wait', 600], PARK,
      ],
      checks: [overlayOn('Test pass/fail')],
      shots: [{ name: 'test-passfail', clip: { target: CARD, nth: 3, pad: 8 } }],
    },
    {
      id: '05d-passfail-off',
      title: 'Clear overlays returns to the value gradient',
      steps: [
        ['click', btn('View')], ['wait', 300],
        ['click', `${menu('View')} ${row('Clear overlays')}`], ['wait', 300], ['press', 'Escape'], ['wait', 400],
      ],
      checks: [isVisible(`${GT} button[aria-label^="Colour bar range"]`, 'the value gradient is back')],
      shots: [],
    },
    {
      id: '06-highlight-bin',
      title: 'Back to Hard Bin; click a bin in the legend to highlight it',
      steps: [
        ['click', btn('Plot mode')], ['wait', 300], ['click', `${menu('Plot mode')} ${row('Hard Bin')}`], ['wait', 800],
        ['click', '[data-wmap-gallery-legend] [role="button"] >> nth=1'], ['wait', 600], PARK,
      ],
      checks: [{
        name: 'bin-2-pressed',
        describe: 'the bin 2 legend entry is pressed',
        get: (page) => page.locator('[data-wmap-gallery-legend] [role="button"]').nth(1).getAttribute('aria-pressed'),
        expect: (v) => v === 'true',
      }],
      shots: [{ name: 'highlight-bin', clip: { rect: { x: 0, y: 40, width: 1280, height: 520 } }, callouts: [['[data-wmap-gallery-legend] [role="button"] >> nth=1', { pad: 3 }]] }],
    },
    {
      id: '07-overlays-menu',
      title: 'View: how the maps are drawn, in sections: overlays, legend, orientation, columns, selection',
      steps: [
        ['click', '[data-wmap-gallery-legend] [role="button"] >> nth=1'], ['wait', 400],
        ['click', btn('View')], ['wait', 300], PARK, ['wait', 300],
      ],
      checks: [isVisible(menu('View'), 'the View menu is open')],
      shots: [menuShot('view-menu', 'View')],
    },
    {
      id: '08-overlays-on',
      title: 'Ring boundaries and quadrant lines on',
      steps: [
        ['click', `${menu('View')} ${row('Ring boundaries')}`], ['wait', 300],
        ['click', `${menu('View')} ${row('Quadrant lines')}`], ['wait', 300],
        ['press', 'Escape'], ['wait', 400], PARK,
      ],
      checks: [{
        name: 'clear-overlays-enabled',
        describe: 'Clear overlays is enabled: something is on',
        get: async (page) => {
          await page.click(btn('View'));
          await page.waitForTimeout(300);
          const disabled = await page.locator(`${menu('View')} ${row('Clear overlays')}`).getAttribute('aria-disabled');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
          return disabled;
        },
        expect: (v) => v !== 'true',
      }],
      shots: [{ name: 'overlays-on', clip: { target: CARD, nth: 0, pad: 8 } }],
    },
    {
      id: '09-orientation',
      title: 'Orientation: four buttons to rotate and flip how the wafer is drawn',
      steps: [
        ['click', btn('View')], ['wait', 300], ['click', `${menu('View')} ${row('Clear overlays')}`], ['wait', 300], PARK, ['wait', 300],
      ],
      checks: [isVisible(item('Rotate 90° clockwise'), 'the orientation buttons are in the View menu')],
      shots: [{
        name: 'orientation-menu',
        clip: { target: menu('View'), pad: 70 },
        callouts: [
          [item('Rotate 90° clockwise'), { badge: 1, pad: 2 }],
          [item('Flip horizontal'), { badge: 2, pad: 2, through: item('Flip vertical') }],
          [item('Reset orientation'), { badge: 3, pad: 2 }],
          [btn('View'), { pad: 2 }],
        ],
      }],
    },
    {
      id: '10-rotated',
      title: 'Rotated 90°: the notch moves and the XY indicator comes on',
      steps: [['click', item('Rotate 90° clockwise')], ['wait', 600], ['press', 'Escape'], ['wait', 300], PARK],
      shots: [{ name: 'rotated-card', clip: { target: CARD, nth: 0, pad: 8 } }],
    },
    {
      id: '11-legend-style',
      title: 'Legend: a legend on each map, and where it sits',
      steps: [
        ['click', btn('View')], ['wait', 300], ['click', item('Reset orientation')], ['wait', 400],
        // Reset orientation leaves the XY indicator on, by design; clear it for the shots that follow.
        ['click', `${menu('View')} ${row('Clear overlays')}`], ['wait', 300],
        ['click', `${menu('View')} ${row('Legend on each map')}`], ['wait', 400], PARK, ['wait', 300],
      ],
      checks: [isVisible(item('Legend position: Floating'), 'the legend positions are in the View menu')],
      shots: [{
        name: 'legend-style-menu',
        clip: { target: menu('View'), pad: 70 },
        callouts: [
          [`${menu('View')} ${row('Legend on each map')}`, { badge: 1, pad: 2 }],
          [item('Legend position: Default (right)'), { badge: 2, pad: 2, through: item('Legend position: Floating') }],
        ],
      }],
    },
    {
      id: '12-columns',
      title: 'Columns: how many cards share the width',
      steps: [['click', `${menu('View')} ${row('Legend on each map')}`], ['wait', 300]],
      checks: [isVisible(item('Columns: Auto'), 'the columns are in the View menu')],
      shots: [{
        name: 'columns-menu',
        clip: { target: menu('View'), pad: 70 },
        callouts: [[item('Columns: Auto'), { badge: 1, pad: 2, through: item('5 columns') }]],
      }],
    },
    {
      id: '13-card-toolbar',
      title: "Each card's own toolbar",
      steps: [['press', 'Escape'], ['wait', 300], PARK],
      shots: [{
        name: 'card-toolbar',
        clip: { target: `${CARD} >> nth=0 >> [data-wmap-toolbar="single"]`, pad: 36 },
        callouts: [
          [cardBtn('Download PNG'), { badge: 1, pad: 2 }],
          [cardBtn('Zoom (drag to zoom region)'), { badge: 2, pad: 2, through: cardBtn('Reset zoom (double-click)') }],
          [cardBtn('Pan (drag to move)'), { badge: 3, pad: 2 }],
          [cardBtn('Select (drag to select dies)'), { badge: 4, pad: 2 }],
        ],
      }],
    },
    {
      id: '14-zoomed',
      title: 'Zoom in twice on the first wafer',
      steps: [['click', cardBtn('Zoom in')], ['wait', 300], ['click', cardBtn('Zoom in')], ['wait', 500], PARK],
      shots: [{ name: 'zoomed-card', clip: { target: CARD, nth: 0, pad: 8 } }],
    },
    {
      id: '15-die-tooltip',
      title: 'Hover a die for its position, bins and readings',
      steps: [['click', cardBtn('Reset zoom (double-click)')], ['wait', 400], ['hover', `${CARD} >> nth=0 >> canvas`], ['wait', 600]],
      shots: [{ name: 'die-tooltip', clip: { rect: { x: 0, y: 150, width: 640, height: 330 } } }],
    },
    {
      id: '16-wafer-info',
      title: "The ▾ beside a wafer's name shows its details",
      steps: [PARK, ['click', '[aria-label^="Wafer info for W01"]'], ['wait', 500], PARK],
      checks: [{
        name: 'wafer-info-expanded',
        describe: 'the W01 wafer info is expanded',
        get: (page) => page.getAttribute('[aria-label^="Wafer info for W01"]', 'aria-expanded'),
        expect: (v) => v === 'true',
      }],
      shots: [{ name: 'wafer-info', clip: { target: CARD, nth: 0, pad: 8 }, callouts: [['[aria-label^="Wafer info for W01"]', { pad: 3 }]] }],
    },
    {
      id: '17-edit-limits',
      title: 'Setup ▾ → Tests… → Edit limits…: every test with its test, spec and validity limits, units and type',
      steps: [['openTestsDialog'], ['click', `${SELECTOR} button:has-text("Edit limits")`], ['wait', 800]],
      checks: [isVisible(LIMITS, 'the Edit limits table is open')],
      shots: [{ name: 'limits-editor', clip: { target: LIMITS, pad: 12 } }],
    },
    {
      id: '18-edit-limits-change',
      title: 'Typing a new high limit marks the row changed; the table counts the edited rows on Apply',
      steps: [
        ['fillInput', `${LIMITS} input[aria-label^="High limit of"] >> nth=0`, '1000'], ['press', 'Tab'], ['wait', 500],
      ],
      checks: [hasText(LIMITS, 'changed'), hasText(LIMITS, '1 edited')],
      shots: [{ name: 'limits-changed', clip: { target: LIMITS, pad: 12 }, callouts: [[`${LIMITS} input[aria-label^="High limit of"] >> nth=0`, { badge: 1, pad: 2 }], [`${LIMITS} button:has-text("Apply")`, { badge: 2, pad: 2 }]] }],
    },
    {
      id: '19-edit-limits-refused',
      title: 'A low limit above its high limit is refused',
      steps: [['fillInput', `${LIMITS} input[aria-label^="Low limit of"] >> nth=0`, '2000'], ['press', 'Tab'], ['wait', 300], ['click', `${LIMITS} button:has-text("Apply")`], ['wait', 500]],
      checks: [isVisible(LIMITS, 'the table is still open')],
      shots: [{ name: 'limits-refused', clip: { target: LIMITS, pad: 12 } }],
    },
    {
      id: '20-edit-limits-close',
      title: 'Cancel and close the selector: nothing was changed',
      steps: [['click', `${LIMITS} button:text-is("Cancel")`], ['wait', 500], ['click', `${SELECTOR} button[aria-label="Close"]`], ['wait', 800], PARK],
      shots: [],
    },
  ],
};
