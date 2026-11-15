/**
 * Lesson 03 — Findings. Screenshots for docs/learn/03-findings.md.
 *
 * The Summary panel on the sample lot, top to bottom: the yield, the categories of What stands out (Groups of wafers
 * open, an item's levels, a row on the map, the Chart view, Tests outside limits), the report, then the table rows and
 * each table view, and the Summary report and Data tables buttons. EDGE-LOT-01 shows an item with the findings it
 * holds; HY-LOT-04, CLUST-LOT-03 and PARAM-LOT-02 show a quiet lot, one-wafer defects and a test item. Run by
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

const RIGHT = '[data-wmap-placement]:has([data-wmap-summary-close])';
const PANEL = '[data-wmap-summary-close]';
const panelClip = (extra = {}) => ({ target: PANEL, closest: '[data-wmap-placement]', pad: 8, ...extra });
const RESULTS = `${RIGHT} [data-wmap-results]`;
/** A category's box (its row and, when open, its items), and its row alone. */
const cat = (id) => `${RIGHT} [data-wmap-category="category:${id}"]`;
const catRow = (id) => `${cat(id)} > button`;
/** A table row under the categories, by its view. */
const ref = (id) => `${RIGHT} [data-wmap-reference="ref:${id}"]`;
const BACK = `${RIGHT} [data-wmap-back]`;
const REPORT = '[role="dialog"]';
const expanded = (id) => ({
  name: `open-${id}`,
  describe: `the ${id} category is open`,
  get: (page) => page.locator(catRow(id)).first().getAttribute('aria-expanded'),
  expect: (v) => v === 'true',
});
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
      steps: [['click', 'button:has-text("Load sample data")'], ['waitForWafers'], PARK],
      checks: [hasText(RIGHT, 'Lot PVT-LOT-05'), hasText(RIGHT, 'Tests outside limits'), hasText(RIGHT, 'Patterns on the wafer')],
      shots: [
        { name: 'summary-panel', clip: panelClip({ maxHeight: 330 }) },
        {
          name: 'summary-button',
          clip: { target: 'button[data-wmap-summary-toggle]:visible', through: '[data-wmap-view-switch]', pad: 40 },
          callouts: [['button[data-wmap-summary-toggle]:visible', { badge: 1, pad: 2 }]],
        },
        { name: 'what-stands-out', clip: { target: PANEL, through: ref('regions'), pad: 8 } },
        { name: 'reference-rows', clip: { target: ref('wafers'), through: ref('details'), pad: 8 } },
      ],
    },
    {
      id: '01b-category-open',
      title: 'A category opens to its items',
      steps: [['expand', catRow('groups')], PARK],
      checks: [expanded('groups')],
      shots: [
        {
          name: 'category-open',
          clip: { target: PANEL, through: `${cat('groups')} [data-wmap-item] >> nth=2`, pad: 8 },
          callouts: [
            [`${catRow('groups')} >> text=/^Importance:/`, { badge: 1, pad: 2 }],
            [`${cat('groups')} [data-wmap-item-levels] >> nth=0`, { badge: 2, pad: 2 }],
          ],
        },
        { name: 'chart-link', clip: { target: catRow('groups'), through: `${cat('groups')} [data-wmap-item] >> nth=2`, pad: 8 }, callouts: [[`${RIGHT} [aria-label^="Chart:"]`, { nth: 0, pad: 2 }]] },
      ],
    },
    {
      id: '02-row-on-map',
      title: 'A row about a group of wafers outlines their cards and dims the others',
      steps: [['click', `${cat('groups')} [data-wmap-item] >> nth=0`], ['wait', 900], PARK],
      checks: [hasText(RIGHT, 'Split TT: yield higher')],
      shots: [{ name: 'row-on-map', callouts: [[`${cat('groups')} [data-wmap-item] >> nth=0`, { pad: 2 }]] }],
    },
    {
      id: '03-chart-view',
      title: 'Chart shows the item\'s chart in the panel\'s place',
      steps: [['click', `${cat('groups')} [data-wmap-item] >> nth=0`], ['wait', 400], ['click', `${RIGHT} [aria-label^="Chart:"] >> nth=0`], ['wait', 1500], PARK],
      checks: [isVisible(BACK), hasText(RIGHT, 'Open in Insights')],
      shots: [{ name: 'chart-view', clip: { target: BACK, through: `${RIGHT} >> text=/Open in Insights/`, pad: 10 } }],
    },
    {
      id: '05-tests-more',
      title: 'Tests outside limits lists three tests, then the rest on request',
      steps: [['click', BACK], ['wait', 400], ['click', catRow('groups')], ['wait', 300], ['expand', catRow('tests')], PARK],
      checks: [expanded('tests'), isVisible(`${RIGHT} [data-wmap-more="tests"]`)],
      shots: [{ name: 'tests-more', clip: { target: catRow('tests'), through: `${RIGHT} [data-wmap-more="tests"]`, pad: 8 }, callouts: [[`${RIGHT} [data-wmap-more="tests"]`, { pad: 2 }]] }],
    },
    {
      id: '17-report-buttons',
      title: 'Summary report and Data tables sit under the yield, at the top of the panel',
      steps: [['click', catRow('tests')], ['wait', 300], ['scrollTop', RIGHT, 0], TOP, PARK],
      checks: [isVisible(`${RIGHT} button:has-text("Summary report"):visible`), isVisible(`${RIGHT} button:has-text("Data tables"):visible`)],
      shots: [{
        name: 'report-buttons',
        clip: { target: `${RIGHT} button:has-text("Summary report"):visible`, through: `${RIGHT} button:has-text("Data tables"):visible`, pad: 12 },
        callouts: [
          [`${RIGHT} button:has-text("Summary report"):visible`, { badge: 1, pad: 2 }],
          [`${RIGHT} button:has-text("Data tables"):visible`, { badge: 2, pad: 2 }],
        ],
      }],
    },
    {
      id: '18-data-tables',
      title: 'Data tables opens every number as a table',
      steps: [['setViewport', 900, 620], ['click', `${RIGHT} button:has-text("Data tables"):visible`], ['wait', 1000], ['click', `${REPORT} >> text=/^Data tables — /`], ['wait', 400]],
      checks: [hasText(REPORT, 'Data tables')],
      shots: [{ name: 'data-tables', clip: { target: REPORT, pad: 12 } }],
    },
    {
      id: '06-full-report',
      title: 'Summary report, under the yield, opens the report',
      steps: [['press', 'Escape'], ['wait', 500], ['setViewport', 1280, 820], ['wait', 300], ['scrollTop', RIGHT, 0], ['click', `${RIGHT} button:has-text("Summary report"):visible`], ['wait', 1000], ['click', `${REPORT} >> text="Summary report"`], ['wait', 400]],
      checks: [hasText(REPORT, 'Open as full page')],
      shots: [{ name: 'full-report' }],
    },
    tableBeat('09-wafer-yield', 'wafers', 'wafer-yield', 'Wafer yield: every wafer, lowest first', [['press', 'Escape'], ['wait', 500], TOP], 620),
    tableBeat('11-bins', 'bins', 'bin-breakdown', 'Bins: each bin\'s share, hard bins then soft bins', LEAVE),
    tableBeat('13-regions', 'regions', 'ring-yield', 'Regions: yield by ring and by quadrant', LEAVE),
    tableBeat('15-tests', 'tests', 'test-values', 'Parametric tests: dies outside limits and yield per test', LEAVE),
    tableBeat('16-functional', 'functional', 'functional-tests', 'Functional tests: failing dies and pass rate per test', LEAVE),
    {
      id: '19-edge-lot',
      title: 'EDGE-LOT-01: an edge ring, one item in Patterns on the wafer',
      steps: [...LEAVE, ['click', '#reset-btn'], ['wait', 800], ['loadFile', S('EDGE-LOT-01.zip')], ['waitForWafers'], ['expand', catRow('patterns')], TOP, PARK],
      checks: [hasText(RIGHT, 'Lot EDGE-LOT-01'), expanded('patterns'), matchesText(RIGHT, /▸ \d+ findings/, 'the item offers its findings')],
      shots: [
        { name: 'edge-top-item', clip: { target: PANEL, through: ref('wafers'), pad: 8 } },
        { name: 'evidence-closed', clip: { target: catRow('patterns'), through: `${cat('patterns')} button[data-wmap-evidence] >> nth=0`, pad: 8 }, callouts: [[`${cat('patterns')} button[data-wmap-evidence] >> nth=0`, { pad: 2 }]] },
      ],
    },
    {
      id: '20-evidence-open',
      title: 'Opened, it lists the findings the item holds, each with its strength',
      steps: [['click', `${cat('patterns')} button[data-wmap-evidence] >> nth=0`], ['wait', 500], TOP, PARK],
      checks: [matchesText(RIGHT, /▾ \d+ findings/, 'the findings are open')],
      shots: [{ name: 'evidence-open', clip: { target: catRow('patterns'), through: `${cat('patterns')} button[data-wmap-evidence] >> nth=0 >> xpath=following-sibling::div[1]`, pad: 8, maxHeight: 560 } }],
    },
    {
      id: '20c-same-dies',
      title: 'A finding that names two bins: the same dies counted in both bin types',
      steps: [['scrollIntoView', `${RIGHT} >> text=/same dies/ >> nth=0`], PARK],
      checks: [hasText(RIGHT, 'same dies')],
      shots: [{ name: 'same-dies', clip: { target: `${RIGHT} [data-wmap-finding]:has-text("same dies") >> nth=0`, pad: 3 } }],
    },
    {
      id: '22-quiet-lot',
      title: 'A lot with little to report says so, and lists what it compared',
      steps: [['click', '#reset-btn'], ['wait', 800], ['loadFile', S('HY-LOT-04.zip')], ['waitForWafers'], TOP, PARK],
      checks: [hasText(RIGHT, 'Lot HY-LOT-04'), hasText(RIGHT, 'yield points')],
      shots: [{ name: 'nothing-stands-out', clip: { target: PANEL, through: ref('wafers'), pad: 8 } }],
    },
    {
      id: '23-cluster-lot',
      title: 'CLUST-LOT-03: a cluster near the centre of every wafer, and defects on one wafer under Wafers',
      steps: [['click', '#reset-btn'], ['wait', 800], ['loadFile', S('CLUST-LOT-03.zip')], ['waitForWafers'], ['expand', catRow('patterns')], ['expand', catRow('wafers')], TOP, PARK],
      checks: [hasText(RIGHT, 'Lot CLUST-LOT-03'), expanded('wafers')],
      shots: [{ name: 'cluster-top-item', clip: { target: catRow('patterns'), through: `${cat('wafers')} [data-wmap-item] >> nth=-1`, pad: 8 } }],
    },
    {
      id: '24-param-lot',
      title: 'PARAM-LOT-02: a test outside its limits, with no defect to find',
      steps: [['click', '#reset-btn'], ['wait', 800], ['loadFile', S('PARAM-LOT-02.zip')], ['waitForWafers'], ['expand', catRow('tests')], TOP, PARK],
      checks: [hasText(RIGHT, 'Lot PARAM-LOT-02'), expanded('tests')],
      shots: [{ name: 'param-top-item', clip: { target: PANEL, through: `${RIGHT} [data-wmap-more="tests"]`, pad: 8 } }],
    },
  ],
};
