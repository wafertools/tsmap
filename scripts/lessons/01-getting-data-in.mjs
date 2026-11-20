/**
 * Lesson 01 — Getting data in. Screenshots for docs/learn/01-getting-data-in.md.
 *
 * One continuous run through the ways data reaches tsmap: the start screen and
 * the Open files menu, a folder scan narrowed in the file filter, a lot built
 * from one file per wafer and then extended with Add files, the test selector
 * (with a rename) on the sample lot, column mapping for a wide and a long CSV
 * (with a saved mapping in between), the colour theme and the log panel.
 * Uses only committed synthetic samples: sample_data/ and docs/samples/.
 * Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';
import { SAMPLEDATA, DOCSAMPLES } from '../lib/paths.mjs';

const S = (f) => `${SAMPLEDATA}/${f}`;
const SCAN = [
  'EDGE-LOT-01_W01.stdf', 'EDGE-LOT-01_W02.stdf',
  'HY-LOT-04_W01.stdf', 'HY-LOT-04_W02.stdf', 'PARAM-LOT-02_W01.stdf', 'CLUST-LOT-03_W01.stdf',
].map(S);
// Four tests, not twenty, so the whole column mapping fits one screenshot at a size that can be read.
const WIDE_CSV = `${DOCSAMPLES}/tsmap-few-tests.csv`;
const LONG_CSV = S('TESTNUM-LONG-01.csv');

const MODAL = '.tsmap-modal-box';
const SELECTOR = '#tsmap-test-selector-overlay [role="dialog"]';
const cardCount = (n) => ({
  name: `cards-${n}`,
  describe: `the gallery shows ${n} wafer cards`,
  get: (page) => page.locator('.wmap-gallery-card').count(),
  expect: (c) => c === n,
});

export const scenario = {
  session: '01',
  title: 'Getting data in',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-start-screen',
      title: 'The start screen offers sample data, the Open files menu and drag and drop',
      checks: [hasText('#map-container', 'STDF, ATDF, CSV, JSON and Parquet')],
      shots: [
        { name: 'drop-anywhere', clip: { target: '.welcome', pad: 14 }, callouts: [['.welcome-sub', { pad: 3 }]] },
      ],
    },
    {
      id: '01b-sample-menu',
      title: 'Load sample data ▾ offers two lots, each with what it is for',
      steps: [['click', 'button:has-text("Load sample data")'], ['wait', 400]],
      checks: [isVisible('[role="menuitem"]:has-text("Production lot")', 'the sample menu is open')],
      shots: [
        { name: 'load-sample', clip: { target: '.welcome', through: '[role="menu"]', pad: 14 }, callouts: [['[role="menu"]', {}]] },
      ],
    },
    {
      id: '02-open-menu',
      title: 'The Open files menu: Choose files… or Scan a folder…',
      steps: [['press', 'Escape'], ['wait', 200], ['click', '#open-btn'], ['wait', 300]],
      checks: [isVisible('text="Choose files…"', 'the menu offers Choose files…')],
      shots: [
        {
          name: 'open-menu',
          clip: { rect: { x: 0, y: 0, width: 560, height: 200 } },
          callouts: [['#open-btn', { pad: 3 }]],
        },
      ],
    },
    {
      id: '03-scan-folder',
      title: 'Scan a folder of six files: one row per file, a column per field',
      steps: [['press', 'Escape'], ['filterFiles', SCAN], ['waitForFilterScan']],
      checks: [hasText(MODAL, '0 selected / 6 shown / 6 total')],
      shots: [
        {
          name: 'file-filter',
          clip: { target: MODAL, pad: 8 },
          callouts: [
            [`${MODAL} input[placeholder="Search…"]`, { badge: 1 }],
            ['[aria-label="Filter by Lot"]', { badge: 2, pad: 3 }],
            [`${MODAL} button:has-text("Load selected…")`, { badge: 3, badgeAt: 'tr' }],
          ],
        },
      ],
    },
    {
      id: '04-filter-and-select',
      title: 'Search narrows the table; Select all ticks what is shown',
      steps: [
        ['fillInput', `${MODAL} input[placeholder="Search…"]`, 'EDGE'],
        ['wait', 400],
        ['clickButtonByText', MODAL, 'Select all'],
        ['wait', 300],
      ],
      checks: [hasText(MODAL, '2 selected / 2 shown / 6 total')],
      shots: [
        {
          name: 'file-filter-selected',
          clip: { target: MODAL, pad: 8 },
          callouts: [[`${MODAL} button:has-text("Load selected…")`, { pad: 3 }]],
        },
      ],
    },
    {
      id: '05-load-selected',
      title: 'Load selected… loads the two files as one lot, with no labels to set: they share a lot ID and no wafer',
      steps: [
        ['clickButtonByText', MODAL, 'Load selected…'],
        ['waitForWafers'],
        ['hover', '#toolbar-title'],
      ],
      checks: [cardCount(2), hasText('[data-wmap-gallery-meta]', 'EDGE-LOT-01')],
      shots: [{ name: 'scanned-lot' }],
    },
    {
      id: '06-add-files',
      title: 'Add files appends another wafer, after a confirmation',
      steps: [['addFiles', S('EDGE-LOT-01_W03.stdf')], ['waitForOverlay', MODAL]],
      // Only that the confirmation is up: which warnings it carries (or none) depends on the rare bins the two wafers happen to have.
      checks: [hasText(MODAL, 'Add 1 wafer to gallery')],
      shots: [
        {
          name: 'add-confirm',
          clip: { target: MODAL, pad: 8 },
          callouts: [[`${MODAL} button:has-text("Add to gallery")`, { pad: 3 }]],
        },
      ],
    },
    {
      id: '07-merged-lot',
      title: 'The wafer from the third file joins the same lot',
      steps: [
        ['clickButtonByText', MODAL, 'Add to gallery'],
        ['wait', 1500],
        ['waitForWafers'],
        // Three columns, so the whole lot is in the picture (Auto picks two at this size).
        ['selectWmapMenuItem', 'Columns', '3 columns'],
        ['wait', 600],
        ['hover', '#toolbar-title'],
      ],
      checks: [cardCount(3)],
      shots: [{ name: 'merged-lot', callouts: [['.wmap-gallery-card', { nth: 2 }]] }],
    },
    {
      id: '07b-wafer-labels',
      title: 'Files from two lots ask for a label per wafer, each W01 led by its lot',
      steps: [
        ['loadFiles', [S('EDGE-LOT-01_W01.stdf'), S('HY-LOT-04_W01.stdf')]],
        ['waitForOverlay', '#tsmap-rename-overlay'],
      ],
      checks: [hasText('#tsmap-rename-overlay', 'EDGE-LOT-01'), hasText('#tsmap-rename-overlay', 'HY-LOT-04'), isVisible('#rename-confirm', 'Continue is showing')],
      // The overlay fills the window; its rows are at the top, so keep those.
      shots: [{ name: 'wafer-labels', clip: { rect: { x: 0, y: 0, width: 1280, height: 150 } }, callouts: [['#tsmap-rename-overlay input >> nth=0', { pad: 3 }]] }],
    },
    {
      id: '07c-two-lots',
      title: 'Continue loads the two wafers under their labels',
      steps: [['click', '#rename-confirm'], ['waitForWafers']],
      checks: [cardCount(2)],
      shots: [],
    },
    {
      id: '08-test-selector',
      title: 'Setup ▾ → Tests… opens the test selector on the sample lot',
      steps: [
        ['selectWmapMenuItem', 'Columns', 'Auto'],
        ['click', '#reset-btn'],
        ['wait', 500],
        ['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'],
        ['waitForWafers'],
        ['openTestsDialog'],
      ],
      checks: [hasText(SELECTOR, '28 found'), hasText(SELECTOR, '28 of 28 tests selected')],
      shots: [
        {
          name: 'test-selector',
          clip: { target: SELECTOR, pad: 8 },
        },
        {
          name: 'selector-filters',
          clip: { target: SELECTOR, maxHeight: 200, pad: 8 },
          callouts: [
            [`${SELECTOR} input[type="search"]`, { badge: 1 }],
            [`${SELECTOR} [role="group"][aria-label="Test type"]`, { badge: 2, badgeAt: 'tr' }],
            [`${SELECTOR} input[aria-label^="Select a range"]`, { badge: 3 }],
          ],
        },
      ],
    },
    {
      id: '08b-definitions-menu',
      title: 'Definitions file ▾ holds Load definitions…, Save definitions… and the recent files',
      steps: [['click', `${SELECTOR} button:has-text("Definitions file")`], ['wait', 400]],
      checks: [isVisible('[role="menuitem"]:has-text("Save definitions…")', 'the Definitions file menu is open')],
      shots: [
        {
          name: 'selector-definitions',
          clip: { target: `${SELECTOR} button:has-text("Definitions file")`, through: '[role="menu"][aria-label="Definitions file"]', pad: 30 },
          callouts: [
            ['[role="menuitem"]:has-text("Load definitions…")', { badge: 4, badgeAt: 'tr' }],
            ['[role="menuitem"]:has-text("Save definitions…")', { badge: 5, badgeAt: 'tr' }],
          ],
        },
      ],
    },
    {
      id: '08c-menu-closed',
      title: 'Escape closes the menu',
      steps: [['press', 'Escape'], ['wait', 300]],
      checks: [isVisible(SELECTOR, 'the test selector is still open')],
      shots: [],
    },
    {
      id: '09-rename-test',
      title: 'Click into a test name to rename it',
      steps: [
        ['fillInput', `${SELECTOR} input[aria-label^="Display name for test 1006"]`, 'Max frequency'],
        ['press', 'Enter'],
      ],
      checks: [{
        name: 'renamed',
        describe: 'test 1006 now reads "Max frequency"',
        get: (page) => page.inputValue(`${SELECTOR} input[aria-label^="Display name for test 1006"]`),
        expect: (v) => v === 'Max frequency',
      }],
      shots: [
        {
          name: 'test-rename',
          clip: { target: SELECTOR, pad: 8 },
          callouts: [[`${SELECTOR} input[aria-label^="Display name for test 1006"]`, { pad: 3 }]],
        },
      ],
    },
    {
      id: '10-mapping-wide',
      title: 'A CSV opens the column mapping: one column per test (wide format)',
      steps: [
        ['click', `${SELECTOR} button.btn-primary`],
        ['wait', 1000],
        ['loadFile', WIDE_CSV],
        ['waitForOverlay', '.mapping-panel'],
        // A short window, narrower than usual, so the nine rows fill it and read larger on the slide.
        ['setViewport', 880, 500],
      ],
      checks: [hasText('.mapping-panel', '9 columns'), isVisible('#map-render', 'the Continue button is showing')],
      shots: [
        {
          name: 'mapping-test-value',
          clip: { target: '.mapping-table tbody tr:has-text("vth_n_mV")', pad: 60, maxWidth: 900 },
          callouts: [['.mapping-table tbody tr:has-text("vth_n_mV")', { badge: 1, pad: 2 }]],
        },
        {
          name: 'mapping-wide',
          clip: { target: '.mapping-panel', pad: 8 },
          callouts: [
            ['.mapping-table tbody tr:has-text("vth_n_mV")', { badge: 1, pad: 2 }],
            ['.pass-bin-group', { badge: 2, pad: 3, badgeAt: 'tr' }],
            ['#map-render', { badge: 3, pad: 3, badgeAt: 'tr' }],
          ],
        },
        {
          name: 'mapping-pass-bins',
          clip: { target: '.mapping-footer', pad: 0, maxWidth: 760 },
          callouts: [['.pass-bin-group', { pad: 3 }]],
        },
        {
          name: 'mapping-bulk',
          clip: { rect: { x: 0, y: 0, width: 1280, height: 200 } },
          callouts: [
            ['#map-filter', { badge: 1, pad: 3 }],
            ['#map-bulk-test', { badge: 2, pad: 3, badgeAt: 'tr' }],
            ['#map-bulk-ignore', { badge: 3, pad: 3, badgeAt: 'tr' }],
          ],
        },
      ],
    },
    {
      id: '11-mapping-confirmed',
      title: 'Change one role, then Continue: the mapping is remembered for these columns',
      steps: [
        ['setViewport', 1280, 820],
        ['selectOption', '.mapping-table tbody tr:has-text("idsat_p_uA") select', '— ignore —'],
        ['click', '#map-render'],
        ['waitForWafers'],
        ['hover', '#toolbar-title'],
      ],
      checks: [cardCount(3)],
    },
    {
      id: '12-mapping-saved',
      title: 'The same columns again: the saved mapping is applied',
      steps: [['loadFile', WIDE_CSV], ['waitForOverlay', '.mapping-panel']],
      checks: [hasText('.mapping-panel', 'Using the mapping you saved for these columns.')],
      shots: [
        {
          name: 'mapping-saved',
          clip: { rect: { x: 0, y: 0, width: 1280, height: 150 } },
          callouts: [['text=Using the mapping you saved for these columns.', { badge: 1, pad: 3, badgeAt: 'br' }], ['#map-redetect', { badge: 2, pad: 3, badgeAt: 'bl' }]],
        },
      ],
    },
    {
      id: '13-mapping-long',
      title: 'A long-format CSV: one row per die per test',
      steps: [['click', '#map-cancel'], ['wait', 500], ['loadFile', LONG_CSV], ['waitForOverlay', '.mapping-panel']],
      checks: [{
        name: 'long-roles',
        describe: 'test_num and test_val are detected as the long-format test number and result',
        get: (page) => page.evaluate(() => [...document.querySelectorAll('.mapping-table tbody tr')]
          .filter((tr) => /^test_(num|val)/.test(tr.textContent?.trim() ?? ''))
          .map((tr) => tr.querySelector('select')?.selectedOptions[0]?.textContent ?? '')),
        expect: (roles) => roles.length === 2 && roles[0] === 'Test number (long format)' && roles[1] === 'Test result (long format)',
      }],
      shots: [
        {
          name: 'mapping-long',
          clip: { rect: { x: 0, y: 0, width: 1280, height: 420 } },
          callouts: [
            ['.mapping-table tbody tr:has-text("test_num")', { badge: 1, pad: 2 }],
            ['.mapping-table tbody tr:has-text("test_val")', { badge: 2, pad: 2, badgeAt: 'bl' }],
          ],
        },
      ],
    },
    {
      id: '13b-long-prompt',
      title: 'Continue on a long-format file asks to confirm that it will be pivoted',
      steps: [['click', '#map-render'], ['wait', 600]],
      checks: [isVisible('[role="dialog"]:has-text("Long-format CSV detected")', 'the long-format prompt is open')],
      shots: [{ name: 'long-format-prompt', clip: { target: '[role="dialog"]:has-text("Long-format CSV detected")', pad: 14 } }],
    },
    {
      id: '13c-no-position-prompt',
      title: 'Continue with no X or Y column asks first: the dies get a list, not a map',
      steps: [
        ['click', '[role="dialog"]:has-text("Long-format CSV detected") button:text-is("Cancel")'], ['wait', 400],
        ['click', '#map-cancel'], ['wait', 500], ['loadFile', S('ALL-COORDLESS-01.csv')], ['waitForOverlay', '.mapping-panel'],
        ['click', '#map-render'], ['wait', 600],
      ],
      checks: [isVisible('[role="dialog"]:has-text("No X/Y columns assigned")', 'the no-position prompt is open')],
      shots: [{ name: 'no-position-prompt', clip: { target: '[role="dialog"]:has-text("No X/Y columns assigned")', pad: 14 } }],
    },
    {
      id: '14-theme-menu',
      title: 'Preferences → Colour theme… lists the themes by group',
      steps: [
        ['click', '[role="dialog"]:has-text("No X/Y columns assigned") button:text-is("Cancel")'], ['wait', 400], ['click', '#map-cancel'], ['wait', 500],
        ['click', '#preferences-btn'], ['wait', 300], ['click', '[role="menuitem"]:has-text("Colour theme…")'], ['wait', 500],
      ],
      checks: [isVisible('[role="radiogroup"][aria-label="Colour theme"]', 'the theme dialog is open')],
      shots: [
        {
          name: 'theme-menu',
          clip: { target: '[role="dialog"]:has([role="radiogroup"][aria-label="Colour theme"])', pad: 12 },
          callouts: [['[role="radiogroup"][aria-label="Colour theme"]', { pad: 3 }]],
        },
      ],
    },
    {
      id: '15-theme-dark',
      title: 'Dark applies to the whole app at once, maps and charts included; Apply keeps it',
      steps: [
        ['click', '[role="radiogroup"][aria-label="Colour theme"] label:has(span:text-is("Dark"))'], ['wait', 400],
        ['click', '[role="dialog"] button:text-is("Apply")'], ['wait', 600], ['hover', '#toolbar-title'],
      ],
      checks: [{
        name: 'dark',
        describe: 'the Dark theme is in force',
        get: (page) => page.evaluate(() => document.documentElement.dataset.theme ?? ''),
        expect: (t) => t === 'dark',
      }],
      shots: [{ name: 'theme-dark' }],
    },
    {
      id: '16-log-panel',
      title: 'The log panel lists what each load did',
      steps: [
        ['click', '#preferences-btn'], ['wait', 300], ['click', '[role="menuitem"]:has-text("Colour theme…")'], ['wait', 500],
        ['click', '[role="radiogroup"][aria-label="Colour theme"] label:has(span:text-is("GitHub Light"))'], ['wait', 300],
        ['click', '[role="dialog"] button:text-is("Apply")'], ['wait', 400],
        ['click', '#log-toggle'],
        ['wait', 500],
      ],
      checks: [isVisible('#log-panel', 'the log panel is open'), hasText('#log-list', 'tsmap-few-tests.csv')],
      shots: [{ name: 'log-panel', clip: { target: '#log-panel', pad: 12 }, callouts: [['#log-panel', { badgeAt: 'tr' }]] }],
    },
    {
      id: '17-log-menu',
      title: 'Right-click in the log: Select all and Copy all',
      steps: [['rightClick', '#log-panel', [0.3, 0.2]], ['wait', 400]],
      checks: [isVisible('text="Copy all"', 'the log menu is open')],
      shots: [{ name: 'log-menu', clip: { target: '#log-panel', pad: 12 }, callouts: [['text="Copy all"', { pad: 2 }]] }],
    },
    {
      id: '18-desktop-recent',
      title: 'Desktop app: the last file sets opened are listed on the start screen',
      steps: [['click', '#log-toggle'], ['desktopMode', true]],
      checks: [isVisible('text="Recent"', 'the start screen lists recent files')],
      shots: [{ name: 'recent-start', clip: { target: '.welcome', pad: 20 } }],
    },
    {
      id: '19-desktop-recent-menu',
      title: 'Desktop app: Open files ▾ lists them too, below Choose files… and Scan a folder…',
      steps: [['click', '#open-btn'], ['wait', 400]],
      checks: [isVisible('text="Scan a folder…"', 'the Open files menu is open'), isVisible('text="EDGE-LOT-01_W01.stdf + 1 more" >> nth=-1', 'the menu lists a recent file set')],
      shots: [{ name: 'recent-menu', clip: { rect: { x: 0, y: 0, width: 560, height: 420 } }, callouts: [['#open-btn', { pad: 3 }]] }],
    },
    {
      id: '20-web-again',
      title: 'Back to the browser build',
      steps: [['press', 'Escape'], ['desktopMode', false]],
      shots: [],
    },
  ],
};
