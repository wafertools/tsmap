/**
 * Lesson 13 — Presentations. Screenshots for docs/learn/13-presentations.md.
 *
 * The Presentation… dialog on the sample lot: the toolbar button, the ready-made presentations in the picker, the title it
 * takes, the list of sections and their charts, the three ways to make the presentation (Present, Save as HTML…,
 * Save as PowerPoint…), saving a choice under your own name, and Add to report in an Insights chart's menu. Present and
 * the two saves open a window or write a file, so they are shown by their buttons only. Run by scripts/lesson-shots.mjs.
 */

import { isVisible, hasText } from '../lib/checks.mjs';

const DIALOG = '[role="dialog"]';
const MENU = '[role="menu"], [role="listbox"]';
const full = { rect: { x: 0, y: 0, width: 1280, height: 820 } };
const sections = '[role="group"][aria-label="Sections and their charts"]';
const dialogBtn = (t) => `${DIALOG} button:has-text("${t}")`;

const REPORTS_BTN = '[data-wmap-export-button]';
const PRESENTATION = '[role="menuitem"]:has-text("Presentation…")';

export const scenario = {
  session: '13',
  title: 'Presentations',
  theme: 'github-light',
  viewport: { width: 1280, height: 820 },
  deviceScaleFactor: 2,
  beats: [
    {
      id: '01-report-button',
      title: 'Presentation… in the Reports menu opens the presentation dialog',
      steps: [
        ['click', 'button:has-text("Load sample data")'], ['click', '[role="menuitem"]:has-text("Process corner lot"):visible'], ['waitForWafers'],
        ['click', REPORTS_BTN], ['wait', 300],
      ],
      checks: [isVisible(PRESENTATION, 'Presentation… is in the Reports menu')],
      shots: [{ name: 'report-button', clip: { rect: { x: 0, y: 0, width: 1280, height: 270 } }, callouts: [[PRESENTATION, { pad: 2 }]] }],
    },
    {
      id: '02-dialog',
      title: 'The dialog: a ready-made presentation, its title, and the list of sections',
      steps: [['click', PRESENTATION], ['wait', 900]],
      checks: [isVisible(DIALOG, 'the Presentation… dialog is open'), hasText(DIALOG, 'What stands out')],
      shots: [{ name: 'report-dialog', clip: full }],
    },
    {
      id: '03-picker',
      title: 'The picker lists the ready-made presentations',
      steps: [['click', `${DIALOG} button[aria-label^="Presentation:"]`], ['wait', 500]],
      checks: [isVisible(MENU, 'the list of presentations is open')],
      shots: [{ name: 'report-picker', clip: full }],
    },
    {
      id: '04-yield',
      title: 'Choosing Yield changes the sections and the title',
      steps: [['click', `${MENU} >> text=Yield`], ['wait', 700]],
      shots: [{ name: 'report-yield', clip: full }],
    },
    {
      id: '05-sections',
      title: 'Tick a section or a chart to include it; Select all and Select none; Move up and Move down',
      steps: [['click', dialogBtn('Select all')], ['wait', 500]],
      shots: [{
        name: 'report-sections',
        clip: full,
        callouts: [
          [dialogBtn('Select all'), { badge: 1, pad: 2 }],
          [dialogBtn('Select none'), { badge: 2, pad: 2 }],
        ],
      }],
    },
    {
      id: '06-outputs',
      title: 'Three ways to make it: Present, Save as HTML…, Save as PowerPoint…',
      steps: [['click', dialogBtn('Select none')], ['wait', 300]],
      checks: [isVisible(dialogBtn('Present'), 'Present is showing'), isVisible(dialogBtn('Save as PowerPoint…'), 'Save as PowerPoint… is showing')],
      shots: [{
        name: 'report-outputs',
        clip: full,
        callouts: [
          [dialogBtn('Present'), { badge: 1, pad: 2 }],
          [dialogBtn('Save as HTML…'), { badge: 2, pad: 2 }],
          [dialogBtn('Save as PowerPoint…'), { badge: 3, pad: 2 }],
        ],
      }],
    },
    {
      id: '07-save-as',
      title: 'Save as… keeps your choice under a name of your own',
      steps: [['click', dialogBtn('Save as…')], ['wait', 500]],
      checks: [isVisible(`${DIALOG} input[aria-label="Configuration name"]`, 'the name field is showing')],
      shots: [{ name: 'report-save-as', clip: full, callouts: [[dialogBtn('Save as…'), { pad: 2 }]] }],
    },
    {
      id: '08-add-to-report',
      title: 'A chart\'s menu has Add to report',
      steps: [
        ['press', 'Escape'], ['click', `${DIALOG} button:has-text("Close")`], ['wait', 400],
        ['click', '[data-wmap-view="insights"]'], ['wait', 1500],
        ['click', '[data-wmap-chart-card] button[aria-label="Chart actions"] >> nth=0'], ['wait', 500],
      ],
      checks: [isVisible(`${MENU} >> text=Add to report`, 'Add to report is in the chart menu')],
      shots: [{ name: 'add-to-report', clip: full }],
    },
  ],
};
