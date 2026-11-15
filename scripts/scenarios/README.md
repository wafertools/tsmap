# Writing and extending investigation scenarios

A scenario (e.g. `edge-corner-lot.mjs`) drives the real tsmap web build through a
sequence of **beats**, each asserting real state before moving to the next.
Run one with `scripts/run-scenario.mjs` (`npm run demo:test`; `HEADED=1
CHROME_PATH=/usr/bin/google-chrome npm run demo:test` to watch it happen in a
real browser window).

## Authoring workflow: prose first, `.mjs` generated

Each scenario has two files: `<name>.md` (plain prose — "select this, click
this…", written by hand) and `<name>.mjs` (the executable step/check
translation — generated, not hand-edited). The `.md` is the source of truth
for *intent*; the `.mjs` is a build artifact.

To create or change a demo: write or edit the `.md` describing what should
happen, then ask Claude to generate/regenerate the matching `.mjs` from it.
This isn't a mechanical text-to-code conversion — a plain parser can't tell
you that clicking column 0 of "Process capability" actually lands on
`fmax_MHz`, only running it against the real app can. Every beat in
`edge-corner-lot.mjs` was built exactly that way: read the prose intent, find or
build the right step, verify it against a live build, only then write it
down. Expect the same the next time — a `.md` → `.mjs` pass means re-running
and re-checking against the app, not just re-reading the markdown.

Multiple demos are meant to coexist — `scripts/scenarios/*.md`/`*.mjs` pairs,
one per story, not one file everything gets crammed into. `edge-corner-lot.md` is
the worked template for the prose style; match its shape (numbered beats,
what to select/click, what should become visible) for a new one.

## Shape of a scenario

```js
export const scenario = {
  name: 'edge-corner-lot',
  viewport: { width: 1600, height: 1000 },
  async preflight() { /* fast, browser-free sanity check — optional */ },
  beats: [ /* see below */ ],
};
```

## Shape of a beat

```js
{
  id: '05-splits-and-group-by',           // shows up in the run's log
  title: 'Load the corner splits…',       // human-readable, printed too
  steps: [ /* step arrays — see catalog below */ ],
  checks: [ /* optional — see below */ ],
  shot: 'demo-05-grouped-by-split',       // optional — screenshot filename, no extension
}
```

`steps` run in order via `scripts/lib/steps.mjs`'s `runSetup`, in **strict**
mode: any step that would normally no-op silently instead throws, and the
run stops at the first failure rather than limping into the next beat with
undefined app state.

**`checks` are optional.** A beat that's purely there to show something —
open a panel, switch a tab, take a screenshot — doesn't need any. A `get`/
`expect`/`describe` triple only earns its place when there's a real value
worth asserting on:

```js
checks: [
  {
    name: 'group-by-select-is-on-split',
    get: (page) => page.$eval('[data-wmap-select="group-by"]', (el) => el.querySelector('span')?.textContent),
    expect: (text) => text?.startsWith('Split') ?? false,
    describe: 'the Group by picker is set to Split',
  },
],
```

`get` can do more than read — it's an async function passed the live
`page`, so it can click, hover, or open a submenu to *find* the value worth
checking (see `07-drill-to-ss-wafer-on-fmax` in `edge-corner-lot.mjs` for an
example that opens a dropdown, reads it, then closes it again).

## Step catalog (`scripts/lib/steps.mjs`)

Every step is `[name, ...args]`. Full detail is in each case's own comment
in `steps.mjs` — this is the index to browse, not the whole story.

**Loading data**
| Step | Args | Does |
|---|---|---|
| `loadFile` | `path` | Drop one file (DataTransfer simulation) |
| `loadFiles` | `[path, …]` | Drop several files at once — triggers the rename overlay |
| `addFiles` | `path` | Click "Add files", pick via native file chooser |
| `filterFiles` | `path \| [path, …]` | Click "Filter files…", pick files |
| `waitForFilterScan` | — | Wait for the file-triage table to finish scanning |
| `waitForWafers` | — | Wait for a wafer canvas to appear |
| `waitForOverlay` | `selector?` | Wait for a named overlay (default: test selector) |
| `dismissSelector` | — | Test selector: Select all → Import |
| `dismissSelectorThenRename` | — | Same, but expects the rename overlay next |
| `dismissSelectorSelectNone` | — | Test selector: Select none → Import (bin data only) |
| `click` | `#rename-confirm` | *(the rename overlay's own confirm button)* |

**wmap toolbar / canvas**
| Step | Args | Does |
|---|---|---|
| `hoverMap` | `containerSel?` | Hover the map canvas (pins the hover-to-reveal toolbar) |
| `hoverMapCard` | `idx` | Hover the Nth gallery card's canvas |
| `clickToolbarBtn` | `ariaLabel` | Click a wmap toolbar button by aria-label |
| `openWmapDropdown` | `ariaLabel, highlightItem?` | Open a toolbar dropdown (e.g. "Plot mode") and leave it open |
| `selectWmapMode` | `label` | Pick an item from the Plot mode dropdown |
| `openSummaryPanel` | `containerSel?` | Open the Summary/Findings panel |
| `clickFindingByText` | `textFragment, containerSel?` | Click a specific finding row |

**Insights**
| Step | Args | Does |
|---|---|---|
| `openInsights` | — | Click the Insights side of the Maps | Insights switch, `[data-wmap-view="insights"]` |
| `selectInsightsTab` | `label` | Switch Overview / Distributions / Correlation |
| `expandChartByTitle` | `titlePrefix` | Click a chart card's Expand button |
| `setInsightsGroupBy` | `label` | Set the "Group by:" select |
| `clickChartRowByTitle` | `titlePrefix, rowIdx` | Click a row inside a row-based chart (yield bars, boxplot groups) |
| `clickChartColumnByTitle` | `title, colIdx, numCols` | Click a column inside a column-based chart (Process capability) — uses the `data-wmap-chart-card`/`title` hooks directly, prefer this pattern for new steps over the heading-text walk the two above still use |

**Splits**
| Step | Args | Does |
|---|---|---|
| `openSplitsDialog` | — | Open Lot ▾ → Splits… |
| `closeSplitsDialog` | — | Click Apply (Cancel when nothing changed) |
| `loadSplitsFile` | `path` | Load a splits CSV via the dialog's file picker |

**Generic (use these before reaching for a new switch case)**
| Step | Args | Does |
|---|---|---|
| `click` | `selector`, optional `[x, y]` | Playwright-native click on any CSS selector; with `[x, y]`, at that point of its box (fractions 0 to 1) |
| `clickButtonByText` | `containerSelector, text` | Click a `<button>` inside a container, matched on exact text — for dialogs with no id/aria-label on their buttons |
| `fillInput` | `selector, value` | Type into a text input (e.g. the file-filter search box) |
| `selectOption` | `selector, label` | Pick an option of a native `<select>` by its label |
| `press` | `key` | A key press on whatever has focus (e.g. `Escape` to close a menu) |
| `hover` | `selector` | Hover an element; also parks the pointer where it opens no tooltip |
| `selectWmapMenuItem` | `ariaLabel, itemLabel` | Pick an item from any wmap toolbar dropdown (e.g. `Columns`) |
| `wait` | `ms` | Fixed pause (prefer a real completion signal when one exists) |
| `scroll` | `x, y` | `window.scrollTo` |
| `drag` | `selector, [x1, y1], [x2, y2]` | Press, move and release between two points of an element, given as fractions (0 to 1) of its box |
| `chooseFile` | `buttonSelector, filePath` | Click a button that opens a file picker and give the picker a file |
| `rightClick` | `selector, [x, y]?` | Right-click an element, at a point given as fractions (0 to 1) of its box (centre by default) |
| `scrollTop` | `selector, y = 0` | Set one element's own scroll position, e.g. `#map-container` back to the top |
| `scrollIntoView` | `selector` | Scroll the element's nearest scrolling ancestor (the Summary panel, say) until it is at the top; the page does not move |
| `setViewport` | `width, height` | Resize the page, for a wide card shot at a narrower layout; set it back in a later step |

**Callouts (annotation drawn at capture time)**
| Step | Args | Does |
|---|---|---|
| `callout` | `selector, { badge?, badgeAt?, pad?, nth?, closest? }` | Outline an element, optionally with a numbered badge, for the next screenshot. Throws when the selector matches nothing, matches several without `nth`, or is hidden |
| `clearCallouts` | — | Remove every callout |

Callouts overlay the page without changing it, so they are allowed in strict scenario runs. The
lesson screenshot runner (`scripts/lesson-shots.mjs`) draws a shot's callouts, captures, and
clears them; see `docs/learn/README.md`.

**Cosmetic (screenshot-capture only — throw if used with `allowCosmetic: false`, which the scenario runner always sets)**
`showCursorOn`, `hideCursor`, `shrinkPanelToContent`, `shrinkModalToContent` — these exist for `capture-screenshots.mjs`'s docs-image crops and deliberately can't be used in a scenario, since they'd misrepresent real app behaviour.

## Opening and closing Insights

Insights is the **Maps | Insights** switch at the far right of the toolbar row: two tabs,
`[data-wmap-view="maps"]` and `[data-wmap-view="insights"]`, with `aria-selected` saying which is
showing. Click the one you want (`['click', '[data-wmap-view="insights"]']`); clicking the one already
selected does nothing, so the same step is safe to repeat.

## When there's no step for what you want to click

1. Check whether it already carries a `data-wmap-*` hook, an `aria-label`,
   or an `id` — if so, `click`/`clickButtonByText`/`fillInput` probably
   already cover it.
2. If it's a canvas (a chart, the wafer map itself), you need pixel
   coordinates. Look for the panel's own row/column layout constants in
   wmap's source (e.g. `chartShell.ts`'s `PADDING`, `barPanel.ts`'s
   `ROW_HEIGHT`/`ROW_GAP`) rather than guessing — `clickChartRowByTitle` and
   `clickChartColumnByTitle` are the two existing patterns to copy.
3. Add a new `case` to `scripts/lib/steps.mjs`'s `runStep` switch. Always
   throw on a miss — a silent no-op there produces a screenshot of the
   wrong state under the right filename, which is exactly how six wrong
   guide images shipped once (see the file's own header).
4. Verify empirically before trusting it: a small standalone script against
   the harness (`startServer` + `launchBrowser` + `newCapturePage`) that
   drives just the new step and dumps whatever DOM state you're curious
   about is much faster than guessing from source alone — that's how every
   beat in `edge-corner-lot.mjs` was actually built, including finding that
   Distributions' test-sync mechanism existed at all.
