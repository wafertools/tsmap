/**
 * Lesson 00 — Welcome. Screenshots for docs/learn/00-welcome.md.
 *
 * Starts on the empty start screen, loads the bundled sample lot (the one every
 * lab uses), and photographs the screen layout: once with every area numbered,
 * then once per area with only that area outlined, so the deck can walk the
 * tour one area per slide. Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';

// The numbered areas of the loaded screen, in tour order. Each entry is a
// callout: [selector, options]. The deck's tour slides follow this order.
const AREAS = [
  ['#drop-zone', { through: '#reset-btn' }],
  ['[data-wmap-gallery-meta]', {}],
  // Plot mode to Summary: the controls that decide how the maps look, not the whole row, which would cover the lot header's number.
  ['[data-wmap-chrome-row]:has([data-wmap-view-switch]) button[data-wmap-mode-button]', { through: '[data-wmap-chrome-row]:has([data-wmap-view-switch]) button[data-wmap-summary-toggle]' }],
  ['[data-wmap-view-switch]', {}],
  ['[data-wmap-gallery-legend]', {}],
  ['.wmap-gallery-card', { nth: 0 }],
  ['[data-wmap-placement]:visible:has([data-wmap-results])', {}],
  ['#log-toggle', {}],
];
const numbered = AREAS.map(([target, opts], i) => [target, { ...opts, badge: i + 1 }]);
const AREA_NAMES = ['toolbar', 'lot', 'controls', 'views', 'legend', 'wafer', 'summary', 'log'];

export const scenario = {
  session: '00',
  title: 'Welcome',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-start-screen',
      title: 'The start screen, before anything is loaded',
      // The sample menu open, so the slide shows the two lots and what each is for.
      steps: [['click', 'button:has-text("Load sample data")'], ['wait', 400]],
      checks: [
        hasText('#map-container', 'Open wafer test data'),
        isVisible('[role="menu"][aria-label="Load sample data"] [role="menuitem"]:has-text("Process corner lot")'),
        isVisible('[role="menuitem"]:has-text("Production lot")'),
      ],
      shots: [
        { name: 'start-screen', clip: { target: '.welcome', through: '[role="menu"]', pad: 14 }, callouts: [['[role="menu"]', {}]] },
      ],
    },
    {
      id: '02-sample-lot',
      title: 'Load sample data: 25 wafers from five process corners',
      steps: [
        // The sample menu is still open from the beat before.
        ['click', '[role="menu"][aria-label="Load sample data"] [role="menuitem"]:has-text("Process corner lot")'],
        ['waitForWafers'],
        // Park the pointer where it opens no tooltip.
        ['hover', '#toolbar-title'],
      ],
      checks: [
        hasText('[data-wmap-gallery-meta]', 'PVT-LOT-05'),
        hasText('[data-wmap-gallery-legend]', 'Yield 66.2%'),
        {
          name: 'full-lot-of-wafers',
          describe: 'the gallery shows 25 wafer cards',
          get: (page) => page.locator('.wmap-gallery-card').count(),
          expect: (n) => n === 25,
        },
      ],
      shots: [
        { name: 'layout' },
        { name: 'layout-numbered', callouts: numbered },
        // One crop per area, with some of the screen round it for context.
        ...AREAS.map(([target, opts], i) => ({
          name: `area-${i + 1}-${AREA_NAMES[i]}`,
          callouts: [[target, { ...opts, badge: i + 1 }]],
          clip: { target, nth: opts.nth, closest: opts.closest, through: opts.through, pad: 60 },
        })),
        // The legend strip and the first wafer under it, for the recap slide: the legend says what each colour is.
        { name: 'wafer-legend', clip: { target: '[data-wmap-gallery-legend]', through: '.wmap-gallery-card >> nth=0', maxWidth: 800, pad: 8 } },
      ],
    },
    {
      id: '03-help-menu',
      title: 'The ? button opens the Help menu',
      steps: [
        ['click', '#help-btn'],
        ['wait', 300],
      ],
      checks: [
        isVisible('text="User guide"', 'the Help menu lists User guide'),
      ],
      shots: [
        { name: 'help-menu', clip: { target: '#help-btn', through: 'text="User guide"', pad: 90 }, callouts: [['#help-btn', { pad: 3 }], ['text="User guide"', { pad: 3 }]] },
      ],
    },
    {
      id: '04-desktop-start',
      title: 'The desktop app: the start screen also takes a folder and lists recently opened files',
      steps: [['press', 'Escape'], ['desktopMode', true]],
      checks: [isVisible('text="Recent"', 'the start screen lists recent files')],
      shots: [
        { name: 'desktop-start', clip: { target: 'text=Open wafer test data', through: 'text=SWEEP-LOT-06.zip', pad: 30 }, callouts: [['.welcome-sub', { badge: 1, pad: 3 }], ['text="Recent" >> nth=0', { badge: 2, pad: 3 }]] },
      ],
    },
  ],
};
