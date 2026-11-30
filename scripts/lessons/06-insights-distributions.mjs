/**
 * Lesson 06 — Insights: distributions and data. Screenshots for docs/learn/06-insights-distributions.md.
 *
 * The sample lot's Distributions tab (Test by test: the histogram, the box plot, Test value by site, the probability
 * plot and Test value by wafer order, with their shared controls; All tests: capability and Tests by wafer), comparing
 * groups of wafers under Group by, and the Data tables with their Copy and Export CSV and the By menu. Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';
import { SAMPLEDATA } from '../lib/paths.mjs';

const SWEEP = `${SAMPLEDATA}/SWEEP-LOT-06.zip`;
const SPEC_DEFS = `${SAMPLEDATA}/PVT-LOT-05_testdefs_spec.csv`;
const SELECTOR = '#tsmap-test-selector-overlay [role="dialog"]';
const SEL_BTN = (t) => `#tsmap-test-selector-overlay button:has-text("${t}")`;

const PARK = ['hover', '#toolbar-title'];
const card = (title) => `[data-wmap-chart-card][data-wmap-chart-title*="${title}"]`;
const tab = (name) => `button:text-is("${name}")`;
const within = (title, sel) => `${card(title)} ${sel}`;
const radio = (title, label) => `${card(title)} label:has-text("${label}")`;
const cardClip = (title, extra = {}) => ({ target: card(title), pad: 8, ...extra });
const groupBy = 'label:has-text("Group by:") button';
const onCard = (title) => ({
  name: `card-${title}`,
  describe: `the ${title} card is showing`,
  get: (page) => page.locator(card(title)).count(),
  expect: (n) => n >= 1,
});
const radioOn = (title, label) => ({
  name: `radio-${title}-${label}`,
  describe: `${label} is selected on ${title}`,
  get: (page) => page.locator(radio(title, label)).first().getAttribute('data-on'),
  expect: (v) => v === 'true',
});
const top = (sel) => ['scrollIntoView', sel];
const ORDER = 'Test value by wafer order';
const MENU = '[role="menu"], [role="listbox"]';

export const scenario = {
  session: '06',
  title: 'Insights: distributions and data',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-open-insights',
      title: 'Insights on the sample lot: at the foot of the Overview, a link to the Data tab',
      steps: [['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'], ['click', '[data-wmap-view="insights"]'], ['wait', 1500], ['scrollTop', '#map-container', 99999], PARK],
      checks: [isVisible('button[data-wmap-open-data-tab]', 'the Data tab link is showing')],
      shots: [{
        name: 'data-tab-link',
        clip: { target: 'button[data-wmap-open-data-tab]', closest: 'div', pad: 24, maxWidth: 560 },
        callouts: [['button[data-wmap-open-data-tab]', { pad: 2 }]],
      }],
    },
    {
      id: '02-open-distributions',
      title: 'Distributions tab: Test by test first, then All tests',
      steps: [['scrollTop', '#map-container', 0], ['click', tab('Distributions')], ['wait', 1000], PARK],
      checks: [onCard('Value histogram'), onCard('Process capability')],
      shots: [{ name: 'distributions', clip: { rect: { x: 0, y: 50, width: 1280, height: 770 } } }],
    },
    {
      id: '03-tests-by-wafer',
      title: 'Tests by wafer: the tests whose wafers differ most, as a grid of z-scores',
      steps: [['scrollIntoView', card('Tests by wafer'), 70], PARK],
      checks: [onCard('Tests by wafer')],
      shots: [{ name: 'tests-by-wafer', clip: cardClip('Tests by wafer') }],
    },
    {
      id: '18-capability',
      title: 'Process capability: every test against its own limits, worst Ppk first',
      steps: [['scrollIntoView', card('Process capability'), 70], PARK],
      shots: [{ name: 'capability', clip: cardClip('Process capability') }],
    },
    {
      id: '19-test-menu',
      title: 'The Test menu in the Test by test row picks the test for every card below it',
      steps: [['scrollIntoView', card('Test value distribution'), 120], ['click', 'button[aria-label="Test"]:visible'], ['wait', 300]],
      checks: [isVisible(MENU, 'the Test menu is open')],
      shots: [{ name: 'test-menu', clip: { target: MENU, pad: 120, maxHeight: 420 } }],
    },
    {
      id: '19b-pin-test',
      title: 'A ☆ at the end of a row pins that test: it is listed first, under Pinned, in every test menu',
      steps: [['click', '*:has(> [data-wmap-pin]):has-text("ioff_nA") > [data-wmap-pin]'], ['wait', 600]],
      checks: [isVisible(MENU, 'the Test menu is still open'), hasText(MENU, 'Pinned')],
      shots: [{ name: 'test-menu-pinned', clip: { target: MENU, pad: 120, maxHeight: 420 } }],
    },
    {
      id: '20-box-controls',
      title: 'Axis includes limits, Clip outliers and Log scale',
      steps: [['click', `${MENU} >> text=ioff_nA`], ['wait', 700], PARK],
      shots: [{
        name: 'box-controls',
        clip: cardClip('Test value distribution'),
        callouts: [
          [`${card('Test value distribution')} label:has-text("Axis includes limits")`, { badge: 1, pad: 2 }],
          [`${card('Test value distribution')} label:has-text("Clip outliers")`, { badge: 2, pad: 2 }],
          [`${card('Test value distribution')} label:has-text("Log scale")`, { badge: 3, pad: 2 }],
        ],
      }],
    },
    {
      id: '21-clipped',
      title: 'Clip outliers narrows the axis; the statistics still use every value',
      steps: [['click', `${card('Test value distribution')} label:has-text("Clip outliers")`], ['wait', 700], PARK],
      shots: [{ name: 'box-clipped', clip: cardClip('Test value distribution') }],
    },
    {
      id: '21b-by-site',
      title: 'Test value by site: a box per test site, for the same test',
      steps: [['scrollIntoView', card('Test value by site'), 70], PARK],
      checks: [onCard('Test value by site')],
      shots: [{ name: 'by-site', clip: cardClip('Test value by site') }],
    },
    {
      id: '21c-probability',
      title: 'Probability plot of a test: a line per site, or per group with Group by on',
      steps: [['scrollIntoView', card('Probability plot'), 70], PARK],
      checks: [onCard('Probability plot')],
      shots: [{ name: 'probability-plot', clip: cardClip('Probability plot') }],
    },
    {
      id: '22-histogram-wafer',
      title: 'The histogram has its own Wafer menu: all wafers pooled, or one wafer',
      steps: [['scrollIntoView', card('Value histogram')], ['click', `${card('Value histogram')} button[aria-label="Wafer"]`], ['wait', 300]],
      checks: [isVisible(MENU, 'the Wafer menu is open')],
      shots: [{ name: 'wafer-menu', clip: cardClip('Value histogram', { maxHeight: 520 }) }],
    },
    {
      id: '23-trend',
      title: 'Test value by wafer order keeps the wafers in order, with a band of one standard deviation',
      steps: [['press', 'Escape'], ['wait', 300], ['scrollIntoView', card(ORDER), 70], PARK],
      checks: [onCard(ORDER)],
      shots: [{ name: 'trend', clip: cardClip(ORDER) }],
    },
    {
      id: '24-comparing',
      title: 'With Group by on, the cards that compare the groups follow under a heading of their own',
      steps: [['scrollTop', '#map-container', 0], ['click', groupBy], ['wait', 300], ['click', '[role="option"]:has-text("Split")'], ['wait', 1200], ['scrollIntoView', card('Comparison by'), 70], PARK],
      checks: [onCard('Comparison by')],
      shots: [{ name: 'comparing-groups', clip: cardClip('Comparison by') }],
    },
    {
      id: '24-difference-map',
      title: 'Under the comparison, the difference map shows where on the wafer two groups differ',
      steps: [['scrollIntoView', card('Difference map'), 70], PARK],
      checks: [onCard('Difference map')],
      shots: [{ name: 'difference-map', clip: cardClip('Difference map') }],
    },
    {
      id: '24b-grouped-histogram',
      title: 'Grouped, the histogram draws each split as a share of its own dies',
      steps: [['scrollIntoView', card('Value histogram'), 70], PARK],
      checks: [radioOn('Value histogram', 'Share of')],
      shots: [{ name: 'histogram-share', clip: cardClip('Value histogram'), callouts: [[radio('Value histogram', 'Counts'), { pad: 2 }]] }],
    },
    {
      id: '24c-box-nested',
      title: 'Grouped, the box plot offers each split with its wafers inside it',
      steps: [['scrollIntoView', card('Test value distribution'), 70], ['click', radio('Test value distribution', ', then wafer')], ['wait', 600], PARK],
      checks: [radioOn('Test value distribution', ', then wafer')],
      shots: [{ name: 'box-nested', clip: cardClip('Test value distribution') }],
    },
    {
      id: '24d-trend-control',
      title: 'The trend offers a control chart of the same wafers',
      steps: [['scrollIntoView', card(ORDER), 70], ['click', radio(ORDER, 'Control chart')], ['wait', 600], PARK],
      checks: [radioOn('Control chart by wafer', 'Control chart')],
      shots: [{ name: 'trend-control', clip: cardClip('Control chart by wafer') }],
    },
    {
      id: '24e-box-radius',
      title: 'The box plot can be drawn by distance from the centre instead of by wafer',
      steps: [['scrollIntoView', card('Test value distribution'), 70], ['click', radio('Test value distribution', 'By radius')], ['wait', 600], PARK],
      checks: [radioOn('Test value by radius', 'By radius')],
      shots: [{ name: 'box-by-radius', clip: cardClip('Test value by radius'), callouts: [[radio('Test value by radius', 'By radius'), { pad: 2 }]] }],
    },
    {
      id: '24f-probability-grouped',
      title: 'Grouped, the probability plot draws a line per split',
      steps: [['scrollIntoView', card('Probability plot'), 70], PARK],
      checks: [onCard('Probability plot')],
      shots: [{ name: 'histogram-cumulative', clip: cardClip('Probability plot') }],
    },
    {
      id: '24g-tests-by-split',
      title: 'Grouped, Tests by wafer becomes Tests by split: one column per group',
      steps: [['scrollIntoView', card('Tests by wafer'), 70], PARK],
      checks: [onCard('Tests by wafer')],
      shots: [{ name: 'tests-by-split', clip: cardClip('Tests by wafer') }],
    },
    {
      id: '24h-tests-by-temperature',
      title: 'Any wafer field groups: by Temperature, the hot wafers sit apart on several tests at once',
      steps: [['click', groupBy], ['wait', 300], ['click', '[role="option"]:has-text("Temperature")'], ['wait', 1200], ['scrollIntoView', card('Tests by wafer'), 70], PARK],
      checks: [onCard('Tests by wafer')],
      shots: [{ name: 'tests-by-temperature', clip: cardClip('Tests by wafer') }],
    },
    {
      id: '25-data-statistics',
      title: 'Data: Statistics, the numbers behind the charts, with Copy and Export CSV',
      steps: [['click', groupBy], ['wait', 300], ['click', '[role="option"]:has-text("None")'], ['wait', 500], ['click', tab('Data')], ['wait', 800], ['scrollTop', '#map-container', 0], PARK],
      checks: [hasText('#map-container', 'Test values')],
      shots: [{
        name: 'data-statistics',
        clip: { rect: { x: 0, y: 50, width: 1280, height: 470 } },
        callouts: [['[data-wmap-data-export]', { badge: 1, pad: 2 }]],
      }],
    },
    {
      id: '26-data-wafers',
      title: 'Wafers: one row per wafer, with its fields and yield',
      steps: [['click', '[role="radiogroup"][aria-label="Table"] button:text-is("Wafers")'], ['wait', 800], PARK],
      shots: [{ name: 'data-wafers', clip: { rect: { x: 0, y: 50, width: 1280, height: 470 } } }],
    },
    {
      id: '26b-data-by',
      title: 'Statistics By: the lot, each wafer, each test site or any wafer field',
      steps: [['click', '[role="radiogroup"][aria-label="Table"] button:text-is("Statistics")'], ['wait', 800], ['click', 'button[aria-label="By"]'], ['wait', 400]],
      checks: [isVisible('[role="menu"][aria-label="By"], [role="listbox"][aria-label="By"]', 'the By menu is open')],
      shots: [{ name: 'data-by', clip: { target: '[role="menu"][aria-label="By"], [role="listbox"][aria-label="By"]', pad: 90, maxHeight: 460 }, callouts: [['button[aria-label="By"]', { pad: 2 }]] }],
    },
    {
      id: '26c-data-by-site',
      title: 'By site: one table, a row per test and site',
      steps: [['click', '[role="listbox"][aria-label="By"] [role="option"]:has-text("Site")'], ['wait', 800], PARK],
      shots: [{ name: 'data-by-site', clip: { rect: { x: 0, y: 50, width: 1280, height: 470 } } }],
    },
    {
      id: '27-data-dies',
      title: 'Dies: one row per die, with its wafer\'s fields, Export CSV, Copy and the Wide or Long layout',
      steps: [['press', 'Escape'], ['click', '[role="radiogroup"][aria-label="Table"] button:text-is("Dies")'], ['wait', 1200], PARK],
      shots: [{ name: 'data-dies', clip: { rect: { x: 0, y: 50, width: 1280, height: 470 } } }],
    },
    {
      id: '27b-data-filter',
      title: 'Dies: the filter on the Site column, two sites ticked',
      steps: [
        ['click', 'button[aria-label="Filter Site"]'], ['wait', 400],
        ['click', '[role="dialog"][aria-label="Filter Site"] button:text-is("Select none")'], ['wait', 200],
        ['click', '[role="dialog"][aria-label="Filter Site"] label >> nth=0'],
        ['click', '[role="dialog"][aria-label="Filter Site"] label >> nth=1'], ['wait', 300],
      ],
      checks: [isVisible('[role="dialog"][aria-label="Filter Site"]', 'the Site filter is open')],
      shots: [{ name: 'data-filter', clip: { target: '[role="dialog"][aria-label="Filter Site"]', pad: 90 }, callouts: [['button[aria-label="Filter Site"]', { pad: 2 }]] }],
    },
    {
      id: '27c-data-plot-columns',
      title: 'Dies: Plot columns, with Hard bin and Site ticked',
      steps: [
        ['click', '[role="dialog"][aria-label="Filter Site"] button:text-is("Apply")'], ['wait', 600],
        ['click', 'button:text-is("Plot columns")'], ['wait', 400],
        ['click', 'input[data-wmap-plot-column="Hard bin"]'], ['click', 'input[data-wmap-plot-column="Site"]'], ['wait', 400], PARK,
      ],
      checks: [isVisible('button:has-text("Plot (2)")', 'the Plot button counts two columns')],
      shots: [{ name: 'data-plot-columns', clip: { rect: { x: 0, y: 50, width: 1280, height: 470 } }, callouts: [['button:has-text("Plot (2)")', { pad: 2 }]] }],
    },
    {
      id: '28-limits-choice',
      title: 'With a definitions file that adds spec limits, a Limits choice appears on the box plot',
      steps: [
        ['click', '#reset-btn'], ['wait', 800], ['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'],
        ['openTestsDialog'], ['click', SEL_BTN('Definitions file')], ['wait', 300], ['chooseFile', '[role="menuitem"]:has-text("Load definitions…")', SPEC_DEFS], ['wait', 600],
        ['click', SEL_BTN('All')], ['wait', 300], ['click', `${SELECTOR} button:has-text("Apply to")`], ['wait', 2500],
        ['click', '[data-wmap-view="insights"]'], ['wait', 1500], ['click', tab('Distributions')], ['wait', 1200], ['scrollIntoView', card('Test value distribution'), 70], PARK,
      ],
      checks: [isVisible(`${card('Test value distribution')} label:has-text("Limits:") button`, 'the Limits choice is showing')],
      shots: [{ name: 'limits-choice', clip: cardClip('Test value distribution'), callouts: [[`${card('Test value distribution')} label:has-text("Limits:") button`, { pad: 2 }]] }],
    },
    {
      id: '29-no-limits',
      title: 'SWEEP-LOT-06: tests without limits are drawn muted and dashed on their own range',
      steps: [
        ['click', '#reset-btn'], ['wait', 800], ['loadFile', SWEEP], ['waitForWafers'],
        ['click', '[data-wmap-view="insights"]'], ['wait', 1500], ['click', tab('Distributions')], ['wait', 1500], ['scrollIntoView', card('Process capability'), 70], PARK,
      ],
      checks: [onCard('Process capability')],
      shots: [{ name: 'no-limits', clip: cardClip('Process capability') }],
    },
    ],
};
