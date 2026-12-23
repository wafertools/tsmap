/**
 * Lesson 05 — Insights: where yield is lost. Screenshots for docs/learn/05-insights-yield.md.
 *
 * The sample lot's Insights view: the Maps | Insights switch and the tabs, then the Overview's sections (Yield: yield
 * and bins by wafer; Bins: the pareto; Tests: pass rate; Where: rings, then quadrants and sites under More charts; Why:
 * What divides yield; PAT at the foot), a chart's Expand and Chart actions menu, and Group by. Distributions and
 * the Data tables are lesson 06; Correlation and My charts have their own lessons. Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';

const PARK = ['hover', '#toolbar-title'];
// The pass rate card keeps one title per judging ("Parametric pass rate · …", "Functional test pass rate"), and a Worth a look
// card of a failing test can carry "pass rate" too, so it is matched by its start.
const PASS_RATE = ':is([data-wmap-chart-title^="Parametric pass rate"], [data-wmap-chart-title^="Functional test pass rate"])';
const card = (title) => (title === 'pass rate' ? `[data-wmap-chart-card]${PASS_RATE}` : `[data-wmap-chart-card][data-wmap-chart-title*="${title}"]`);
const tab = (name) => `button:text-is("${name}")`;
const within = (title, sel) => `${card(title)} ${sel}`;
const radio = (title, label) => `${card(title)} label:has-text("${label}")`;
// A card whose title is exactly `title`: 'Ring yield' is also the start of 'Ring yield by wafer'.
const exact = (title) => `[data-wmap-chart-card][data-wmap-chart-title="${title}"]`;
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
const MENU = '[role="menu"], [role="listbox"]';
const SECTION = (id) => `[data-wmap-overview-section="${id}"]`;
const SENTENCE = (id) => `[data-wmap-overview-sentence="${id}"]`;

export const scenario = {
  session: '05',
  title: 'Insights: where yield is lost',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-open-insights',
      title: 'Insights on the sample lot: the switch, the tabs and the headline tiles',
      steps: [['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'], ['click', '[data-wmap-view="insights"]'], ['wait', 1500], PARK],
      checks: [onCard('Yield by wafer')],
      shots: [
        { name: 'insights-overview', clip: { rect: { x: 0, y: 50, width: 1280, height: 770 } } },
        {
          name: 'switch-and-tabs',
          clip: { rect: { x: 0, y: 36, width: 1280, height: 160 } },
          callouts: [['[data-wmap-view-switch]', { badge: 1, pad: 2 }], [tab('Overview'), { badge: 2, pad: 4 }]],
        },
      ],
    },
    {
      id: '01b-section',
      title: 'Each section opens with one sentence: here, what Where holds, with its importance',
      steps: [['scrollIntoView', SECTION('where'), 70], PARK],
      checks: [isVisible(SENTENCE('where'))],
      shots: [{ name: 'section-sentence', clip: { target: `${SECTION('where')} h3`, through: SENTENCE('where'), pad: 10 }, callouts: [[SENTENCE('where'), { pad: 2 }]] }],
    },
    {
      id: '02-yield-by-wafer',
      title: 'Yield by wafer, sorted by wafer or by yield',
      steps: [['scrollIntoView', card('Yield by wafer'), 70], PARK],
      checks: [radioOn('Yield by wafer', 'Sort: wafer')],
      shots: [{ name: 'yield-by-wafer', clip: cardClip('Yield by wafer'), callouts: [[radio('Yield by wafer', 'Sort: yield'), { pad: 2 }]] }],
    },
    {
      id: '03-sort-yield',
      title: 'Sort: yield puts the weakest wafers first',
      steps: [['click', radio('Yield by wafer', 'Sort: yield')], ['wait', 500], PARK],
      checks: [radioOn('Yield by wafer', 'Sort: yield')],
      shots: [{ name: 'yield-sorted', clip: cardClip('Yield by wafer') }],
    },
    {
      id: '03b-bins-by-wafer',
      title: 'Bins by wafer: each wafer\'s dies by bin, as a share',
      steps: [['click', radio('Yield by wafer', 'Sort: wafer')], ['scrollIntoView', card('Bins by wafer'), 70], PARK],
      checks: [onCard('Bins by wafer')],
      shots: [{ name: 'bins-by-wafer', clip: cardClip('Bins by wafer') }],
    },
    {
      id: '04-pareto',
      title: 'Hard bin pareto, with Hard bins and Soft bins',
      steps: [['scrollIntoView', card('bin pareto'), 70], PARK],
      checks: [radioOn('bin pareto', 'Hard bins')],
      shots: [{ name: 'bin-pareto', clip: cardClip('bin pareto'), callouts: [[radio('bin pareto', 'Soft bins'), { pad: 2 }]] }],
    },
    {
      id: '05-pareto-soft',
      title: 'Soft bins',
      steps: [['click', radio('bin pareto', 'Soft bins')], ['wait', 500], PARK],
      checks: [radioOn('bin pareto', 'Soft bins')],
      shots: [{ name: 'bin-pareto-soft', clip: cardClip('bin pareto') }],
    },
    {
      id: '06-pass-rate',
      title: 'Parametric pass rate, judged by Test limits, Tester flag or Functional',
      steps: [['click', radio('bin pareto', 'Hard bins')], ['scrollIntoView', card('pass rate'), 40], PARK],
      checks: [onCard('pass rate')],
      shots: [{
        name: 'pass-rate',
        clip: cardClip('pass rate'),
        callouts: [[`${card('pass rate')} [role="radiogroup"]`, { pad: 2 }]],
      }],
    },
    {
      id: '07-pass-rate-flag',
      title: 'Tester flag judges by the tester\'s own pass/fail flag',
      steps: [['click', radio('pass rate', 'Tester flag')], ['wait', 500], PARK],
      shots: [{ name: 'pass-rate-flag', clip: cardClip('pass rate') }],
    },
    {
      id: '08-pass-rate-functional',
      title: 'Functional judges the functional tests',
      steps: [['click', radio('pass rate', 'Functional')], ['wait', 500], PARK],
      shots: [{ name: 'pass-rate-functional', clip: cardClip('pass rate') }],
    },
    {
      id: '08c-ring-by-wafer',
      title: 'Ring yield by wafer: each ring on each wafer as a colour, with a Heatmap | Diagram choice',
      steps: [['scrollIntoView', exact('Ring yield by wafer'), 70], PARK],
      checks: [onCard('Ring yield by wafer')],
      shots: [{ name: 'ring-yield-by-wafer', clip: { target: exact('Ring yield by wafer'), pad: 8 }, callouts: [[radio('Ring yield by wafer', 'Diagram'), { pad: 2 }]] }],
    },
    {
      id: '08d-ring-diagram',
      title: 'Diagram draws the same rings pooled over every wafer, each region labelled with its yield',
      steps: [['click', radio('Ring yield by wafer', 'Diagram')], ['wait', 600], PARK],
      checks: [radioOn('Ring yield', 'Diagram')],
      shots: [{ name: 'ring-yield', clip: { target: exact('Ring yield'), pad: 8 } }],
    },
    {
      id: '08e-quadrant-by-wafer',
      title: 'More charts opens the other region charts: quadrant yield by wafer first',
      steps: [['click', '[data-wmap-overview-more="where"]'], ['wait', 600], ['scrollIntoView', exact('Quadrant yield by wafer'), 70], PARK],
      checks: [onCard('Quadrant yield by wafer')],
      shots: [{ name: 'quadrant-yield-by-wafer', clip: { target: exact('Quadrant yield by wafer'), pad: 8 } }],
    },
    {
      id: '08f-quadrant-diagram',
      title: 'Quadrant diagram: each quadrant pooled over every wafer, labelled with its yield',
      steps: [['click', radio('Quadrant yield by wafer', 'Diagram')], ['wait', 600], PARK],
      checks: [radioOn('Quadrant yield', 'Diagram')],
      shots: [{ name: 'quadrant-yield', clip: { target: exact('Quadrant yield'), pad: 8 } }],
    },
    {
      id: '08g-yield-by-site',
      title: 'Yield by site: the yield of each test site over every wafer, when a lot was tested on more than one',
      steps: [['scrollIntoView', exact('Yield by site'), 70], PARK],
      checks: [onCard('Yield by site')],
      shots: [{ name: 'yield-by-site', clip: { target: exact('Yield by site'), pad: 8 } }],
    },
    {
      id: '14-chart-actions',
      title: 'A card\'s ⋯ menu: Save as PNG, Save data as CSV, Copy data, Edit as chart and About this chart',
      steps: [['scrollIntoView', card('Yield by wafer'), 70], ['click', `${card('Yield by wafer')} button[aria-label="Chart actions"]`], ['wait', 300]],
      checks: [isVisible(MENU, 'the Chart actions menu is open')],
      shots: [{ name: 'chart-actions', clip: { target: MENU, pad: 90 }, callouts: [[`${card('Yield by wafer')} button[aria-label="Chart actions"]`, { pad: 2 }]] }],
    },
    {
      id: '15-about',
      title: 'About this chart adds one line saying what the chart shows',
      steps: [['click', `${MENU} >> text=About this chart`], ['wait', 400], PARK],
      shots: [{ name: 'about-chart', clip: cardClip('Yield by wafer', { maxHeight: 330 }) }],
    },
    {
      id: '16-expand',
      title: 'Expand opens one chart large',
      steps: [['click', `${card('Yield by wafer')} button[aria-label="Expand"]`], ['wait', 1000]],
      checks: [isVisible('[role="dialog"]', 'the chart is open in its own window')],
      shots: [{ name: 'expanded-chart', clip: { target: '[role="dialog"]', pad: 8 } }],
    },
    {
      id: '09-what-divides-yield',
      title: 'What divides yield ranks the wafer fields by how clearly their groups differ',
      // A narrower window wraps the card's wide table, so it reads larger on the slide.
      steps: [['press', 'Escape'], ['wait', 500], ['click', radio('pass rate', 'Test limits')], ['setViewport', 880, 820], ['scrollIntoView', card('What divides yield'), 70], PARK],
      checks: [onCard('What divides yield')],
      shots: [{ name: 'what-divides-yield', clip: cardClip('What divides yield') }],
    },
    {
      id: '10-pat',
      title: 'Part average testing: dies that pass every limit but sit far from their wafer\'s distribution',
      steps: [['setViewport', 1280, 820], ['click', 'button:has-text("Part average testing")'], ['wait', 800], top(card('Part average testing')), ['scrollTop', '#map-container', 99999], PARK],
      checks: [onCard('Part average testing')],
      shots: [{ name: 'pat-card', clip: cardClip('Part average testing', { maxWidth: 700 }), callouts: [[`${card('Part average testing')} button:has-text("Map the verdicts")`, { pad: 2 }]] }],
    },
    {
      id: '11-map-the-verdicts',
      title: 'Map the verdicts goes back to the maps in PAT verdict mode',
      steps: [['click', `${card('Part average testing')} button:has-text("Map the verdicts")`], ['wait', 1500], PARK],
      checks: [hasText('[data-wmap-gallery-legend]', 'PAT')],
      shots: [{ name: 'pat-map', clip: { rect: { x: 0, y: 50, width: 1280, height: 560 } } }],
    },
    {
      id: '12-group-by-menu',
      title: 'Back in Insights, Group by lists the wafer fields that vary',
      steps: [['click', '[data-wmap-view="insights"]'], ['wait', 1200], ['click', groupBy], ['wait', 300]],
      checks: [isVisible('[role="option"]:has-text("Split")', 'Split is offered by Group by')],
      shots: [],
    },
    {
      id: '13-grouped',
      title: 'Grouped by Split: yield and the bin pareto draw a bar per group',
      steps: [['click', '[role="option"]:has-text("Split")'], ['wait', 1000], ['scrollIntoView', card('Yield by split'), 70], PARK],
      checks: [onCard('Yield by split')],
      shots: [{ name: 'grouped-overview', clip: { rect: { x: 0, y: 50, width: 1280, height: 770 } } }],
    },
    {
      id: '13b-grouped-nested',
      title: 'Yield by split offers each split with its wafers inside it',
      steps: [['scrollIntoView', card('Yield by split'), 70], ['click', radio('Yield by split', ', then wafer')], ['wait', 600], PARK],
      checks: [radioOn('Yield by split', ', then wafer')],
      shots: [{ name: 'yield-nested', clip: cardClip('Yield by split') }],
    },
    {
      id: '13c-bin-mix',
      title: 'The bin pareto offers Bin mix: a bar per split, split into its bins',
      steps: [['click', radio('Hard bin', 'Bin mix')], ['wait', 600], PARK],
      checks: [radioOn('Hard bin', 'Bin mix')],
      shots: [{ name: 'bin-mix', clip: cardClip('Hard bin') }],
    },
    {
      id: '13d-pass-rate-grid',
      title: 'Pass rate by test offers a grid of test by split',
      steps: [['scrollIntoView', card('pass rate'), 70], ['click', radio('pass rate', 'Grid')], ['wait', 600], PARK],
      checks: [radioOn('pass rate', 'Grid')],
      shots: [{ name: 'pass-rate-grid', clip: cardClip('pass rate') }],
    },
    {
      id: '13e-group-by-more-fields',
      title: 'Group by offers every wafer field that varies: temperature, tester, program, burn-in time',
      steps: [['scrollTop', '#map-container', 0], ['click', groupBy], ['wait', 400], PARK],
      checks: [isVisible('[role="option"]:has-text("Temperature")', 'Temperature is offered by Group by')],
      shots: [{ name: 'group-by-fields', clip: { rect: { x: 480, y: 40, width: 420, height: 520 } } }],
    },
    ],
};
