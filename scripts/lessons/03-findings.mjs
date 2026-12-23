/**
 * Lesson 03 — Findings. Screenshots for docs/learn/03-findings.md.
 *
 * The Summary panel on the sample lot, top to bottom: the yield and the strip of wafers, Where the dies go, Failing
 * tests, Test sites, then Worth a look (a row, a row on the map, the Chart window, the tests under an item), the report
 * buttons, the report, and the tables behind the headings. EDGE-LOT-01 shows an item with the findings it holds;
 * HY-LOT-04, CLUST-LOT-03 and PARAM-LOT-02 show a quiet lot, a defect on one wafer and a shift with no defect. Run by
 * scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';
import { SAMPLEDATA } from '../lib/paths.mjs';

const S = (f) => `${SAMPLEDATA}/${f}`;
/** A text check by pattern: how many supporting findings a pattern has depends on the sample data, so the lesson must not hard-code it. */
const matchesText = (selector, pattern, describe) => ({
  name: `text ${selector}`,
  describe,
  get: (page) => page.locator(selector).innerText({ timeout: 5000 }),
  expect: (t) => typeof t === 'string' && pattern.test(t),
});

const RIGHT = '[data-wmap-placement]:visible:has([data-wmap-results])';
const PANEL = RIGHT;
// Summary report and Data tables are in the Reports menu of the top row.
const ROW = '[data-wmap-chrome-row]:has([data-wmap-view-switch])';
const REPORTS_BTN = `${ROW} button[aria-label="Reports"]`;
const REPORTS_MENU = '[role="menu"][aria-label="Reports"]';
const reportsItem = (text) => `${REPORTS_MENU} [role^="menuitem"]:has-text("${text}")`;
const panelClip = (extra = {}) => ({ target: PANEL, pad: 8, ...extra });
const RESULTS = `${RIGHT} [data-wmap-results]`;
/** A part of the lot at a glance, by name: bins, tests, sites (wafer, on a single wafer). */
const glance = (id) => `${RIGHT} [data-wmap-glance-section="${id}"]`;
const STRIP = `${RIGHT} [data-wmap-wafer-strip]`;
const WORTH = `${RIGHT} [data-wmap-worth]`;
const ITEM = `${WORTH} [data-wmap-item]`;
/** The n-th item of Worth a look with what sits under it (its findings, its tests). */
const itemBox = (n) => `${WORTH} > [role="listitem"] >> nth=${n}`;
const CHART = `${WORTH} [data-wmap-synthesis-chart]`;
const WINDOW = '[role="dialog"]:has([data-wmap-finding-window])';
/** A heading that opens a table, by its view. */
const ref = (id) => `${RIGHT} [data-wmap-reference="ref:${id}"]`;
const BACK = `${RIGHT} [data-wmap-back]`;
const REPORT = '[role="dialog"]';
const PARK = ['hover', '#toolbar-title'];
const TOP = ['scrollTop', '#map-container'];
/** Opens a table view (leaving the one before it with `leave`) and shoots the panel from its Back link down. */
const tableBeat = (id, refId, name, title, leave, maxHeight = 520) => ({
  id, title,
  steps: [...leave, ['click', ref(refId)], ['wait', 700], ['scrollTop', RIGHT, 0], PARK],
  checks: [isVisible(BACK)],
  shots: [{ name, clip: { target: BACK, through: `${RESULTS} table >> nth=-1`, pad: 10, maxHeight } }],
});
const LEAVE = [['click', BACK], ['wait', 400]];

export const scenario = {
  session: '03',
  title: 'Findings',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-summary-panel',
      title: 'The Summary panel beside the sample lot',
      steps: [['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'], PARK],
      checks: [hasText(RIGHT, 'Lot PVT-LOT-05'), isVisible(STRIP), isVisible(glance('bins')), isVisible(WORTH)],
      shots: [
        { name: 'summary-panel', clip: panelClip({ maxHeight: 330 }) },
        {
          name: 'summary-button',
          clip: { target: 'button[data-wmap-summary-toggle]:visible', through: '[data-wmap-view-switch]', pad: 40 },
          callouts: [['button[data-wmap-summary-toggle]:visible', { badge: 1, pad: 2 }]],
        },
        { name: 'panel-top', clip: { target: PANEL, through: glance('sites'), pad: 8 } },
        { name: 'wafer-strip', clip: { target: STRIP, through: ref('wafers'), pad: 8 }, callouts: [[ref('wafers'), { pad: 2 }]] },
        {
          name: 'glance-bins-tests',
          clip: { target: glance('bins'), through: glance('tests'), pad: 8 },
          callouts: [[ref('bins'), { badge: 1, pad: 2 }], [ref('failing'), { badge: 2, pad: 2 }]],
        },
        { name: 'test-sites', clip: { target: glance('sites'), pad: 8 } },
      ],
    },
    {
      id: '01b-worth',
      title: 'Worth a look, below the lot at a glance: what was found, the costliest first',
      steps: [['scrollIntoView', `${RIGHT} [role="heading"]:has-text("Worth a look")`], PARK],
      checks: [isVisible(WORTH)],
      shots: [
        { name: 'worth', clip: { target: `${RIGHT} [role="heading"]:has-text("Worth a look")`, closest: 'div', through: itemBox(4), pad: 8 } },
        {
          name: 'worth-row',
          clip: { target: itemBox(0), pad: 22 },
          callouts: [[`${ITEM} >> nth=0`, { badge: 1, pad: 2 }], [`${CHART} >> nth=0`, { badge: 2, pad: 2, badgeAt: 'tr' }]],
        },
      ],
    },
    {
      id: '02-row-on-map',
      title: 'A row about a group of wafers outlines their cards and dims the others',
      steps: [['scrollIntoView', `${RIGHT} [role="heading"]:has-text("Worth a look")`], ['click', `${ITEM} >> nth=0`], ['wait', 900], PARK],
      checks: [hasText(RIGHT, 'Split TT: yield higher')],
      shots: [{ name: 'row-on-map', callouts: [[`${ITEM} >> nth=0`, { pad: 2 }]] }],
    },
    {
      id: '03-chart-view',
      title: 'Chart opens the item in a window over the map',
      steps: [['click', `${ITEM} >> nth=0`], ['wait', 400], ['click', `${CHART} >> nth=0`], ['wait', 1500]],
      checks: [isVisible('[data-wmap-finding-window]'), hasText(WINDOW, 'Show on map'), hasText(WINDOW, 'Open in Insights')],
      shots: [{ name: 'chart-view', clip: { target: WINDOW, pad: 10 } }],
    },
    {
      id: '04-tests-under-item',
      title: 'An item about tests that differ between groups lists the tests under it',
      steps: [['press', 'Escape'], ['wait', 500], ['scrollIntoView', `${WORTH} button[data-wmap-tests] >> nth=0`], PARK],
      checks: [matchesText(WORTH, /▸ \d+ tests/, 'an item offers its tests')],
      shots: [{
        name: 'tests-more',
        clip: { target: `${WORTH} > [role="listitem"]:has(button[data-wmap-tests]) >> nth=0`, pad: 8 },
        callouts: [[`${WORTH} button[data-wmap-tests] >> nth=0`, { pad: 2 }]],
      }],
    },
    {
      id: '05-more-low',
      title: 'Rows of Low importance fold under one line',
      steps: [['scrollIntoView', `${RIGHT} [data-wmap-more="worth"]`], PARK],
      checks: [matchesText(`${RIGHT} [data-wmap-more="worth"]`, /more, all Low/, 'the Low rows are folded')],
      shots: [],
    },
    {
      id: '17-report-buttons',
      title: 'Summary report and Data tables are in the Reports menu of the top row',
      steps: [['scrollTop', RIGHT, 0], TOP, ['click', REPORTS_BTN], ['wait', 300], PARK, ['wait', 300]],
      checks: [isVisible(reportsItem('Summary report')), isVisible(reportsItem('Data tables'))],
      shots: [{
        name: 'report-buttons',
        clip: { target: REPORTS_MENU, pad: 70 },
        callouts: [
          [reportsItem('Summary report'), { badge: 1, pad: 2 }],
          [reportsItem('Data tables'), { badge: 2, pad: 2 }],
          [REPORTS_BTN, { pad: 2 }],
        ],
      }],
    },
    {
      id: '18-data-tables',
      title: 'Data tables opens every number as a table',
      steps: [['press', 'Escape'], ['wait', 300], ['setViewport', 900, 620], ['click', REPORTS_BTN], ['wait', 300], ['click', reportsItem('Data tables')], ['wait', 1000], ['click', `${REPORT} >> text=/^Data tables — /`], ['wait', 400]],
      checks: [hasText(REPORT, 'Data tables')],
      shots: [{ name: 'data-tables', clip: { target: REPORT, pad: 12 } }],
    },
    {
      id: '06-full-report',
      title: 'Reports → Summary report opens the report',
      steps: [['press', 'Escape'], ['wait', 500], ['setViewport', 1280, 820], ['wait', 300], ['scrollTop', RIGHT, 0], ['click', REPORTS_BTN], ['wait', 300], ['click', reportsItem('Summary report')], ['wait', 1000], ['click', `${REPORT} >> text="Summary report"`], ['wait', 400]],
      checks: [hasText(REPORT, 'Open as full page')],
      shots: [{ name: 'full-report' }],
    },
    tableBeat('09-wafer-yield', 'wafers', 'wafer-yield', 'All wafers: every wafer, lowest first', [['press', 'Escape'], ['wait', 500], TOP], 620),
    tableBeat('11-bins', 'bins', 'bin-breakdown', 'Where the dies go: each bin\'s share, hard bins then soft bins', LEAVE),
    tableBeat('15-tests', 'failing', 'test-values', 'Failing tests: every test, with the dies it fails', LEAVE),
    {
      id: '19-edge-lot',
      title: 'EDGE-LOT-01: an edge ring, the first row of Worth a look',
      steps: [...LEAVE, ['click', '#reset-btn'], ['wait', 800], ['loadFile', S('EDGE-LOT-01.zip')], ['waitForWafers'], TOP, ['scrollIntoView', `${RIGHT} [role="heading"]:has-text("Worth a look")`], PARK],
      checks: [hasText(RIGHT, 'Lot EDGE-LOT-01'), matchesText(WORTH, /▸ \d+ findings/, 'the item offers its findings')],
      shots: [
        { name: 'edge-top-item', clip: { target: WORTH, pad: 8, maxHeight: 420 } },
      ],
    },
    {
      id: '19b-evidence-closed',
      title: 'The item offers its findings, closed',
      steps: [['scrollTop', 'div.gallery', 500], PARK],
      shots: [
        { name: 'evidence-closed', clip: { target: `${WORTH} > [role="listitem"]:has(button[data-wmap-evidence]) >> nth=0`, pad: 8 }, callouts: [[`${WORTH} button[data-wmap-evidence]:visible >> nth=0`, { pad: 2 }]] },
      ],
    },
    {
      id: '20-evidence-open',
      title: 'Opened, it lists the findings the item holds, each with its strength',
      steps: [['click', `${WORTH} button[data-wmap-evidence]:visible >> nth=0`], ['wait', 500], ['scrollTop', 'div.gallery', 0], ['scrollTop', RIGHT, 560], PARK],
      checks: [matchesText(WORTH, /▾ \d+ findings/, 'the findings are open')],
      shots: [{ name: 'evidence-open', clip: { target: `${WORTH} > [role="listitem"]:has(button[data-wmap-evidence]) >> nth=0`, pad: 8, maxHeight: 560 } }],
    },
    {
      id: '20c-same-dies',
      title: 'A finding that names two bins: the same dies counted in both bin types',
      steps: [['scrollTop', 'div.gallery', 0], ['scrollTop', RIGHT, 560], PARK],
      checks: [hasText(RIGHT, 'same dies')],
      shots: [{ name: 'same-dies', clip: { target: `${RIGHT} [data-wmap-finding]:has-text("same dies") >> nth=0`, pad: 3 } }],
    },
    {
      id: '22-quiet-lot',
      title: 'A lot with little to report says so, and lists what it compared',
      steps: [['click', '#reset-btn'], ['wait', 800], ['loadFile', S('HY-LOT-04.zip')], ['waitForWafers'], TOP, PARK],
      checks: [hasText(RIGHT, 'Lot HY-LOT-04')],
      shots: [{ name: 'nothing-stands-out', clip: { target: PANEL, through: ref('details'), pad: 8, maxHeight: 640 } }],
    },
    {
      id: '23-cluster-lot',
      title: 'CLUST-LOT-03: a cluster near the centre of every wafer, and a defect on one wafer',
      steps: [['click', '#reset-btn'], ['wait', 800], ['loadFile', S('CLUST-LOT-03.zip')], ['waitForWafers'], TOP, ['scrollIntoView', `${RIGHT} [role="heading"]:has-text("Worth a look")`], PARK],
      checks: [hasText(RIGHT, 'Lot CLUST-LOT-03'), isVisible(WORTH)],
      shots: [{ name: 'cluster-top-item', clip: { target: WORTH, pad: 8, maxHeight: 560 } }],
    },
    {
      id: '23b-one-wafer',
      title: 'CLUST-LOT-03: the defect on one wafer, under the line of Low rows',
      steps: [['click', `${RIGHT} [data-wmap-more="worth"]`], ['wait', 400], ['scrollIntoView', `${RIGHT} [data-wmap-item]:has-text("W08: Cluster")`], PARK],
      checks: [hasText(`${RIGHT} [data-wmap-item]:has-text("W08: Cluster")`, 'W08: Cluster at (-4, 0)')],
      shots: [{ name: 'one-wafer-defect', clip: { target: `${RIGHT} [data-wmap-more="worth"]`, through: `${RIGHT} [role="listitem"]:has-text("W08: Cluster")`, pad: 3 }, callouts: [[`${RIGHT} [data-wmap-item]:has-text("W08: Cluster")`, { pad: 2 }]] }],
    },
    {
      id: '24-param-lot',
      title: 'PARAM-LOT-02: a shift in a test, with no defect to find',
      steps: [['click', '#reset-btn'], ['wait', 800], ['loadFile', S('PARAM-LOT-02.zip')], ['waitForWafers'], TOP, ['scrollIntoView', glance('tests')], PARK],
      checks: [hasText(RIGHT, 'Lot PARAM-LOT-02'), isVisible(WORTH)],
      shots: [{ name: 'param-top-item', clip: { target: glance('tests'), through: WORTH, pad: 8, maxHeight: 640 } },
        ],
    },
  ],
};
