declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;

import { keepTests } from './columns';
import { buildWaferMap, isYieldEligibleDie } from '@wafertools/wafermap';
import type { WaferMapResult, BinDef, BinColors } from '@wafertools/wafermap';
import type { WaferViewOptions, WaferMapController, GalleryController } from '@wafertools/wafermap/render';
import { renderWaferMap, renderWaferGallery, wireTooltip, collectWarnings, severityOf, openWaferMapGuide, WMAP_VERSION, WMAP_BUILD_TIME, chartSection } from '@wafertools/wafermap/render';
import { analyzeWaferMap, analyzeWaferLotAsync, setReportOpener } from '@wafertools/wafermap/stats';
import type { StatsSummary } from '@wafertools/wafermap/stats';
import { createPlatform, isTauri, canPickWebFilesByPurpose, pickWebFilesByPurpose, lastParseDecodeMs, SAMPLE_LOTS } from './platform';
import type { FileHandle, StdfTestNames, ScanResult, CliStartupArgs, FolderScan, SampleLot } from './platform';
import { basename, rustToLocal, derivedNoneBuilt, definitionsAnchorOf, definitionsAnchorMismatch, toWmapTestDefs, toWmapDerivedTests, unionTestDefs, unionBinInfo, autoPlotMode, applyTestSelection, applyTestOverrides, diffTestOverride, makeWaferSource, toWmapWaferMeta, wcrGeometryFrom, wmapAttributes, errMsg, deriveFileName, isUrlImportFormat, effectiveFileExtension, isAtdfExt, shouldMountProgressively, shouldAnalyseInWorker, DATA_PICKER_EXTENSIONS } from './lib';
import { showMappingOverlay } from './mappingUI';
import { showRenameOverlay, showAppendConfirm } from './multiFileUI';
import { showTestSelectorOverlay, formatTestListCsv, parseTestListFile } from './testSelectorUI';
import type { TestListEntry, DerivedSelection } from './testSelectorUI';
import type { FileWaferEntry } from './multiFileUI';
import type { PassBinCollision, TestDefCollision, DefinitionsAnchor, OverrideUnitNote } from './lib';
import { harmoniseTestUnits, type UnitConversion } from './units';
import type { FileDefs, ParsedFile, WaferData, TestDef, TestOverride, WaferSource } from './types';
import { attachTooltip, upgradeTitleTooltips } from './tooltip';
import { openAnchoredMenu, makeMenuRow, appendMenuHeading } from './anchoredMenu';
import { initTheme, getTheme } from './theme';
import { showThemeDialog, themeLabel } from './themeUI';
import { openModal } from './modal';
import { showSplitsModal } from './splitsUI';
import { getEdgeExclusionMm, getWaferDiameterMm, normalizeWaferGeometry, resolveCliGeometry, setWaferGeometry } from './waferGeometry';
import { parseBinDefsFile, applyBinDefOverrides, parseHexColor } from './binDefs';
import { buildBinRows, mixedPassBins, effectivePass, countYield, applyPassEntries } from './binEditor';
import { showBinEditor } from './binEditorUI';
import { binCounts } from './columns';
import { loadMapPrefs, saveMapPrefs } from './mapPrefs';
import { loadSavedPlots, savePlots, importPlotsText, loadInsightsFilter, saveInsightsFilter, loadSavedFilters, saveSavedFilters } from './plotPrefs';
import { openReportDialog } from './reportDialogUI';
import { currentConfig, loadReportConfigs, saveReportConfigs, toggleChart, withConfig, withSectionOn } from './reportConfigs';
import type { BinDefEntry } from './binDefs';
import type { WaferGeometry } from './waferGeometry';
import { showWaferGeometryDialog } from './waferGeometryUI';
import { getReticle, normalizeReticle, setReticle, toWmapReticleConfig, type ReticleSettings } from './reticle';
import { showReticleDialog } from './reticleUI';
import { getValueFilter, setValueFilter, VALUE_FILTER_LABEL } from './valueFilter';
import { showValueFilterDialog } from './valueFilterUI';
import { getRetestPolicy, normalizeRetestPolicy, setRetestPolicy, RETEST_POLICY_LABEL } from './retestPolicy';
import { showRetestPolicyDialog } from './retestPolicyUI';
import { showSetupFileDialog } from './setupFileUI';
import { showSettingsFilesDialog } from './settingsFilesUI';
import { parseSetupFile, describeSetup, type SetupSettings } from './setupFile';
import type { InferredDiameterHint } from './waferGeometryUI';
import { openFileFilterDialog, pickedFromHandle, pickedFromWebFile, materializePicked, type PickedFile } from './fileFilterUI';
import { showFileAssociationsModal } from './fileAssociationsUI';
import { showDefinitionsTemplatesDialog } from './definitionsTemplatesUI';
import { waferLabels, splitsFingerprint, legacySplitsFingerprint, parseSplitsCsv, splitAssignments, restoreSplitAssignments, splitRowsToAssignments, type SplitRow } from './splits';
import { getRecentFiles, addRecentFiles, removeRecentFile, formatRecentTime } from './recentFiles';
import { getRecentDefinitions, addRecentDefinition, recentDefinitionKey, describeAge, type DefinitionKind } from './recentDefinitions';
import { storageKey } from './storageKeys';
import { showResetSettingsDialog } from './resetSettingsUI';
import { isShortcutsKey, showShortcutsDialog } from './shortcutsUI';
import { adoptSavedPinnedTests, restoreAndWatchPinnedTests } from './pinnedTestsPrefs';
import { rememberSelection } from './testSelectionMemory';
import { analyseLotInWorker, type LotProgress } from './lotWorker';
import { initPwa } from './pwa';
import { checkForUpdate, startupCheckEnabled, setStartupCheckEnabled, type UpdateCheckOptions } from './updateCheck';
import { TSMAP_GUIDE_HTML } from './guideExtension';
import { UnseenProblems } from './logBadge';
import { wireLogContextMenu } from './logContextMenu';
import { session } from './session';
import { runLoad, type LoadDeps, type LoadPhase, type SelectorResult } from './loadPipeline';

const platform = createPlatform();

// Passed to every renderWaferMap/renderWaferGallery call as
// `userGuideExtension`, and directly to `openWaferMapGuide` for the
// nothing-loaded case — the SAME object both places, so tsmap's Help menu
// shows identical combined content regardless of whether a map is currently
// rendered.
const guideExtension = { title: 'tsmap — User Guide', html: TSMAP_GUIDE_HTML };

// ── DOM refs ──────────────────────────────────────────────────────────────────

// Tells index.html's module-error handler that the module got far enough to
// run — after this point a window error is a runtime problem the log panel can
// report, not a failed module load, so the handler must stop retitling the
// window. (It used to retitle on ANY error, including the benign ResizeObserver
// notice fired by an ordinary window resize.)
(window as unknown as { __tsmapBooted?: boolean }).__tsmapBooted = true;

const container       = document.getElementById('map-container')!;
const dropZone        = document.getElementById('drop-zone')!;
const openBtn         = document.getElementById('open-btn')!;
const addBtn          = document.getElementById('add-btn') as HTMLButtonElement;
const lotBtn          = document.getElementById('lot-btn') as HTMLButtonElement;
const resetBtn        = document.getElementById('reset-btn') as HTMLButtonElement;
const helpBtn         = document.getElementById('help-btn') as HTMLButtonElement;
const preferencesBtn  = document.getElementById('preferences-btn') as HTMLButtonElement;
const fileLabel       = document.getElementById('file-label')!;
const logList         = document.getElementById('log-list')!;
const logToggle       = document.getElementById('log-toggle')!;
const logPanel        = document.getElementById('log-panel')!;

/**
 * Show/hide the whole "a lot is loaded" half of the toolbar — the Setup ▾
 * trigger, the Clear button, and the group separators that frame them.
 * The separators are toggled here rather than left permanently in the markup
 * because a divider with nothing on one side of it reads as a rendering bug;
 * they only earn their place once there's a second group to divide.
 */
function setToolbarGroupVisible(visible: boolean): void {
  const display = visible ? '' : 'none';
  lotBtn.style.display = display;
  resetBtn.style.display = display;
  for (const sep of document.querySelectorAll<HTMLElement>('#toolbar .tb-sep')) {
    sep.style.display = display;
  }
}

// ── State ─────────────────────────────────────────────────────────────────────



/**
 * Report files that disagree about what a test number means.
 *
 * wmap withholds these tests from every cross-wafer chart, report and map mode
 * and raises its own warning — but it only knows wafer indices. tsmap knows the
 * FILE NAMES, and "these two files disagree" is the difference between a message
 * someone can act on and one they can only be puzzled by. Logged at `error` so
 * the log panel opens itself: silently dropping tests would leave the user
 * hunting for a test that is simply gone.
 */
function logTestDefCollisions(collisions: TestDefCollision[]): void {
  session.testDefCollisions = collisions;
  if (collisions.length === 0) return;
  const withheld = collisions.filter(c => c.kind !== 'limits');
  const respec  = collisions.filter(c => c.kind === 'limits');
  // Every definition, not just the first pair — with three lots calling test
  // 1001 `leakage` (nA), `leakage_nA` (nA) and `vth_n_mV` (mV), naming two of
  // them describes the mildest disagreement and hides the one that matters.
  const describe = (c: TestDefCollision) =>
    `test ${c.testNumber}: ` + c.stated.map(v => `${v.fileName} says ${v.value}`).join('; ');
  for (const c of withheld) {
    log('error', `Incompatible test definitions — ${describe(c)}. A test number identifies a test `
      + 'within one test program, so these are different measurements sharing a number. '
      + `Test ${c.testNumber} is excluded from every chart, report and map mode that compares wafers; `
      + 'each wafer on its own is unaffected. Load these files separately to see it.');
  }
  for (const c of respec) {
    log('warn', `Different spec limits for the same test — ${describe(c)}. The values are still `
      + `comparable so distributions include test ${c.testNumber}, but capability (Cp/Cpk/Pp/Ppk), `
      + 'spec yield and the limit lines are withheld for it — there is no single spec to judge the '
      + 'combined population against.');
  }
}

/**
 * Report tests converted to the lot's unit because a file recorded them in a
 * different SI prefix (see units.ts). `info`: nothing was lost, but a value in
 * an export now reads in a unit that file did not write.
 */
function logUnitConversions(conversions: UnitConversion[]): void {
  const byFile = new Map<string, UnitConversion[]>();
  for (const c of conversions) byFile.set(c.fileName, [...(byFile.get(c.fileName) ?? []), c]);
  for (const [fileName, list] of byFile) {
    const tests = list.map(c => `test ${c.testNumber} (${c.from} → ${c.to})`).join(', ');
    log('info', `${fileName} records ${list.length === 1 ? 'a test' : `${list.length} tests`} in a different unit prefix `
      + `from the rest of the lot; its values and limits were converted to match: ${tests}.`);
  }
}

/**
 * Report test definitions (a definitions file or the test dialog) that state a
 * unit the data does not use — once per test, however many files it was applied to.
 */
function logOverrideUnitNotes(notes: OverrideUnitNote[]): void {
  const seen = new Set<string>();
  for (const n of notes) {
    const id = `${n.testNumber}|${n.overrideUnit}|${n.dataUnit}`;
    if (seen.has(id)) continue;
    seen.add(id);
    if (n.converted) {
      log('info', `The test definitions give test ${n.testNumber} in ${n.overrideUnit}, and the data records it in `
        + `${n.dataUnit}; its limits were converted to ${n.dataUnit}.`);
    } else {
      log('warn', `The test definitions give test ${n.testNumber} in ${n.overrideUnit}, but the data records it in `
        + `${n.dataUnit}. Its limits are applied as written, so check they are in ${n.dataUnit}: `
        + 'otherwise every die is judged against the wrong limits.');
    }
  }
}

/**
 * Report files that classify the same hard bin differently.
 *
 * Unlike a test-definition collision there is nothing to withhold — every die
 * has a bin and must be counted pass or fail — so each file's wafers are judged
 * by their own file's pass bins and this says so. The lot-wide yield is then a
 * pooling of two conventions, which is honest per wafer but worth knowing about
 * before quoting a lot number.
 */
function logPassBinCollisions(collisions: PassBinCollision[]): void {
  for (const c of collisions) {
    log('warn', `Hard bin ${c.bin} is a PASS bin in ${c.files[0]} but a FAIL bin in ${c.files[1]}. `
      + "Each file's wafers are counted using its own pass bins, so per-wafer yield is correct — "
      + 'but any yield over these files together combines two different pass/fail conventions.');
  }
}

/** This wafer's own file's defs, falling back to the union when a wafer has no
 *  provenance (a path that never stamped a source — the fallback is the old
 *  behaviour, not a new guess). */
function testDefsForWafer(w: WaferData): Record<string, TestDef> {
  return (w.source && session.defsBySource.get(w.source)?.testDefs) ?? session.testDefs;
}

/**
 * This wafer's own file's pass hard bins.
 *
 * A file that stated none inherits the lot-wide union (`session.passHbins`) —
 * absent is not an assertion of "only bin 1", and falling through to wmap's own
 * `[1]` default would silently reclassify every one of that file's dies. This is
 * the one place that rule lives; `unionBinInfo` (lib.ts) deliberately does not
 * duplicate it.
 */
function passBinsForWafer(w: WaferData): number[] | undefined {
  const own = w.source && session.defsBySource.get(w.source)?.passHbins;
  return own?.length ? own : session.passHbins;
}

/** `toWmapTestDefs` memoised per defs object — one conversion per FILE rather
 *  than per wafer, and the identical array reference for every wafer of the
 *  same file, which is what lets wmap's own per-source caches hit. Cleared on
 *  every load (`renderWafers`). */
const wmapDefsCache = new Map<Record<string, TestDef>, ReturnType<typeof toWmapTestDefs>>();
function wmapTestDefsForWafer(w: WaferData): ReturnType<typeof toWmapTestDefs> {
  const defs = testDefsForWafer(w);
  let converted = wmapDefsCache.get(defs);
  if (!converted) { converted = toWmapTestDefs(defs); wmapDefsCache.set(defs, converted); }
  return converted;
}
// From STDF/ATDF HBR/SBR — see ParsedFile.hbinDefs/sbinDefs/passHbins
// (types.ts). Undefined for formats with no HBR/SBR equivalent, or a file
// that had none; buildWaferMap call sites treat undefined the same as
// "nothing to pass," falling back to wmap's own default (bare bin numbers,
// passBins [1]).
// Derived tests: the rows of the loaded test-definitions file that carry an
// expression (see TestListEntry). Handed to every buildWaferMap call, which
// computes them per die; they then behave as ordinary tests everywhere.
// Which of them the user has selected — the rest stay defined (reopening the
// selector lists them) but are not computed.
/** Selector input: every defined derived test, and the selection to restore. */
const derivedForSelector = () => ({ tests: session.derivedTests, selected: [...session.derivedSelected] });
/** Adopt what the selector confirmed. */
function adoptDerived(d: DerivedSelection): void {
  // New definitions are set up on whichever lot is built next; the same ones
  // carried to another lot keep the lot they were set up on.
  const key = (t: TestListEntry[]) => JSON.stringify(t.map(e => [e.num, e.expression]));
  if (key(d.tests) !== key(session.derivedTests)) definitionsAnchor = null;
  session.derivedTests = d.tests;
  session.derivedSelected = new Set(d.selected);
}
/** Insights options for both mounts, so the map and the gallery offer the same tabs. */
const insightsOpts = () => ({
  enabled: true,
  // The My plots tab's own list, kept across loads and restarts (plotPrefs.ts). Export plots… goes through onSaveText.
  plots: loadSavedPlots(),
  onPlotsChange: savePlots,
  // The Insights filter, kept the same way (plotPrefs.ts): restored on every mount, on the next lot and after a restart.
  filter: loadInsightsFilter(),
  onFilterChange: saveInsightsFilter,
  // Filters saved under a name, kept the same way; Export… / Import… in the Filter window use the native dialogs.
  savedFilters: loadSavedFilters(),
  onSavedFiltersChange: saveSavedFilters,
  onPickFiltersFile: () => platform.pickTextFile('definitions', 'Select a filters file to import', ['json']).then(f => f?.content ?? null),
  onPickPlotsFile: () => platform.pickTextFile('definitions', 'Select a charts file to import', ['json']).then(f => f?.content ?? null),
  // Add to report / Remove from report on every Insights chart: changes the report configuration in use for this view
  // (reportConfigs.ts), the one Presentation… opens on.
  report: {
    has: (id: string) => currentConfig(loadReportConfigs(), reportScope()).charts.includes(id),
    toggle: (id: string, title: string) => {
      const state = loadReportConfigs();
      let config = toggleChart(currentConfig(state, reportScope()), id);
      const added = config.charts.includes(id);
      // A chart is in the report only with its section: adding one turns its section on.
      const section = chartSection(id, reportScope());
      const on = added ? withSectionOn(config, section) : { config, changed: false };
      config = on.config;
      saveReportConfigs(withConfig(state, config));
      log('info', `${added ? 'Added to' : 'Removed from'} the report (${config.name}): ${title}.${on.changed ? ' Its section is now in the report too.' : ''}`);
    },
  },
});
const reportActions = [{ label: 'Presentation…', run: () => openPresentation() }];
/** The report the view in front makes: a wafer report of one map, a lot report of a gallery. */
const reportScope = (): 'wafer' | 'lot' => (reportSource?.scope ?? (session.wafers.length === 1 ? 'wafer' : 'lot'));

// Tracks the most recently loaded STDF/ATDF files so "Tests…" can re-parse them.
// Whether the current test list came from the largest file only or all files —
// so "Tests…" can still offer to widen the scan if it wasn't already.


// ── App-wide state ────────────────────────────────────────────────────────────

// Set when the reader runs the test-value analysis from wmap's Findings section
// (wmap reports it through `onStatsSummaryChange`), and cleared on every new
// load. wmap decides by its own budget whether the analysis runs without asking;
// this only keeps a re-render of the same load (a theme change, a geometry edit)
// from dropping an analysis the reader asked for.
let testValuesRequested = false;
const analysisOptions = () => ({ enableTestValueAnalysis: testValuesRequested ? true : 'auto' as const });

// Whether wafer map/gallery titles, cards, and summary panels show a wafer's
// split as a " · <split>" suffix (toggled in the splits modal). On by default
// so assigning a split is immediately visible.
let showSplitSuffix = true;

// Wafer diameter and edge-exclusion band width in mm, passed to every
// buildWaferMap call as `waferConfig.diameter`/`waferConfig.edgeExclusion`.
// Unlike splits (per-wafer), these are single values applied uniformly to
// whatever's currently loaded — initialized once from localStorage at
// startup and updated in place by the Diameter & edge exclusion… dialog/CLI
// flags, rather than re-read from storage on every render (which would mean
// a localStorage.getItem per wafer inside buildLotStatsSummary's loop).
// edgeExclusionMm is only ever non-undefined when waferDiameterMm is also
// set — see waferGeometry.ts's normalizeWaferGeometry, the single place that
// enforces this (an absolute mm exclusion value is only meaningful relative
// to a confirmed diameter).
// Through the gate like every other writer: an exclusion with no diameter to apply it to is not used, whatever storage holds.
const startGeometry = normalizeWaferGeometry(getWaferDiameterMm(), getEdgeExclusionMm());
let waferDiameterMm: number | undefined = startGeometry.diameterMm;
let edgeExclusionMm: number | undefined = startGeometry.edgeExclusionMm;
// The stepper field (width/height in dies, optional corner die): `reticleConfig` on every buildWaferMap
// call, which draws the field grid and adds reticle-position findings. Unset means neither — nothing
// in a wafer file says how many dies make a field. See reticle.ts.
let reticle: ReticleSettings | undefined = getReticle();
// Which limit set a test value must lie inside to be used (`valueFilter` on every buildWaferMap call). Validity
// limits by default, which only affects tests that have them. Same cache invalidation as the reticle.
let valueFilterMode = getValueFilter();
// Which result counts for a die probed more than once (`retestPolicy` on every buildWaferMap call). Same cache
// invalidation as the reticle.
let retestPolicy = getRetestPolicy();

let cachedLotStats: NonNullable<Awaited<ReturnType<typeof buildLotStatsSummary>>> | null = null;
/** The maps the view in front shows, for Presentation…: one map, or the lot's. Null with nothing shown. */
let reportSource: { scope: 'wafer' | 'lot'; maps: Array<ReturnType<typeof buildWaferMap>> } | null = null;
// The wmap controller for the map currently rendered into the main `container`
// (full-window map/gallery view). Destroyed before the container is cleared so
// wmap's observers/listeners are disconnected deterministically. The modal drilldown owns its own controller separately.
let mainViewController: { destroy(): void; openUserGuide(): void; getBinColors(): BinColors } | null = null;
// The same controller by its kind, for a change of setting: the wafers in the view are replaced and the view (its colouring,
// open tab, order, columns, panel) stays as the reader left it.
let waferView: WaferMapController | null = null;
let galleryView: GalleryController | null = null;
/**
 * Resolver for the in-flight "gallery has settled" wait, or null when nothing is
 * waiting — see the progressive mount in `renderWaferView`.
 *
 * A progressive gallery mounts in ~10 ms and fills in over the following
 * seconds, so `renderWaferView` must not resolve at mount: its caller does
 * `loadPhase('rendering', …)` → `await renderWaferView(…)` → `endLoad(…)`, and
 * resolving early ended the load while 50 cards were still appearing.
 *
 * Released by `onItemsResolved`, and by `destroyMainView` so a superseded render
 * never leaves its caller awaiting a gallery that no longer exists.
 */
let releaseGallerySettle: (() => void) | null = null;

function settleGallery(): void {
  const release = releaseGallerySettle;
  releaseGallerySettle = null;
  release?.();
}

function destroyMainView() {
  settleGallery(); // whoever is awaiting this view will never hear from it now
  mainViewController?.destroy();
  mainViewController = null;
  waferView = null;
  galleryView = null;
  reportSource = null;
}
/** Invalidate the memoised lot-stats cache. Call whenever the loaded wafer set changes. */
function clearLotStatsCache() {
  cachedLotStats = null;
}

// ── Log panel ─────────────────────────────────────────────────────────────────

type LogLevel = 'info' | 'warn' | 'error';

function log(level: LogLevel, msg: string) {
  const time = new Date().toLocaleTimeString();
  const el = document.createElement('div');
  el.className = `log-entry log-${level}`;
  el.textContent = `${time}  ${msg}`;
  logList.appendChild(el);
  logList.scrollTop = logList.scrollHeight;
  unseenProblems.record(level, logPanel.classList.contains('open'));
  if (level === 'error') { logPanel.classList.add('open'); syncLogToggle(); }
  else renderLogToggle();
}

wireLogContextMenu(logPanel, logList);
const unseenProblems = new UnseenProblems();

function renderLogToggle(): void {
  if (logPanel.classList.contains('open')) unseenProblems.clear();
  const badges = unseenProblems.parts().map(({ level, glyph, text }) => {
    const badge = document.createElement('span');
    badge.className = `log-badge log-badge-${level}`;
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = `${glyph} `;
    badge.append(icon, text);
    return badge;
  });
  logToggle.replaceChildren(...badges, 'Log');
}

/**
 * Off by default. When on, `loadPhase`/`endLoad` write one line per phase
 * transition to the log panel with elapsed ms since the load started — enough
 * to see where a load's time actually goes (scan/parse/analyse/render) without
 * a bespoke harness, and cheap enough to leave running: a boolean check per
 * phase transition, which happens at most a few dozen times per load.
 */
let logTimings = localStorage.getItem(storageKey('tsmap:log-timings')) === 'true';

function toggleLogTimings(): void {
  logTimings = !logTimings;
  try { localStorage.setItem(storageKey('tsmap:log-timings'), String(logTimings)); } catch { /* unavailable — session-only */ }
  log('info', logTimings
    ? 'Load timings on (troubleshooting): a timing line is logged at each stage of a load. Include them in a bug report; switch off under Preferences when done.'
    : 'Load timings off');
}

/**
 * Runs `fn` and, when `logTimings` is on, logs its wall time under `label`. For
 * splitting a `loadPhase`'s single elapsed figure into its actual sub-steps —
 * e.g. the native-parse `invoke()` (Rust parse + serde + the Tauri IPC
 * transfer, opaque as one call from here) versus `rustToLocal`'s pure-JS
 * reconstruction into wmap's `Die[]` shape — without a bespoke harness.
 */
/** The decode's share of the parse just logged — the rest is the parse itself and the transfer. */
function logDecodeTime(): void {
  if (logTimings) log('info', `⏱     of which decode — ${lastParseDecodeMs().toFixed(0)} ms`);
}

async function logTimed<T>(label: string, fn: () => Promise<T> | T): Promise<T> {
  if (!logTimings) return await fn();
  const start = performance.now();
  const result = await fn();
  log('info', `⏱   ${label} — ${(performance.now() - start).toFixed(0)} ms`);
  return result;
}

/**
 * Surface any non-fatal parser advisories in the log.
 *
 * Severity picks the log level, the same way wmap's advisories do
 * (`WMAP_WARNING_LOG_LEVEL`) — a parser `'error'` means a number or plot built
 * from this file can mislead, which belongs at error level where it opens the
 * panel, not buried at warn with the informational ones. The code is shown
 * because it is the stable thing: it is what to search for, and what to quote in
 * a bug report.
 */
function logWarnings(parsed: ParsedFile) {
  for (const w of parsed.warnings ?? []) {
    log(w.severity === 'error' ? 'error' : 'warn',
        `${parsed.fileName} [${w.code}]: ${w.message}`);
  }
}

/** Reflect the log panel's open state on the toggle (aria). Tooltip text is a
 *  getter (logToggleTip) so it tracks the open state without a native title. */
function syncLogToggle() {
  logToggle.setAttribute('aria-expanded', String(logPanel.classList.contains('open')));
  renderLogToggle();
}
function logToggleTip(): string {
  return logPanel.classList.contains('open') ? 'Hide the log panel' : 'Show the log panel';
}
logToggle.addEventListener('click', () => {
  logPanel.classList.toggle('open');
  syncLogToggle();
});

log('info', `tsmap v${__APP_VERSION__} (${__BUILD_DATE__})`);

// ── Drop affordance ───────────────────────────────────────────────────────────
// Files can be dropped anywhere in the window, so while a drag is over it the
// whole window shows itself as the target (#drop-overlay, styled in index.html).
// The overlay never takes the pointer: the drop lands on the page as before.
const dropOverlay = document.createElement('div');
dropOverlay.id = 'drop-overlay';
dropOverlay.setAttribute('aria-hidden', 'true');
const dropTarget = document.createElement('div');
dropTarget.className = 'drop-target';
dropTarget.textContent = 'Drop files to open them';
const dropNote = document.createElement('span');
dropNote.textContent = `STDF, ATDF, CSV, JSON, Parquet, or a zip of them${isTauri ? ', or a folder' : ''}`;
dropTarget.appendChild(dropNote);
dropOverlay.appendChild(dropTarget);
document.body.appendChild(dropOverlay);

/** Clicking around the Open files button — not just the button — opens the picker.
 *  Forwarding via `openBtn.click()` rather than duplicating the open logic
 *  keeps this inside the synchronous user-gesture chain, which the web build's
 *  file input depends on (see the `#file-input` note further down). */
dropZone.addEventListener('click', (e) => {
  if (e.target === dropZone) openBtn.click();
});

let dragActiveTimer: number | undefined;
/** Show the window as the drop target while files are dragged over it. */
function setDragActive(on: boolean): void {
  window.clearTimeout(dragActiveTimer);
  if (on) {
    document.body.classList.add('drag-active');
    // dragover fires continuously while the pointer moves; a short idle timeout
    // is far more reliable than dragleave, which also fires every time the
    // cursor crosses a child element's boundary.
    dragActiveTimer = window.setTimeout(() => document.body.classList.remove('drag-active'), 200);
  } else {
    document.body.classList.remove('drag-active');
  }
}

// ── Platform intercepts ───────────────────────────────────────────────────────

// Route wmap HTML reports through the platform adapter on BOTH targets. Tauri
// needs it because window.open is blocked in WebKitGTK; web needs it because
// wmap's own fallback is a bare console.warn, so a blocked popup lost the
// report silently. This used to sit inside the isTauri block below, which left
// webPlatform.openReport unreachable — implemented, but nothing could call it.
setReportOpener((html: string) => platform.openReport(html));

if (isTauri) {
  // File drop
  import('@tauri-apps/api/event').then(({ listen }) => {
    // Tauri emits its own drag lifecycle rather than DOM drag events.
    listen('tauri://drag-enter', () => setDragActive(true)).catch(() => {});
    listen('tauri://drag-over',  () => setDragActive(true)).catch(() => {});
    listen('tauri://drag-leave', () => setDragActive(false)).catch(() => {});

    listen<{ paths: string[] }>('tauri://drag-drop', event => {
      setDragActive(false);
      const paths = event.payload.paths ?? [];
      if (paths.length === 0) return;
      void (async () => {
        // A dropped FOLDER is the natural "where?" gesture, and it used to be
        // silently broken: the directory path was wrapped as a FileHandle and
        // sent to the parser, which can only fail. Route it to the same scan
        // the empty state's "Scan a folder…" uses instead. This is also what
        // makes folder scanning reachable once data is loaded, where the empty
        // state is gone.
        const dirs: string[] = [];
        const filePaths: string[] = [];
        for (const p of paths) {
          if (platform.isDirectory && await platform.isDirectory(p)) dirs.push(p);
          else filePaths.push(p);
        }
        if (dirs.length > 0) {
          if (filePaths.length > 0) {
            log('info', `Dropped ${dirs.length} folder${dirs.length === 1 ? '' : 's'} and ${filePaths.length} file${filePaths.length === 1 ? '' : 's'} — scanning the folder${dirs.length === 1 ? '' : 's'}; drop the files on their own to load them directly.`);
          }
          await scanDroppedFolders(dirs);
          return;
        }
        const files: FileHandle[] = filePaths.map(p => ({
          name: basename(p),
          bytes: new Uint8Array(0),
          path: p,
        }));
        handleFiles(files, false);
      })();
    }).catch(e => log('warn', `File drop listener failed: ${e}`));

    // Files forwarded from a second `tsmap <files>` launch (see
    // src-tauri/src/lib.rs's single-instance callback, which focuses this
    // window and emits this event rather than deciding anything itself).
    // Nothing loaded yet → just open it. Otherwise never clobber in-progress
    // analysis silently: ask first, and if declined, open the new data in its
    // own independent window instead of discarding it.
    listen<CliStartupArgs>('cli-open-files', async event => {
      const args = event.payload;
      // Nothing loaded, or nothing to replace it with: a launch carrying only
      // settings (`--plots`, `--wafer-diameter`) applies to what is open. It
      // used to ask to "replace the currently loaded data with 0 files".
      if (session.wafers.length === 0 || args.files.length === 0) {
        applyCliArgs(args);
        return;
      }
      const n = args.files.length;
      const replace = await platform.confirm(
        `Replace the currently loaded data with ${n} file${n !== 1 ? 's' : ''} from the new tsmap launch?`
      );
      if (replace) {
        applyCliArgs(args);
      } else {
        platform.respawnNewInstance(args).catch(e => log('error', `Failed to open a new tsmap window: ${errMsg(e)}`));
      }
    }).catch(e => log('warn', `CLI file listener failed: ${e}`));
  });

  // Files/tests/splits resolved from this process's own CLI args/stdin at launch.
  platform.getStartupFiles().then(args => { if (args) applyCliArgs(args); });
} else {
  // Caller-supplied data URL (e.g. `?dataUrl=https://.../lot.json&dataFormat=json`)
  // — the web build's headless/programmatic counterpart to desktop's
  // `--url`/`--url-format`. No auth is sent; the URL must be
  // self-authenticating (e.g. a presigned link) since a web URL sitting in
  // browser history/logs isn't a secure channel for a separately-issued
  // secret. Consumed once at startup; the params are stripped from the URL
  // immediately after (success or failure) so a refresh doesn't silently
  // re-fetch — wasteful at best, broken outright if the URL was one-time.
  const startupParams = new URLSearchParams(window.location.search);
  const dataUrl = startupParams.get('dataUrl');
  const dataFormat = startupParams.get('dataFormat');
  if (dataUrl || dataFormat) {
    startupParams.delete('dataUrl');
    startupParams.delete('dataFormat');
    const rest = startupParams.toString();
    history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash);

    if (!dataUrl || !dataFormat) {
      log('error', 'dataUrl and dataFormat query params must both be given together');
    } else if (!isUrlImportFormat(dataFormat)) {
      log('error', `Unsupported dataFormat "${dataFormat}"`);
    } else {
      // Deferred to the `load` event rather than fired immediately: a
      // `fetch()` issued during the earliest tick of this top-level module's
      // own execution (still `document.readyState === 'interactive'`)
      // reproducibly never settled — neither the `.then` nor the `.catch`
      // ever ran, confirmed by direct logging around the call. The exact
      // same `fetch()`, issued any time after the page finished loading,
      // always resolved immediately and normally.
      const runFetch = () => {
        loadPhase('reading', `Fetching ${dataUrl}`);
        fetch(dataUrl)
          .then(async res => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const bytes = new Uint8Array(await res.arrayBuffer());
            // handleFiles() has its own re-entrancy guard (`if (busy) return`,
            // main.ts) — the `loadPhase` above set that flag for the fetch itself,
            // so it must be cleared before calling in, or handleFiles silently
            // no-ops (the fetch appears to succeed — bytes obtained — but
            // nothing after it ever happens: no parse, no error, no render).
            endLoad();
            handleFiles([{ name: deriveFileName(dataUrl, dataFormat), bytes }], false);
          })
          .catch(e => {
            // A CORS rejection surfaces to JS as an opaque network TypeError —
            // called out explicitly since it would otherwise look inscrutable
            // to whoever configured the caller's endpoint.
            log('error', `Failed to fetch "${dataUrl}": ${errMsg(e)} — if this is a cross-origin URL, the server must send CORS headers allowing this origin`);
            endLoad();
          });
      };
      if (document.readyState === 'complete') {
        runFetch();
      } else {
        window.addEventListener('load', runFetch, { once: true });
      }
    }
  }

  // Web drag-drop
  document.body.addEventListener('dragover', e => { e.preventDefault(); setDragActive(true); });
  // Only when the drag leaves the window: crossing from one element to another inside it
  // also fires dragleave, and would flash the full-window target off and on.
  document.body.addEventListener('dragleave', e => { if (!e.relatedTarget) setDragActive(false); });
  document.body.addEventListener('drop', async e => {
    e.preventDefault();
    setDragActive(false);
    if (busy) return;

    // Folders have to be spotted BEFORE the first await: `dataTransfer.items`
    // is only valid while the event is being dispatched, and reading it after
    // an await returns an empty list.
    //
    // A dropped folder arrives in `dataTransfer.files` as a single zero-byte
    // entry named after the directory, which the parser can only fail on — the
    // same silent nonsense the desktop build had until 0.1.33, where a dropped
    // directory path was wrapped as a FileHandle and sent to be parsed. The
    // desktop can walk a folder and does; a browser is handed a dropped item's
    // *contents* and never its location, so there is nothing here to walk.
    // Saying so, and naming the button that does work, is the honest response —
    // a parse error for "EDGE-LOT-01" tells the user nothing about why.
    const droppedDirs = Array.from(e.dataTransfer?.items ?? [])
      .map(item => (typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null))
      .filter((entry): entry is FileSystemEntry => !!entry?.isDirectory)
      .map(entry => entry.name);

    const items = Array.from(e.dataTransfer?.files ?? [])
      // Drop the folder placeholders, keeping any real files dropped alongside.
      .filter(f => !droppedDirs.includes(f.name));

    if (droppedDirs.length > 0) {
      const which = droppedDirs.length === 1 ? `"${droppedDirs[0]}"` : `${droppedDirs.length} folders`;
      log('warn', items.length > 0
        ? `Ignored ${which} — a browser cannot read a dropped folder. Loading the ${items.length} file${items.length === 1 ? '' : 's'} dropped alongside; use "Scan a folder…" for the folder.`
        : `Cannot open ${which} — a browser cannot read a dropped folder. Drop the files inside it, or use "Scan a folder…".`);
    }

    if (items.length === 0) return;
    // size/lastModified come free from the File and are what the file-filter
    // table's baseline columns read — a dropped file should carry them just
    // like a picked one.
    const files = await Promise.all(items.map(async f => ({
      name: f.name,
      bytes: new Uint8Array(await f.arrayBuffer()),
      size: f.size,
      lastModified: f.lastModified,
    })));
    handleFiles(files, false);
  });
}

// ── Render ────────────────────────────────────────────────────────────────────

/** wmap grades every advisory; map its scale onto the log panel's three levels. */
const WMAP_WARNING_LOG_LEVEL: Record<ReturnType<typeof severityOf>, LogLevel> = {
  error: 'error',
  warning: 'warn',
  info: 'info',
};

/**
 * Surface wmap's own per-wafer advisories in the log panel — the counterpart to
 * `logWarnings` for parser warnings, and subject to the same rule: never build a
 * wafer map without reporting what wmap said about it.
 *
 * Goes through wmap's own `collectWarnings` rather than reading
 * `waferMap.warnings` directly, because since wmap 0.22.0 the advisories come
 * from **two** places and reading either one alone under-reports:
 *
 * - the build — geometry advisories (`partial-coverage`, `geometry-conflict`,
 *   `non-standard-diameter`, `diameter-exceeds-die-extent`), i.e. what's drawn
 *   rests on a guess rather than on data. Two of those are new in wmap 0.27.0
 *   and both are reachable from tsmap's own Diameter & edge exclusion dialog:
 *   supplying a pitch without a diameter can infer a non-standard wafer size,
 *   and supplying a diameter far larger than the probed area leaves the outer
 *   rings empty. `inferred-pitch` was removed in the same release — a pitch
 *   derived from a supplied diameter is self-consistent by construction, so it
 *   was firing on every correct inference;
 * - the analysis — an `analysis-option-corrected` advisory, for one. (A skipped
 *   test-value analysis is not a warning: wmap records it and offers it in its
 *   Findings section.)
 *
 * That second source is why `statsSummary` is a parameter and why this must be
 * called **after** `analyzeWaferMap`, not before it. `collectWarnings` also
 * de-duplicates and severity-orders, so this stays in step with what wmap's own
 * toolbar indicator shows instead of re-deriving a second, different set.
 *
 * Severity maps to log level (`WMAP_WARNING_LOG_LEVEL`) rather than everything
 * logging as 'warn': wmap grades geometry advisories 'error' because dies may be
 * drawn in the wrong place, which is worth opening the log panel for.
 *
 * Must be called from **every** `buildWaferMap` call site. The gallery path had
 * this inline while the single-wafer path silently dropped the warnings, so a
 * one-wafer load — the case where a geometry advisory is easiest to act on —
 * was the one that never showed it.
 */
// Tracks warnings already logged since the last file load, so re-rendering
// (a Splits change, the geometry dialog, or anything else that clears
// cachedLotStats and re-runs buildWaferMap for every wafer) doesn't re-flood
// the log panel with the same advisory shown moments ago. Cleared at the
// start of every renderWafers — a genuinely new load should still show
// everything, even a warning identical to one from the previous file.
const loggedWmapWarnings = new Set<string>();

/** `waferLabel` is the wafer's unique on-screen label (see `waferLabels`), not
 *  its bare ID: two lots' W01 each get their own log lines rather than the
 *  second being de-duplicated away as a repeat of the first. */
function logWmapWarnings(waferLabel: string, waferMap: WaferMapResult, statsSummary?: StatsSummary | null) {
  for (const warning of collectWarnings({ result: waferMap, statsSummary })) {
    const key = `${waferLabel}:${warning.code}:${warning.message}`;
    if (loggedWmapWarnings.has(key)) continue;
    loggedWmapWarnings.add(key);
    const conf = warning.confidence !== undefined ? ` (confidence ${(warning.confidence * 100).toFixed(0)}%)` : '';
    log(WMAP_WARNING_LOG_LEVEL[severityOf(warning)], `Wafer ${waferLabel} [${warning.code}]: ${warning.message}${conf}`);
  }
}

/**
 * The lot the current derived tests were set up on — see
 * `DefinitionsAnchor` (lib.ts). Recorded at the first build after they change,
 * and compared with every later lot.
 */
let definitionsAnchor: DefinitionsAnchor | null = null;

/**
 * After a build, say when the session's derived tests may not fit
 * this lot. Flags only; removing them stays the user's call. Logged once per
 * load, like wmap's own warnings.
 *
 * - None of the requested derived tests could be computed.
 * - This lot's test numbers name different tests than on the lot they were set
 *   up on, or it states a different test program. That is the case nothing
 *   else catches: the numbers exist, so everything computes — from another
 *   program's measurements.
 */
function logDefinitionsNotApplying(results: Parameters<typeof definitionsAnchorOf>[0]): void {
  const hasDerived = session.derivedTests.length > 0;
  if (!hasDerived) { definitionsAnchor = null; return; }
  const once = (key: string, msg: string) => {
    if (loggedWmapWarnings.has(key)) return;
    loggedWmapWarnings.add(key);
    log('warn', msg);
  };

  const requested = session.derivedTests.filter(d => session.derivedSelected.has(d.num)).map(d => d.num);
  if (derivedNoneBuilt(results, requested)) {
    const n = requested.length;
    once('tsmap:derived-none-built',
      `None of the ${n} derived test${n !== 1 ? 's' : ''} could be computed for this data — the warnings above say why. `
      + 'If they belong to another test program, remove them: Setup ▾ → Tests… → Remove derived tests.');
  }

  if (!definitionsAnchor) { definitionsAnchor = definitionsAnchorOf(results); return; }
  const mismatch = definitionsAnchorMismatch(definitionsAnchor, results);
  if (!mismatch) return;
  const parts: string[] = [];
  if (mismatch.program) parts.push(`set up on test program "${mismatch.program.was}"; this lot is "${mismatch.program.now}"`);
  if (mismatch.renamed.length) {
    const shown = mismatch.renamed.slice(0, 3).map(r => `test ${r.testNumber} was "${r.was}", now "${r.now}"`).join('; ');
    const more = mismatch.renamed.length > 3 ? ` (${mismatch.renamed.length} tests differ)` : '';
    parts.push(`set up on a lot where the same test numbers name different tests: ${shown}${more}`);
  }
  once('tsmap:definitions-other-program',
    `The derived tests were ${parts.join(', and ')}. They may belong to another test program and compute from the wrong tests — `
    + 'check them before relying on them, or remove them: Setup ▾ → Tests… → Remove derived tests.');
}

// Return type is inferred (not annotated) so `items[i].label`/`.statsSummary`
// stay visible to TS — they're real fields (spread from `waferMap` plus both
// added below), but an explicit `{ items: ReturnType<typeof buildWaferMap>[] }`
// annotation here would narrow them away for every caller, including the
// Insights tab (via `lotStatsSummary`) and wmap's own Findings sidebar
// report button, which reads `.label`/`.statsSummary` off the same items.
/**
 * Builds the `buildWaferMap` argument object for one wafer — shared by the
 * single-wafer render path (`renderWaferView`) and the per-wafer loop in
 * `buildLotStatsSummary`, which had each independently assembled the same
 * `waferConfig`/`dieConfig`/bin-def fields. `wcr` is passed in already
 * resolved (rather than computed here from `w.source`) so
 * `buildLotStatsSummary` can keep caching it per `WaferSource` reference
 * across many wafers sharing one WCR record.
 */
function buildWmapConfig(
  w: WaferData,
  testDefs: ReturnType<typeof toWmapTestDefs>,
  wcr: ReturnType<typeof wcrGeometryFrom> | undefined,
) {
  return {
    results: w.results,
    testDefs,
    waferConfig: {
      // The REAL wafer ID — metadata reaches reports and CSV exports as the
      // wafer ID column. On-screen disambiguation ("LOT-A · W01", a split
      // suffix) belongs to the card label only; it used to be passed here, so
      // exports recorded "W01 · TT" as a wafer ID. Lot and split still travel
      // as their own metadata fields.
      metadata: toWmapWaferMeta(w.source, w.waferId, w.fields),
      // Precedence: user override > this file's own WCR record > wmap's own
      // geometric inference (see waferGeometry.ts's module doc).
      diameter: waferDiameterMm ?? wcr?.waferConfig.diameter,
      center: wcr?.waferConfig.center,
      notch: wcr?.waferConfig.notch,
      edgeExclusion: edgeExclusionMm,
    },
    dieConfig: wcr?.dieConfig,
    reticleConfig: toWmapReticleConfig(reticle),
    valueFilter: valueFilterMode,
    retestPolicy,
    // From this file's HBR/SBR (see ParsedFile.hbinDefs/sbinDefs/passHbins,
    // types.ts) — undefined falls back to wmap's own defaults (bare bin
    // numbers, passBins [1]).
    hbinDefs: session.hbinDefs,
    sbinDefs: session.sbinDefs,
    // Per FILE, not per lot. Unioning pass bins across files makes a bin one
    // file counts as a fail count as a pass for every wafer in the lot, moving
    // every yield figure, finding and report — see `unionBinInfo` (lib.ts).
    passBins: passBinsForWafer(w),
    derivedTests: toWmapDerivedTests(session.derivedTests.filter(d => session.derivedSelected.has(d.num))),
  };
}

/**
 * Yields until the browser has actually painted.
 *
 * **Two frames, not one.** A single `requestAnimationFrame` resolves its promise
 * inside the frame callback, and the continuation runs as a microtask in that same
 * task — so blocking work resumes *before* the paint, and whatever message was
 * just written is never shown. The second frame is what guarantees the first one
 * reached the screen. (The file-reading path above double-yields for the same
 * reason; single `setTimeout(0)` is additionally unreliable on WebKitGTK.)
 */
/**
 * Render the one load indicator. Only `loadPhase` and `endLoad` call this —
 * see the LoadPhase block for why the app has exactly one of these.
 *
 * It lives **in the map container**, where the result is going to appear and
 * where the user is already looking. The topbar was the wrong place: 12px, easy
 * to miss, and `display:none` below 900px of window width, so a 5-20 second
 * wait could pass with no visible explanation whatsoever.
 */
function showLoadIndicator(phase: LoadPhase, msg: string, done: number, total: number): void {
  let el = document.getElementById('render-progress');
  if (!el) {
    el = document.createElement('div');
    el.id = 'render-progress';
    el.innerHTML = '<div class="rp-msg"></div><div class="rp-bar"><span></span></div><div class="rp-sub"></div>';
    container.appendChild(el);
  }
  refreshIndicatorForm(el);
  el.querySelector<HTMLElement>('.rp-msg')!.textContent =
    total > 1 ? `${msg} — ${done} of ${total}…` : `${msg}…`;
  el.querySelector<HTMLElement>('.rp-sub')!.textContent =
    phase === 'analysing' && total > 1 && !isTauri
      ? 'Large lots take a few seconds — the desktop app is faster'
      : '';
  // The bar is ALWAYS present. Hiding it for indeterminate phases meant the
  // same indicator appeared as two different components within one load — a
  // message with a bar, then a bare label — which is half of why the chrome
  // read as several systems. An indeterminate phase animates instead, so the
  // shape is constant and only the motion says whether the end is known.
  const bar = el.querySelector<HTMLElement>('.rp-bar')!;
  const known = total > 0;
  bar.classList.toggle('rp-indeterminate', !known);
  el.querySelector<HTMLElement>('.rp-bar > span')!.style.width = known
    ? `${Math.round((done / total) * 100)}%`
    : '';
}

function clearLoadIndicator(): void {
  document.getElementById('render-progress')?.remove();
}

function yieldToPaint(): Promise<void> {
  return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
}

/** Every wafer's map, pausing so the browser can paint; `null` when the lot is no longer wanted. */
async function buildMapsOnPage(
  inputs: ReadonlyArray<ReturnType<typeof buildWmapConfig>>, onProgress: LotProgress | undefined, isCurrent: () => boolean,
): Promise<Array<ReturnType<typeof buildWaferMap>> | null> {
  const maps: Array<ReturnType<typeof buildWaferMap>> = [];

  // Time-sliced rather than once per wafer: a paint costs ~32 ms, and yielding
  // per wafer would add a third to the total. Yielding whenever 100 ms has passed
  // keeps every chunk short enough that the browser never judges the page hung.
  let lastYield = performance.now();
  for (let i = 0; i < inputs.length; i++) {
    maps.push(buildWaferMap(inputs[i]));
    if (i + 1 < inputs.length && performance.now() - lastYield > 100) {
      onProgress?.(i + 1, inputs.length, 'building');
      await yieldToPaint();
      lastYield = performance.now();
      if (!isCurrent()) return null;
    }
  }
  return maps;
}

/** The lot analysed on the page: `analyseLotInWorker`'s fallback, and what a small lot uses. */
async function analyseLotOnPage(
  maps: Array<ReturnType<typeof buildWaferMap>>, onProgress: LotProgress | undefined, isCurrent: () => boolean,
): Promise<Awaited<ReturnType<typeof analyzeWaferLotAsync>> | null> {
  // wmap analyses the lot, yielding between wafers itself, and decides once for
  // the whole lot whether the test-value analysis fits its budget; when it does
  // not, its Findings section offers it to the reader.
  const superseded = new AbortController();
  try {
    const lotStatsSummary = await analyzeWaferLotAsync(maps, {
      ...analysisOptions(),
      signal: superseded.signal,
      onProgress: (done, total) => {
        if (!isCurrent()) superseded.abort();
        else onProgress?.(done, total, 'analysing');
      },
    });
    return isCurrent() ? lotStatsSummary : null;
  } catch (err) {
    if (superseded.signal.aborted) return null;
    throw err;
  }
}

/**
 * Builds every wafer's map and analysis, **yielding between wafers**.
 *
 * This is the 9-second stretch of a large gallery load — 22 s with per-test
 * stats, 41 s with test-value analysis, measured at 400k dies. It used to be one
 * synchronous `wafers.map(...)`, which meant the spinner could not paint (no
 * frame was available to paint it in) and the browser put up its own "page
 * unresponsive" dialog. Yielding a frame per wafer costs ~16 ms each and buys
 * three things: the busy message appears, it can count wafers as it goes, and no
 * single chunk is long enough for the browser to judge the page hung.
 *
 * `isCurrent` lets a superseded load stop early — see `renderWaferView`'s token.
 */
async function buildLotStatsSummary(
  wafers: WaferData[],
  onProgress?: (done: number, total: number, phase: 'building' | 'analysing') => void,
  isCurrent: () => boolean = () => true,
) {
  // WCR geometry is lot-level (one WCR record per file), and every wafer
  // produced by the same file shares its WaferSource by reference (types.ts's
  // own documented invariant), so wcrGeometryFrom's result is identical for
  // every wafer in that file — cache by source reference (a Map handles the
  // `undefined` source of a lot-metadata-less load fine too, as a real key
  // distinct from "not yet computed") rather than recomputing per wafer.
  const wcrCache = new Map<WaferSource | undefined, ReturnType<typeof wcrGeometryFrom>>();
  const wcrFor = (source: WaferSource | undefined) => {
    if (!wcrCache.has(source)) wcrCache.set(source, wcrGeometryFrom(source));
    return wcrCache.get(source);
  };
  // Unique across the whole set — two lots' W01 (or a retest of one wafer in
  // the same file) must not produce two cards with the same heading.
  const labels = waferLabels(wafers, showSplitSuffix);
  // Show something before the first wafer, so the wait is explained from the off.
  onProgress?.(0, wafers.length, 'building');
  await yieldToPaint();
  if (!isCurrent()) return null;

  const inputs = wafers.map(w => buildWmapConfig(w, wmapTestDefsForWafer(w), wcrFor(w.source)));
  // The analysis runs in the worker while the maps are built here, so the page stays usable. A small lot is ready sooner
  // on the page than the worker takes to start; a worker that cannot be used falls back to the page.
  let building = true;
  const inWorker = shouldAnalyseInWorker(wafers.map(w => w.results.count))
    ? analyseLotInWorker(inputs, analysisOptions(), (done, total, phase) => { if (!building) onProgress?.(done, total, phase); }, isCurrent)
      .then(summary => ({ summary }), (error: unknown) => ({ error }))
    : null;
  const maps = await buildMapsOnPage(inputs, onProgress, isCurrent);
  building = false;
  if (!maps) return null;
  let lotStatsSummary: Awaited<ReturnType<typeof analyseLotOnPage>>;
  const fromWorker = await inWorker;
  if (fromWorker && 'summary' in fromWorker) {
    lotStatsSummary = fromWorker.summary;
  } else {
    if (fromWorker) log('info', `Analysing the lot on the page instead of in the background: ${errMsg(fromWorker.error)}`);
    lotStatsSummary = await analyseLotOnPage(maps, onProgress, isCurrent);
  }
  if (!lotStatsSummary) return null;
  const { perWafer } = lotStatsSummary;
  const items = maps.map((waferMap, i) => {
    const statsSummary = perWafer[i].summary;
    logWmapWarnings(labels[i], waferMap, statsSummary);
    return { ...waferMap, label: labels[i], statsSummary };
  });
  logDefinitionsNotApplying(items);
  return { items, lotStatsSummary };
}

// ── Wafer split persistence ──────────────────────────────────────────────────
// Splits are just a per-wafer metadata field (see splits.ts) that CSV
// save/load already round-trips explicitly. This is a convenience layer on
// top: re-opening the SAME lot restores prior in-app assignments without the
// user re-loading a CSV every time. Keyed by splitsFingerprint (splits.ts) —
// lot ID + wafer ID, not the source file — so a different lot never inherits
// stale assignments.

const SPLITS_LS_KEY = storageKey('tsmap:wafer-splits');

/**
 * Set by the "Load sample data" flow just before calling handleFiles, since
 * the demo lot's matching splits (waferId → split label, from the bundled
 * PVT-LOT-05_splits.csv) can't be written into SPLITS_LS_KEY until the
 * fingerprint is computable, which needs parsed wafers — not available yet at
 * click time. `loadSavedSplits` below seeds the store from this the moment
 * wafers exist, then defers entirely to the existing restore path (auto-open
 * dialog, log message, etc.) — no separate apply/UI logic duplicated.
 */
let pendingSampleSplitSeed: SplitRow[] | null = null;

/**
 * Set by `applyCliArgs` just before calling `handleFiles`, from a CLI-supplied
 * `--tests` file's content. Consumed once by the very first
 * `showTestSelectorOverlay` call for that load (as `preloadListText`) and
 * cleared — a later re-open of the same overlay within one load (e.g. the
 * "scan all files" widen) must not keep re-applying it over the user's
 * in-progress adjustments.
 */
let pendingTestListPreload: string | null = null;
/** A `--bins` file waiting for the lot it was launched with: merged over that lot's bin definitions once it is loaded, and dropped when that load ends. */
let pendingCliBins: BinDefEntry[] | null = null;


/**
 * Applies any saved splits for this exact wafer set and reports where they came
 * from — callers must surface that (never apply silently), since splits
 * reappearing with no visible cause is confusing.
 *
 * `'restored'` and `'seeded'` are distinguished because they warrant different
 * treatment. A restore from a previous session is genuinely unexpected: the
 * user did nothing to ask for it, so the dialog opens to show what happened. A
 * seed is this same load writing the bundled sample's own splits moments
 * earlier — expected, self-explanatory, and not worth a modal on top of the
 * test selector the user has just dismissed.
 */
type SplitsRestore = 'none' | 'restored' | 'seeded';

function loadSavedSplits(wafers: WaferData[]): SplitsRestore {
  try {
    const fingerprint = splitsFingerprint(wafers);
    const store = JSON.parse(localStorage.getItem(SPLITS_LS_KEY) ?? '{}');

    // No lot identity — see splitsFingerprint. Nothing to restore, and any
    // entry an older build wrote for these wafers is now unreachable, so drop
    // it rather than leave Preferences ▸ Reset saved settings… reporting stored splits
    // that can never be applied.
    if (fingerprint === null) {
      const legacy = legacySplitsFingerprint(wafers);
      if (store[legacy] !== undefined) {
        delete store[legacy];
        if (Object.keys(store).length > 0) localStorage.setItem(SPLITS_LS_KEY, JSON.stringify(store));
        else localStorage.removeItem(SPLITS_LS_KEY);
      }
      pendingSampleSplitSeed = null;
      return 'none';
    }

    const fromSeed = pendingSampleSplitSeed !== null;
    if (pendingSampleSplitSeed) {
      store[fingerprint] = splitRowsToAssignments(wafers, pendingSampleSplitSeed);
      localStorage.setItem(SPLITS_LS_KEY, JSON.stringify(store));
      pendingSampleSplitSeed = null;
    }

    // Carry across an entry written under the pre-0.1.34 key shape, so a user
    // upgrading does not appear to have lost the splits they assigned.
    const legacy = legacySplitsFingerprint(wafers);
    if (store[fingerprint] === undefined && store[legacy] !== undefined) {
      store[fingerprint] = store[legacy];
      delete store[legacy];
      localStorage.setItem(SPLITS_LS_KEY, JSON.stringify(store));
    }

    const saved: Record<string, string> | undefined = store[fingerprint];
    if (!saved) return 'none';
    // Keyed by lot + wafer ID + occurrence; an older bare-wafer-ID entry is
    // honoured only where that ID is unambiguous (see restoreSplitAssignments).
    if (!restoreSplitAssignments(wafers, saved)) return 'none';
    return fromSeed ? 'seeded' : 'restored';
  } catch { return 'none'; }
}

function saveSplits(wafers: WaferData[]): void {
  try {
    const store = JSON.parse(localStorage.getItem(SPLITS_LS_KEY) ?? '{}');
    // Keyed per wafer identity, not bare wafer ID — two lots' W01 would
    // otherwise share one entry and one would overwrite the other.
    const assignments = splitAssignments(wafers);
    // Drop the record rather than storing an empty one. "Clear all" in the
    // splits dialog routes here, so an empty map would leave the key present
    // with nothing in it — and Preferences ▸ Reset saved settings…, which lists only
    // what is actually stored, would then report "Wafer split assignments" to a
    // user who has just cleared them. A dialog whose whole job is telling the
    // truth about what is kept must not be fed a record that means nothing.
    // Refuse to persist without a lot identity: the key would match unrelated
    // data (see splitsFingerprint). The splits still apply to what is loaded and
    // can still be saved to CSV — they are just not remembered.
    const fingerprint = splitsFingerprint(wafers);
    if (fingerprint === null) return;

    if (Object.keys(assignments).length > 0) store[fingerprint] = assignments;
    else delete store[fingerprint];

    if (Object.keys(store).length > 0) localStorage.setItem(SPLITS_LS_KEY, JSON.stringify(store));
    else localStorage.removeItem(SPLITS_LS_KEY);
  } catch { /* quota exceeded — silently skip */ }
}

function renderWafers(
  wafers: WaferData[], label: string, testDefs: Record<string, TestDef> = {},
  binInfo: { hbinDefs?: BinDef[]; sbinDefs?: BinDef[]; passHbins?: number[] } = {},
  defsBySource: Map<WaferSource, FileDefs> = new Map(),
) {
  session.wafers = wafers;
  session.fileName = label;
  session.testDefs = testDefs;
  session.defsBySource = defsBySource;
  wmapDefsCache.clear();
  session.hbinDefs = binInfo.hbinDefs;
  session.sbinDefs = binInfo.sbinDefs;
  session.passHbins = binInfo.passHbins;
  if (pendingCliBins) {
    const entries = pendingCliBins;
    pendingCliBins = null;
    applyBinEntriesToSession(entries);
    log('info', `Bin definitions loaded from --bins: ${entries.length} entr${entries.length !== 1 ? 'ies' : 'y'} applied`);
  }
  loggedWmapWarnings.clear();
  const restoredSplits = loadSavedSplits(wafers);
  clearLotStatsCache();
  // `|| busy`: this runs mid-load (renderWafers calls it before the view is up),
  // and without the guard it re-enabled Add while the gallery was still
  // rendering — a second owner for a button `setControlsBusy` is supposed to
  // own, which is the same split-authority problem the one-load-indicator work
  // exists to remove. `endLoad` re-enables from the other side once the load
  // really is finished.
  addBtn.disabled = wafers.length === 0 || busy;
  // One trigger for every lot-scoped dialog (see openLotMenu). Its rows
  // handle their own availability — "Tests…" greys out for a file with
  // no test data — so this only needs the "is anything loaded at all" gate.
  setToolbarGroupVisible(wafers.length > 0);
  // A new load starts from wmap's own decision again.
  testValuesRequested = false;

  const totalDies = wafers.reduce((n, w) => n + w.results.count, 0);
  const loadedMsg = `${label} — ${wafers.length} wafer${wafers.length !== 1 ? 's' : ''}, ${totalDies} dies`;

  // buildWaferMap/renderWaferMap run synchronously and can take real time on
  // large lots — show the spinner then defer via double-rAF so the first
  // frame actually paints the spinner before the heavy render blocks the
  // main thread (single setTimeout(0) is not reliable in WebKitGTK).
  // "Loading", not "Rendering": this opens the span that renderWaferView then
  // narrates as Analysing → Rendering → Finishing, so claiming the last of
  // those first made the indicator contradict itself a beat later — the exact
  // complaint the one-indicator work exists to answer.
  loadPhase('rendering', `Loading ${loadedMsg}`);
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    // Awaited: the gallery path analyses wafer by wafer (see buildLotStatsSummary)
    // and then stages the cards, and `endLoad` before that finishes is exactly
    // the desync this load system exists to prevent. One load, ended once, here.
    await renderWaferView(wafers);
    endLoad(loadedMsg);
    // Splits carried over from a previous session on this exact wafer set —
    // never apply that silently. Open the dialog so it's obvious what
    // happened and the user can review, edit, or "Clear all" it.
    if (restoredSplits === 'restored') {
      log('info', 'Restored wafer splits from a previous session — review in the Splits dialog.');
      openSplitsDialog();
    } else if (restoredSplits === 'seeded') {
      // The sample lot ships with its own splits, so seeing them is expected.
      // Log it rather than stacking a second dialog on the test selector the
      // user has just worked through.
      log('info', 'The sample lot includes wafer splits — edit them via Setup ▾ → Splits….');
    }
  }));
}


// Route wmap PNG saves through the native dialog in Tauri; undefined on web uses the default download.
const onSaveImage = isTauri
  ? (blob: Blob, suggestedName: string) => {
      const stem = suggestedName.replace(/\.png$/i, '');
      platform.savePng(blob, stem, 'images', 'Save image')
        .then(() => log('info', `PNG saved: ${suggestedName}`))
        .catch((err: unknown) => log('error', `PNG save failed: ${err}`));
    }
  : undefined;

// Route wmap CSV/text exports (Summary/Insights "Export CSV") through the
// native dialog in Tauri; undefined on web uses the default download. Mirrors
// onSaveImage.
const onSaveText = isTauri
  ? (text: string | Blob, suggestedName: string) => {
      platform.saveTextFile(text, suggestedName, 'exports', 'Save exported data')
        .then(() => log('info', `Saved: ${suggestedName}`))
        .catch((err: unknown) => log('error', `Save failed: ${err}`));
    }
  : undefined;

/**
 * Monotonic token for `renderWaferView`.
 *
 * The gallery path now awaits the per-wafer analysis, so two renders can overlap
 * where previously the function ran to completion synchronously — a second call
 * (a preference toggle, a reload) would otherwise tear down the container while
 * the first was mid-analysis, and the first would then mount a view built from
 * superseded state. Each render claims a token and abandons itself if a newer one
 * has started.
 */
let renderSeq = 0;

/** The render whose wafers the view in front shows: what the gallery's callbacks check, since one gallery can outlive a render. */
let shownSeq = 0;

/** `keepView`: the wafers are the same under a changed setting, so the view in front takes them and is not built again. */
async function renderWaferView(wafers: WaferData[], keepView = false) {
  const seq = ++renderSeq;
  const isCurrent = () => seq === renderSeq;
  const keptWafer = keepView && wafers.length === 1 ? waferView : null;
  const keptGallery = keepView && wafers.length > 1 ? galleryView : null;
  if (keptWafer || keptGallery) {
    settleGallery(); // a render this one replaces is no longer waited for
  } else {
    destroyMainView();
    // Clears any previous progress overlay with it — a superseded render's overlay
    // must not outlive the container it was mounted in.
    container.innerHTML = '';
  }

  const plotMode = await logTimed('autoPlotMode', () => autoPlotMode(wafers));
  if (wafers.length === 1) {
    container.classList.remove('gallery');
    const singleWcr = wcrGeometryFrom(wafers[0].source);
    const waferMap = buildWaferMap(buildWmapConfig(
      wafers[0], wmapTestDefsForWafer(wafers[0]), singleWcr,
    ));
    const statsSummary = analyzeWaferMap(waferMap, analysisOptions());
    logWmapWarnings(wafers[0].waferId, waferMap, statsSummary);
    logDefinitionsNotApplying([waferMap]);
    reportSource = { scope: 'wafer', maps: [waferMap] };
    if (keptWafer) {
      keptWafer.setOptions(reticleViewOption());
      keptWafer.setResult(waferMap);
      keptWafer.setStatsSummary(statsSummary);
      return;
    }
    mainViewController = waferView = renderWaferMap(container, waferMap, {
      // Right-click a bin's legend entry or chart chip: Change colour… opens the bin definitions at that bin.
      onEditBinColor: (bin, kind) => { void openBinDefinitionsDialog({ type: kind, bin }); },
      statsSummary,
      summaryPanel: { placement: 'right', defaultOpen: true },
      onStatsSummaryChange: (next) => {
        testValuesRequested = true;
        const shown = reportSource?.maps[0];
        if (shown) logWmapWarnings(session.wafers[0].waferId, shown, next);
        log('info', 'Test-value findings added.');
      },
      // No visible wmap help button — tsmap's own Help menu (openHelpMenu)
      // triggers wmap's guide via the controller's openUserGuide(), not a
      // button click. tsmap's own guide content is folded into that same
      // window via userGuideExtension below.
      showHelpButton: false,
      userGuideExtension: guideExtension,
      onSaveImage,
      onSaveText,
      // The reader's preferences persist across loads and restarts (mapPrefs.ts);
      // the plot mode is per-load, derived from the data.
      viewOptions: { plotMode, ...loadMapPrefs(), ...reticleViewOption() },
      onViewOptionsChange: onMapViewOptionsChange,
      // wmap's own warning indicator is left ON (the `warnings` option's
      // default). It and tsmap's log deliberately show the same advisories:
      // the toolbar indicator is discoverable and persists with the map, the
      // log is the per-wafer history. Don't "de-duplicate" by passing
      // { display: false } — that hides the geometry advisory from anyone who
      // never opens the log panel, which is the gap wmap 0.22.0 closed.
      // Single-wafer counterpart to the gallery's insights below — closes
      // the gap that blocked removing tsmap's own Charts page:
      // single-wafer loads had no chart access at all
      // without this.
      attributes: wmapAttributes(),
      insights: insightsOpts(),
      // One menu for everything that can be made of the view: wmap's reports, then tsmap's presentation.
      reportActions,
    });
  } else {
    container.classList.add('gallery');
    if (!cachedLotStats) {
      const total = wafers.length;
      const built = await buildLotStatsSummary(
        wafers,
        (done, _total, phase) => {
          // `IfActive`: renderWaferView always runs inside a load its caller
          // opened, so these report progress and must never BEGIN one. When a
          // caller ended its load early (or never opened one), a phase starting here created a load with no
          // owner to end it: the indicator stuck on "Finishing lot summary"
          // forever and the toolbar never came back.
          if (phase === 'building') loadPhaseIfActive('analysing', 'Building wafer maps', done, total);
          else if (done < total) loadPhaseIfActive('analysing', 'Analysing wafers', done, total);
          else loadPhaseIfActive('analysing', `Analysing the lot (${total} wafers)`);
        },
        isCurrent,
      );
      // null = a newer render superseded this one mid-analysis; it owns the view
      // and the busy state now, so leave both alone.
      if (built === null) return;   // superseded — the newer render owns the UI
      cachedLotStats = built;
      // Deliberately NOT ending the load here. This block used to call
      // `setIdle` at this point, which is where the three surfaces came apart:
      // the gallery had not mounted yet, so the app declared itself idle and
      // sat showing an idle topbar over 50 cards that were still rendering.
      // The load ends once, in renderWafers, after the view is actually up.
    }
    const { items, lotStatsSummary } = cachedLotStats;
    // A big lot is mounted progressively — see shouldMountProgressively. The
    // gallery builds one card per task from these factories instead of all of
    // them in one call, so the tab stays responsive and the cards appear as they
    // come. The factory bodies do no work: every item is already built, so this
    // is purely a request to stage the DOM.
    const progressive = shouldMountProgressively(items.map(it => it.dies?.length ?? 0));
    // Awaited at the end of this function when progressive, so the caller's
    // `endLoad` lands when the gallery is actually done — see
    // releaseGallerySettle. The load is already open (the caller's
    // `loadPhase('rendering', …)`); this only names its later phases.
    const settled = progressive
      ? new Promise<void>(resolve => { releaseGallerySettle = resolve; })
      : Promise.resolve();
    if (progressive) {
      // `loadPhase` docks this one — the cards appear behind it as they resolve,
      // and that is what tells the user the wait is progressing. No call site
      // picks the form; see `indicatorForm`.
      loadPhase('rendering', `Rendering ${items.length} wafers`, 0, items.length);
    }
    reportSource = { scope: 'lot', maps: items };
    shownSeq = seq;
    const cards = progressive ? items.map(it => () => it) : items;
    if (keptGallery) {
      keptGallery.setOptions(reticleViewOption());
      keptGallery.setItems(cards, { lotStatsSummary });
      await settled;
      return;
    }
    // The wafers this gallery shows are still the ones wanted (a newer render may be on its way).
    const isShown = () => shownSeq === renderSeq;
    mainViewController = galleryView = renderWaferGallery(container, cards, {
      // Right-click a bin's legend entry or chart chip: Change colour… opens the bin definitions at that bin.
      onEditBinColor: (bin, kind) => { void openBinDefinitionsDialog({ type: kind, bin }); },
      lotStatsSummary,
      // Fires once every card is built and the lot-wide surfaces have settled,
      // for both forms of `items`, so the indicator is torn down at the right
      // moment without polling wmap's DOM. `isCurrent` because this arrives a
      // task later: a newer render may already own the container and its own
      // overlay, and clearing that one would leave its wait unexplained.
      // Real per-card advance, so the Rendering phase shows a bar that moves
      // instead of static text — static text sitting still for ten seconds is
      // the "is it hung?" failure the progressive mount exists to prevent.
      onItemResolved: (resolved, total) => {
        if (!isShown()) return;
        if (resolved < total) {
          loadPhaseIfActive('rendering', `Rendering ${total} wafers`, resolved, total);
        } else {
          // Cards are all in, but the lot Summary panel is still filling in
          // section by section with no card activity to show. Naming that phase
          // is why wmap has two signals and not one: this is the span between
          // `resolved === total` and `onItemsResolved`. It is a phase of the
          // same indicator, NOT a fourth surface.
          loadPhaseIfActive('finishing', 'Finishing lot summary');
        }
      },
      onItemsResolved: () => {
        if (!isShown()) return;
        settleGallery();
      },
      summaryPanel: { placement: 'right', defaultOpen: true },
      // The reader ran the lot's test-value analysis from the Findings section:
      // keep the new summaries, so a re-render of this load reuses them.
      onStatsSummaryChange: ({ summaries, lotStatsSummary: lot }) => {
        testValuesRequested = true;
        if (cachedLotStats) {
          cachedLotStats = {
            items: cachedLotStats.items.map((it, i) => ({ ...it, statsSummary: summaries[i] })),
            lotStatsSummary: lot,
          };
        }
        log('info', `Test-value findings added for ${summaries.length} wafers.`);
      },
      // No visible wmap help button — tsmap's own Help menu (openHelpMenu)
      // triggers wmap's guide via the controller's openUserGuide(), not a
      // button click. tsmap's own guide content is folded into that same
      // window via userGuideExtension below.
      showHelpButton: false,
      userGuideExtension: guideExtension,
      onSaveImage,
      onSaveText,
      // Same persisted colour choices as the single-wafer call above.
      viewOptions: { plotMode, ...loadMapPrefs(), ...reticleViewOption() },
      onViewOptionsChange: onMapViewOptionsChange,
      // wmap's own warning indicator is left ON (the `warnings` option's
      // default) — see the note on the single-wafer call above. The gallery
      // collects across every card and de-duplicates, so a lot-wide geometry
      // advisory is stated once there; tsmap's log keeps the per-wafer detail.
      // wmap-owned Insights tab — the only chart
      // access now that tsmap's own Charts page has been removed.
      attributes: wmapAttributes(),
      insights: insightsOpts(),
      // One menu for everything that can be made of the view: wmap's reports, then tsmap's presentation.
      reportActions,
    });
    // Hold the caller's spinner and busy label until the cards have actually
    // finished appearing. Resolves immediately on the synchronous path, where
    // the mount call itself was the whole job.
    await settled;
  }
}

/**
 * Tear down the current maps/charts view for a fresh (non-append) load that has
 * been committed but may take a while to parse. Unlike `showEmptyState` this does
 * NOT reset load state (`session.binaryFiles`, `session.testNames`, button
 * visibility) — those are mid-load and still needed; it only blanks the visible
 * container so the user doesn't see stale data while the new file parses.
 * `renderWafers` replaces this once the parse completes.
 *
 * **It used to write its own centred "Loading x.stdf…" message, which made it a
 * fourth busy surface**, and unifying the other three left this one behind. Worse, `innerHTML = ''`
 * destroys the load indicator, so the message it replaced it with then had no
 * bar and did not advance. It now clears the view and re-asserts the one
 * indicator, which is already saying what is happening.
 */
function clearViewForLoad(): void {
  destroyMainView();
  container.classList.remove('gallery');
  container.innerHTML = '';
  // innerHTML wiped the indicator out of the DOM along with the view; put the
  // live phase back rather than leaving the container silent mid-load.
  if (loadActive && lastPhase) {
    showLoadIndicator(lastPhase.phase, lastPhase.msg, lastPhase.done, lastPhase.total);
  }
}


/*
 * The start screen: the app's icon, what to do, which files work, Open files ▾ (the toolbar's menu) and Load sample
 * data, then the privacy line (web) or the recent files (desktop). Dropping is mentioned here because the toolbar has
 * no hint of its own; dragging over the window shows the full-window target (#drop-overlay). A folder is mentioned on
 * desktop only: dropping one needs `platform.isDirectory`, which the web platform does not implement.
 */
function showEmptyState() {
  session.wafers = [];
  // No lot, so no file name in the toolbar (Clear files, or a fresh load given up on).
  setFileIdentity('');
  session.testDefs = {};
  session.defsBySource = new Map();
  session.testDefCollisions = [];
  wmapDefsCache.clear();
  session.hbinDefs = undefined;
  session.sbinDefs = undefined;
  session.passHbins = undefined;
  session.binaryFiles = [];
  session.testNames = null;
  session.binaryScanScope = 'largest';
  clearLotStatsCache();
  addBtn.disabled = true;
  setToolbarGroupVisible(false);
  destroyMainView();
  container.classList.remove('gallery');
  container.innerHTML = `
    <div class="welcome">
      <img class="welcome-icon" src="${new URL('pwa-192.png', document.baseURI).href}" alt="">
      <h1 class="welcome-title">Open wafer test data</h1>
      <p class="welcome-sub">STDF, ATDF, CSV, JSON and Parquet, or a zip of them. Or drop files${isTauri ? ' or a folder' : ''} anywhere in this window.</p>
      <div class="welcome-actions"></div>
    </div>`;

  const column = container.firstElementChild as HTMLElement;
  const actions = column.querySelector('.welcome-actions') as HTMLElement;

  // The same menu as the toolbar's Open files ▾, anchored here: how to find the files is one question,
  // asked the same way from either place.
  const openHere = document.createElement('button');
  openHere.type = 'button';
  openHere.className = 'btn-primary btn-lg';
  openHere.setAttribute('aria-haspopup', 'menu');
  openHere.setAttribute('aria-expanded', 'false');
  openHere.innerHTML = 'Open files <span class="tb-caret">▾</span>';
  openHere.addEventListener('click', () => openPickMenu(openHere, false));

  // Loads a bundled synthetic lot through the normal load pipeline (test
  // selector, etc.) so a first-time user — or an evaluator getting past the
  // unsigned-installer security warning — can see the app work before
  // trusting it with their own files. Works on both platforms: desktop reads
  // it as a real bundled resource path, web fetches it as a static asset.
  // Two lots, each built to show a different side of the app: a menu that names what each is for.
  const sampleBtn = document.createElement('button');
  sampleBtn.type = 'button';
  sampleBtn.className = 'btn-secondary btn-lg';
  sampleBtn.textContent = 'Load sample data ▾';
  sampleBtn.setAttribute('aria-haspopup', 'menu');
  sampleBtn.setAttribute('aria-expanded', 'false');
  sampleBtn.addEventListener('click', () => {
    sampleBtn.setAttribute('aria-expanded', 'true');
    openAnchoredMenu(sampleBtn, {
      minWidth: '300px', maxWidth: '420px', menu: { label: 'Load sample data' },
      onClose: () => sampleBtn.setAttribute('aria-expanded', 'false'),
    }, (popup, done) => appendSampleRows(popup, done));
  });
  actions.append(openHere, sampleBtn);

  if (!isTauri) {
    // The browser's own folder prompt says "upload"; this states what actually happens.
    const note = document.createElement('p');
    note.className = 'welcome-note';
    note.textContent = 'Your files are read in this browser. Nothing is uploaded.';
    column.appendChild(note);
  }

  // Recent files needs a persistent native path to reopen without the picker —
  // only available on desktop (webPlatform's File objects have no path). Also
  // reachable from the toolbar's Recent button once data is loaded (openRecentMenu).
  if (isTauri && getRecentFiles().length > 0) {
    const wrap = document.createElement('div');
    wrap.className = 'welcome-recent';
    const heading = document.createElement('div');
    heading.className = 'menu-heading';
    heading.style.cssText = 'margin:0;padding:0 2px';
    heading.textContent = 'Recent';
    wrap.appendChild(heading);
    wrap.appendChild(buildRecentRows(() => {}, () => { showEmptyState(); }));
    column.appendChild(wrap);
  }
}

/** How long the recent-files list waits for a file's look-up before leaving it as shown (a network drive can be slow). */
const RECENT_CHECK_MS = 2000;

/**
 * Builds the recent-files row list (open + remove per entry), shared by the
 * empty-state panel and the toolbar's Recent dropdown (openRecentMenu). Each
 * row's open action is a fresh load (`isAppend: false`), matching "Open file"'s
 * existing replace-current-data behaviour — there is no append-from-recent yet.
 * `onOpen` fires just before a reopen starts (the toolbar menu uses it to close
 * itself); `onRemove` fires after a row is deleted so the caller can re-render.
 */
function buildRecentRows(onOpen: () => void, onRemove: () => void): HTMLElement {
  const list = document.createElement('div');
  list.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
  const entries = getRecentFiles();
  const openButtons: HTMLButtonElement[] = [];

  for (const entry of entries) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:4px;';

    const rowOpenBtn = document.createElement('button');
    rowOpenBtn.type = 'button';
    rowOpenBtn.className = 'btn-row';
    const nameLine = document.createElement('div');
    nameLine.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    nameLine.textContent = entry.label;  // textContent: file names are untrusted
    const timeLine = document.createElement('div');
    timeLine.style.cssText = 'font-size:12px;color:var(--text-veryfaint);';
    timeLine.textContent = formatRecentTime(entry.time);
    rowOpenBtn.append(nameLine, timeLine);
    // Dynamically-created element — upgradeTitleTooltips only runs once at
    // startup over the static toolbar, so this needs the themed tooltip
    // wired explicitly (a plain `title` here leaves ghost rendering
    // artifacts on WebKitGTK when the row is removed while it's showing).
    attachTooltip(rowOpenBtn, () => (rowOpenBtn.dataset.missing
      ? `Not found: ${rowOpenBtn.dataset.missing}\nMoved, renamed or deleted, or its drive is not mounted. × removes it from the list.`
      : entry.paths.join('\n')));
    openButtons.push(rowOpenBtn);
    rowOpenBtn.addEventListener('click', () => {
      if (busy || rowOpenBtn.getAttribute('aria-disabled') === 'true') return;
      const files: FileHandle[] = entry.paths.map(p => ({ name: basename(p), bytes: new Uint8Array(0), path: p }));
      onOpen();
      handleFiles(files, false);
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.setAttribute('aria-label', `Remove ${entry.label} from recent files`);
    removeBtn.className = 'btn-icon';
    removeBtn.style.cssText = 'flex-shrink:0;font-size:14px;';   // layout only
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeRecentFile(entry.paths);
      onRemove();
    });

    row.append(rowOpenBtn, removeBtn);
    list.appendChild(row);
  }

  // Checked each time the list is drawn, not once at startup: a file can be moved or deleted while tsmap runs. An
  // entry whose files are gone stays (a drive may come back) but is greyed and cannot be opened; the load would stop on
  // it anyway (runLoad checks first), and greying says so before the click. The look-up runs beside the window, not in
  // front of it, and a file on a slow network drive that has not answered within RECENT_CHECK_MS is left as it was
  // shown: the list is drawn at once either way.
  void platform.missingPaths(entries.flatMap(e => e.paths), RECENT_CHECK_MS).then(missing => {
    if (missing.length === 0) return;
    const gone = new Set(missing);
    entries.forEach((entry, i) => {
      const lost = entry.paths.filter(p => gone.has(p));
      if (lost.length === 0) return;
      const btn = openButtons[i];
      btn.setAttribute('aria-disabled', 'true');
      btn.dataset.missing = lost.join('\n');
      const timeLine = btn.lastElementChild as HTMLElement | null;
      if (timeLine) timeLine.textContent = lost.length === entry.paths.length ? 'Not found' : `${lost.length} of ${entry.paths.length} files not found`;
    });
  }, () => { /* the check is advisory: runLoad checks again before reading anything */ });
  return list;
}

let closeLotMenu: (() => void) | null = null;

// ── Multi-file load flow ──────────────────────────────────────────────────────

let busy = false;

/**
 * ── The one load indicator ──────────────────────────────────────────────────
 *
 * A load used to drive THREE surfaces with no owner: the topbar spinner plus
 * `#file-label`, the covering `#render-progress` overlay, and a docked staging
 * strip. They disagreed structurally, not by accident — `renderWafers` set the
 * topbar busy, then the analysis block inside `renderWaferView` set it idle
 * **before the gallery mounted**, so the spinner read idle for the whole mount
 * while the strip said "Rendering 50 wafers...". The user's verdict was "the
 * whole busy chrome is a mess", and the standing requirement is one system.
 *
 * So: one flag, one surface, named phases.
 *
 *   loadPhase('parsing',   'Parsing x.stdf...')
 *   loadPhase('analysing', 'Analysing wafers', 32, 50)
 *   loadPhase('rendering', 'Rendering wafers', 12, 50)
 *   endLoad('LOT123 - 50 wafers, 400,000 dies')
 *
 * **`loadPhase` begins the load if one is not already running, and only
 * `endLoad` ends it.** That is the structural fix: a sub-phase can no longer
 * declare the app idle while an outer phase is still working, because no
 * sub-phase has the vocabulary to.
 *
 * **The topbar carries file identity and nothing else.** It is 12px and
 * `display:none` below 900px, so it was never a place progress could live; it
 * also means the save-and-restore of `fileLabel.textContent` that used to
 * surround every busy call is gone — the identity is simply never overwritten.
 *
 * DO NOT add a fourth surface. That is how it got to three.
 */

let loadActive = false;
/** The phase currently on screen, so `clearViewForLoad` can put it back after
 *  wiping the container, and nothing has to re-derive what was being said. */
let lastPhase: { phase: LoadPhase; msg: string; done: number; total: number } | null = null;

/**
 * Covering or docked, decided here so no call site can pick wrong.
 *
 * **One question, asked of the view and not of the phase: is there anything
 * behind this?** A covering overlay is `inset: 0` over an opaque background, so
 * it is honest over an empty container and a lie over a live one — it hid the
 * staging cards completely when it was used for the mount phase, and it would
 * blank a gallery the user is still looking at during an "add more files" load.
 *
 * This used to key off the phase name, with `rendering`/`finishing`/`waiting`
 * docked unconditionally. That made the indicator **jump between the middle of
 * the screen and the bottom bar mid-load**, because `renderWafers` enters the
 * rendering phase before any card exists: centre for Parsing, bottom for
 * Loading, back to centre for Analysing, bottom again for the cards. One
 * indicator that moves and changes shape four times reads as several — which is
 * the complaint this whole system exists to answer, reintroduced by the system
 * itself.
 *
 * Keyed on the view, it changes at most once per load, at the moment content
 * actually appears behind it.
 */
function indicatorForm(): 'cover' | 'dock' {
  // Asked of the DOM, not of `mainViewController`. The controller is assigned
  // only after `renderWaferGallery(...)` RETURNS, but cards are mounted inside
  // that call — so the variable lags the screen by a frame, and the covering
  // overlay sat over live cards at "Rendering N wafers — 0 of N". One frame,
  // but it is precisely the failure the docked form exists to prevent, and it
  // reproduced in two independent scenarios. The question is "is anything on
  // screen behind this", so look.
  //
  // `#render-progress` itself contains no canvas, so it cannot see itself.
  return container.querySelector('canvas') ? 'dock' : 'cover';
}

/**
 * Apply `indicatorForm()` to the indicator element now. The single write path
 * for the `rp-staging` class — `showLoadIndicator` and `trackIndicatorForm`'s
 * tick both go through this so there is one place that decides the form, not
 * two copies of the same toggle.
 */
function refreshIndicatorForm(el: HTMLElement | null = document.getElementById('render-progress')): void {
  if (el) el.classList.toggle('rp-staging', indicatorForm() === 'dock');
}

function setControlsBusy(isBusy: boolean): void {
  busy = isBusy;
  openBtn.style.pointerEvents = isBusy ? 'none' : '';
  openBtn.style.opacity       = isBusy ? '0.5' : '';
  if (isBusy) {
    addBtn.disabled = true;
    } else if (session.wafers.length > 0) {
    addBtn.disabled = false;
  }
}

/** The topbar's only job. Survives every phase of a load. */
function setFileIdentity(text: string): void {
  // "<name> — <what it holds>": the name is the title, the rest is set muted beside it.
  const cut = text.indexOf(' — ');
  if (cut < 0) { fileLabel.textContent = text; return; }
  const name = document.createElement('span');
  name.textContent = text.slice(0, cut);
  const meta = document.createElement('span');
  meta.className = 'file-meta';
  meta.textContent = text.slice(cut);
  fileLabel.replaceChildren(name, meta);
}

/**
 * Enter (or update) a phase of the current load. Begins the load if one is not
 * running. `done`/`total` drive a real bar; omit them for indeterminate work.
 */
let loadTimingStart = 0;

function loadPhase(phase: LoadPhase, msg: string, done = 0, total = 0): void {
  if (!loadActive) {
    loadActive = true;
    setControlsBusy(true);
    trackIndicatorForm();
    loadTimingStart = performance.now();
  }
  if (logTimings) {
    log('info', `⏱ ${phase}: ${msg} — +${(performance.now() - loadTimingStart).toFixed(0)} ms`);
  }
  lastPhase = { phase, msg, done, total };
  showLoadIndicator(phase, msg, done, total);
}

/**
 * Keep the indicator's form matched to the view for as long as the load runs.
 *
 * `showLoadIndicator` picks the form when it is called, but whether there is
 * content behind the indicator changes CONTINUOUSLY — a progressive gallery
 * mounts one card per task. So a form chosen at "Rendering 0 of 50", when the
 * container really was empty, stayed covering as the first cards appeared
 * behind it. **Being right at one instant is not the same as being right
 * throughout**; only re-asking each frame is.
 *
 * Cheap: one `querySelector` and a class compare per frame, and only while a
 * load is open. `endLoad` stops it.
 */
let formTicker: number | null = null;
function trackIndicatorForm(): void {
  if (formTicker !== null) return;
  const tick = () => {
    if (!loadActive) { formTicker = null; return; }
    refreshIndicatorForm();
    formTicker = requestAnimationFrame(tick);
  };
  formTicker = requestAnimationFrame(tick);
}

/**
 * Report a phase **only if a load is still running**. For anything driven by an
 * async callback rather than by the load's own sequence.
 *
 * This exists because `loadPhase` starts a load when none is running, which is
 * right for the sequential flow and wrong for a callback that can arrive after
 * the load has ended. A lot below `GALLERY_PROGRESSIVE_DIE_THRESHOLD` mounts
 * pre-built, so wmap's `onItemResolved` fires a task AFTER `renderWafers` has
 * already called `endLoad` — and the "Finishing lot summary" phase then began a
 * phantom load that nothing would ever end: the indicator stuck on that message
 * forever and every toolbar button stayed disabled. Traced, not guessed:
 *
 *     endLoad(PVT-LOT-05.zip — 25 wafers, 5525 dies)  loadActive=true
 *     phase(finishing) "Finishing lot summary"         loadActive=false  ← here
 *
 * A stale callback from a superseded render is the same shape, and `isCurrent()`
 * does not catch it because that render really was current when it started.
 */
function loadPhaseIfActive(phase: LoadPhase, msg: string, done = 0, total = 0): void {
  if (!loadActive) return;
  loadPhase(phase, msg, done, total);
}

/**
 * End the load: the single place that clears the busy flag and the indicator.
 * Pass the file identity the topbar should settle on, or omit it to leave
 * whatever identity is already there.
 */
function endLoad(identity?: string): void {
  // Only a load that is running has a "done": callers also end an idle state
  // (a preference change, a menu action), which has no start time of its own —
  // logging then reported the previous load's elapsed time with no label.
  if (logTimings && loadActive) {
    log('info', `⏱ done: ${identity ?? lastPhase?.msg ?? ''} — +${(performance.now() - loadTimingStart).toFixed(0)} ms`);
  }
  loadActive = false;
  lastPhase = null;
  if (formTicker !== null) { cancelAnimationFrame(formTicker); formTicker = null; }
  setControlsBusy(false);
  clearLoadIndicator();
  if (identity !== undefined) setFileIdentity(identity);
}

/**
 * Fast first-pass scan (PTR/FTR names, no die accumulation) across one or more
 * binary files, merging their test definitions into a single map. Used both for
 * the default largest-file scan and for the selector's "scan all files" toggle.
 * `dieCount` is the exact sum of dies across the scanned files. Returns null only
 * if every scan failed; a per-file failure is logged and skipped. The scanner
 * is chosen per file: a load may mix STDF and ATDF. (It used to be chosen once,
 * from the largest file, so "scan all files" ran the STDF scanner over any
 * ATDF in a mixed zip and dropped its tests from the list with a warning.)
 */
async function scanBinaryTests(filesToScan: FileHandle[]): Promise<{ testDefs: StdfTestNames; dieCount: number } | null> {
  // The first-pass scan's own cross-file merge. This was
  // `Object.assign(merged, result.testDefs)` — last-wins — under a comment
  // asserting "test numbers are the identity key", which is exactly the
  // assumption that does not hold across test programs: the selector then
  // listed test 1001 once, named by whichever file happened to scan last, and
  // the user chose it without being told the files disagree. Selection is by
  // NUMBER so the chosen data is unaffected, but the name they picked it by was
  // one of several. `unionTestDefs` gives a deterministic first-wins list and,
  // more importantly, reports the disagreement here — before the choice, rather
  // than after the load.
  const scanned: Array<{ fileName: string; testDefs: StdfTestNames }> = [];
  let dieCount = 0;
  let anyOk = false;
  for (const file of filesToScan) {
    loadPhase('reading', `Scanning ${file.name} for tests`);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      const result: ScanResult = isAtdfExt(effectiveFileExtension(file.name))
        ? await platform.atdfTestNames(file)
        : await platform.stdfTestNames(file);
      scanned.push({ fileName: file.name, testDefs: result.testDefs });
      dieCount += result.dieCount;
      anyOk = true;
      log('info', `${file.name}: ${Object.keys(result.testDefs).length} tests found, ${result.dieCount.toLocaleString()} dies`);
    } catch (e) {
      log('warn', `Test name scan failed for ${file.name}: ${errMsg(e)}`);
    }
  }
  if (!anyOk) {
    log('warn', 'Test name scan failed — parsing all tests');
    return null;
  }
  const { defs: merged, collisions } = unionTestDefs(scanned);
  logTestDefCollisions(collisions);
  return { testDefs: merged, dieCount };
}

/** What `runLoad` is given: this module's platform, logger, progress indicator and renderer, and the four dialogs as questions. */
const loadDeps: LoadDeps = {
  platform,
  log,
  loadPhase,
  endLoad,
  isBusy: () => busy,
  logTimed,
  logDecodeTime,
  logWarnings,
  logOverrideUnitNotes,
  logUnitConversions,
  logTestDefCollisions,
  logPassBinCollisions,
  scanBinaryTests,
  takeTestListPreload: () => { const text = pendingTestListPreload; pendingTestListPreload = null; return text; },
  derivedForSelector,
  adoptDerived,
  rememberFiles: addRecentFiles,
  clearViewForLoad,
  showEmptyState,
  renderWafers,
  ui: {
    mapping: (headers) => new Promise(resolve => {
      showMappingOverlay(headers,
        (mapping, binDefs) => resolve({ mapping, binDefs }),
        () => resolve(null),
        () => platform.pickTextFile('definitions', 'Select a bin definitions file to load').then(f => f?.content ?? null),
        {
          pick: () => pickDefinitionsFile('bins', 'Select a bin definitions file to load'),
          recents: () => recentDefinitionRows('bins'),
          recentNote: recentDefinitionsNote(),
          save: async csv => {
            const saved = await platform.saveTextFile(csv, 'bin-definitions.csv', 'definitions', 'Save bin definitions to a file');
            if (saved) addRecentDefinition({ kind: 'bins', name: saved.name, path: saved.path, content: csv });
          },
          onLog: log,
        },
      );
    }),
    selectTests: (req) => new Promise<SelectorResult>(resolve => {
      showTestSelectorOverlay(
        req.scopedDefs,
        (sel, overrides, derived) => resolve({ kind: 'confirm', selection: sel, overrides, derived }),
        () => resolve({ kind: 'cancel' }),
        {
          scanScope: req.scanScope,
          scanFileCount: req.scanFileCount,
          onScanAll: req.canScanAll ? (sel, overrides, derived) => resolve({ kind: 'scanAll', selection: sel, overrides, derived }) : undefined,
          initialSelection: req.initialSelection,
          testOverrides: req.testOverrides,
          derivedTests: req.derivedTests,
          preloadListText: req.preloadListText,
          capacity: req.capacity,
          onSave: async (saveEntries: TestListEntry[]) => {
            const csv = formatTestListCsv(saveEntries);
            const saved = await platform.saveTextFile(csv, 'test-definitions.csv', 'definitions', 'Save these test definitions to a file');
            // Remember what was just written: the list you build here is the one
            // you reload for the next dataset, so saving it should put it a click
            // away rather than back behind the file picker.
            if (saved) addRecentDefinition({ kind: 'tests', name: saved.name, path: saved.path, content: csv });
          },
          onLoad: () => pickDefinitionsFile('tests', 'Select a test definitions file to load'),
          recentLoads: () => recentDefinitionRows('tests'),
          recentNote: recentDefinitionsNote(),
          onLog: log,
          onAsk: (msg) => platform.confirm(msg),
        },
      );
    }),
    renameWafers: (entries) => new Promise(resolve => {
      showRenameOverlay(entries, (renamed) => resolve(renamed), () => resolve(null));
    }),
    confirmAppend: ({ incoming, existing }) => new Promise(resolve => {
      showAppendConfirm({ incoming, existing, onConfirm: () => resolve(true), onCancel: () => resolve(false) });
    }),
  },
};

/**
 * Load `files` — see loadPipeline.ts `runLoad` for the flow and `loadDeps` for what it is given.
 * `continuesCurrentLoad`: this call is the next step of a load that is ALREADY running (the file
 * picker opened under `loadPhase('waiting', …)` and is now handing its files on), not a new one.
 */
function handleFiles(files: FileHandle[], isAppend: boolean, continuesCurrentLoad = false): Promise<void> {
  return runLoad(files, isAppend, continuesCurrentLoad, loadDeps);
}

/**
 * Applies files/tests/splits resolved from CLI args — either this process's
 * own argv/stdin at launch, or argv forwarded from a second `tsmap <files>`
 * launch via the single-instance plugin (see the `cli-open-files` listener
 * below). `--splits`/`--tests` reuse the exact seed/preload mechanisms the
 * "Load sample data" flow and the test selector's own "Load definitions" button
 * already use — nothing here is a new, silent code path.
 *
 * `--url`/`--url-format` never reach here as such: the Rust side resolves
 * the URL to a real local file *before* the frontend ever runs (see
 * fetch_url.rs's module doc), so a successful fetch is already an ordinary
 * entry in `args.files`, indistinguishable from a path the user typed
 * directly. `args.urlError` is the one trace of it — set only when that
 * resolution failed, surfaced the same non-fatal way a bad `--splits`/
 * `--tests` file already is.
 */
async function applyCliArgs(args: CliStartupArgs): Promise<void> {
  let binsChanged = false;
  if (args.urlError) {
    log('error', `Failed to fetch --url: ${args.urlError}`);
  }
  if (args.splits) {
    try {
      pendingSampleSplitSeed = parseSplitsCsv(await platform.readTextFile(args.splits));
    } catch (e) {
      log('error', `Failed to read splits file "${args.splits}": ${errMsg(e)}`);
    }
  }
  // The setup file comes before the individual flags below it, so `--setup site.csv --retests best` is the site's
  // setup with one change. Session only, like each of the flags it stands for.
  let setupChanged = false;
  if (args.setup) {
    try {
      const s = parseSetupFile(await platform.readTextFile(args.setup), (line, msg) => log('warn', `Setup line ${line}: ${msg}`));
      const stated = describeSetup(s);
      if (stated.length === 0) log('warn', `Setup file "${args.setup}" states no settings tsmap could read`);
      else {
        setupChanged = applySetup(s, false);
        log('info', `Setup loaded from --setup: ${stated.join(', ')}`);
      }
    } catch (e) {
      log('error', `Failed to read setup file "${args.setup}": ${errMsg(e)}`);
    }
  }
  if (args.bins) {
    try {
      const entries = parseBinDefsFile(await platform.readTextFile(args.bins), (line, msg) => log('warn', `Bin definitions line ${line}: ${msg}`));
      if (entries.length === 0) log('warn', `Bin definitions file "${args.bins}" contained no valid rows`);
      else if (args.files.length > 0) pendingCliBins = entries;   // for the load this launch starts, and no other
      else if (session.wafers.length > 0) { applyBinEntriesToSession(entries); binsChanged = true; }
      else log('warn', '--bins ignored: it needs a data file in the same command, or a lot that is already open');
    } catch (e) {
      log('error', `Failed to read bin definitions file "${args.bins}": ${errMsg(e)}`);
    }
  }
  if (args.tests) {
    try {
      pendingTestListPreload = await platform.readTextFile(args.tests);
    } catch (e) {
      log('error', `Failed to read tests file "${args.tests}": ${errMsg(e)}`);
    }
  }
  // Not seeded for the next load like tests/splits: the plots join the saved ones now. A load below
  // then builds with them; with no files, whatever is already open is re-rendered to show them.
  let plotsChanged = false;
  if (args.plots) {
    try {
      plotsChanged = adoptPlotsFile(await platform.readTextFile(args.plots));
    } catch (e) {
      log('error', `Failed to read charts file "${args.plots}": ${errMsg(e)}`);
    }
  }
  // Unlike splits/tests above, these are scalars applied directly rather than
  // seeded-then-consumed at render time — they're not tied to matching
  // per-wafer IDs, so there's nothing to wait for. Set before handleFiles
  // below, so the very first render already reflects them.
  //
  // --wafer-diameter falls back to the already-persisted waferDiameterMm
  // (not just args.waferDiameter) so a launch with only --edge-exclusion
  // still applies cleanly when a diameter was already pinned in a previous
  // session — the gate (normalizeWaferGeometry) only fires when NEITHER
  // source has one, not merely because this launch's argv didn't repeat it.
  if (args.waferDiameter != null || args.edgeExclusion != null) {
    const { geometry, exclusionDropped } = resolveCliGeometry(args, { diameterMm: waferDiameterMm, edgeExclusionMm });
    if (exclusionDropped) {
      log('warn', '--edge-exclusion ignored: no wafer diameter is set — pass --wafer-diameter too, or set one via Setup ▾ → Diameter & edge exclusion… first');
    }
    // Session only: not written to storage, so the saved geometry survives the launch.
    waferDiameterMm = geometry.diameterMm;
    edgeExclusionMm = geometry.edgeExclusionMm;
  }
  // The stepper field is session-only the same way: normalizeReticle is the one gate, so a value the dialog would refuse is
  // refused here too, and nothing is written to the saved setting.
  let reticleChanged = false;
  if (args.reticle != null) {
    const given = normalizeReticle(args.reticle);
    if (given === undefined) log('warn', '--reticle ignored: not a usable stepper field');
    else { if (reticle === undefined) reticleGridShown = undefined; reticle = given; reticleChanged = true; }
  }
  // Session only too; the Rust side has already refused a name that is not a policy.
  let retestsChanged = false;
  if (args.retests != null) {
    const given = normalizeRetestPolicy(args.retests);
    retestsChanged = given !== retestPolicy;
    retestPolicy = given;
  }
  if (args.files.length === 0) {
    if ((plotsChanged || reticleChanged || retestsChanged || binsChanged || setupChanged) && session.wafers.length > 0) rerenderCurrentLot('Rendering');
    return;
  }
  const files: FileHandle[] = args.files.map(p => ({
    name: basename(p),
    bytes: new Uint8Array(0),
    path: p,
  }));
  // The bins were read for this launch's files. Whether that load finished, was cancelled or failed, they are not kept for
  // a later, unrelated one.
  void handleFiles(files, false).finally(() => { pendingCliBins = null; });
}

// ── Open / Add buttons ────────────────────────────────────────────────────────

// Above this many files picked in one go, Open files/Add files offers to
// route the batch into Filter files… instead of parsing it straight away —
// large picks are exactly the case that tool exists for, and offering it
// up front saves parsing a batch the user only wanted to narrow down.
const FILTER_OFFER_THRESHOLD = 5;

/** Returns true if the offer was accepted and the filter dialog now owns the
 *  files (caller must not also call handleFiles); false if declined or the
 *  batch was too small to offer. Called with `busy` still true from the
 *  picker wait, so the confirm dialog can't be raced by a second pick.
 *
 *  Takes `PickedFile`s rather than `FileHandle`s so the offer can be made
 *  *before* any bytes are read on web — routing a 200-file batch into the
 *  filter table shouldn't first materialise all 200 (see `PickedFile`). */
async function offerFilterFirst(picked: PickedFile[], isAppend: boolean): Promise<boolean> {
  if (picked.length <= FILTER_OFFER_THRESHOLD) return false;
  loadPhase('waiting', 'Waiting for confirmation');
  const wantsFilter = await platform.confirm(
    `You selected ${picked.length} files. Filter them first before ${isAppend ? 'adding' : 'loading'}?`,
  );
  if (!wantsFilter) return false;
  endLoad();
  void openFileFilterDialog(platform, {
    onConfirmedLoad: (chosen, chosenAppend) => handleFiles(chosen, chosenAppend),
    isAppend,
    confirm: (msg) => platform.confirm(msg),
    log,
    timingsOn: () => logTimings,
    onExpanding: (msg) => { if (msg) loadPhase('reading', msg); else endLoad(); },
  }, picked);
  return true;
}

/**
 * The "where?" entry: pick a folder, then let the filter table answer "which?".
 *
 * This is the whole point of having it. Picking files in the OS dialog and then
 * filtering them in the table meant answering the same question twice — the
 * native dialog asked which files, and the table asked again. A folder picker
 * asks something the table cannot ("where should I look"), so the two steps
 * stop overlapping.
 *
 * Subfolders are opt-in and only offered when there are any: a recursive walk
 * of a mistaken pick (a home directory, a network mount) is the one thing here
 * that could take real time, so it is never the silent default. On the web
 * there is no choice to offer — both browser paths deliver the whole subtree in
 * one go (`webkitdirectory` by definition, and the File System Access walk
 * because a second prompt cannot be avoided by descending lazily) — so the
 * prompt is desktop-only by construction.
 */
/** Scan one or more dropped folders into the filter table. Shares the whole
 *  tail of `scanFolderAndFilter` — subfolder prompt, truncation notice, empty
 *  result — via `openScanInFilter`; only the "how did we get a folder" half
 *  differs (a drop, versus a native picker). */
async function scanDroppedFolders(dirs: string[]) {
  if (busy || !platform.rescanFolder) return;
  loadPhase('reading', `Scanning ${dirs.length === 1 ? 'folder' : `${dirs.length} folders`}`);
  const scans: FolderScan[] = [];
  for (const d of dirs) {
    try {
      const scan = await platform.rescanFolder(d, false);
      if (scan) scans.push(scan);
    } catch (e) {
      log('error', `Could not scan "${d}": ${errMsg(e)}`);
    }
  }
  if (scans.length === 0) { endLoad(); return; }
  // A dropped folder always replaces, matching a dropped file — drag-and-drop
  // has no way to express "append", and inventing one silently would be worse
  // than the Add files button already being there for that.
  await openScanInFilter(mergeScans(scans), false);
}

/** Combine several folder scans into one listing, de-duplicating by path — two
 *  dropped folders can legitimately contain the same file via a symlink. */
function mergeScans(scans: FolderScan[]): FolderScan {
  const seen = new Set<string>();
  const files: FileHandle[] = [];
  for (const s of scans) {
    for (const f of s.files) {
      const key = f.path ?? f.name;
      if (seen.has(key)) continue;
      seen.add(key);
      files.push(f);
    }
  }
  return {
    dirPath: scans[0].dirPath,
    dirName: scans.length === 1 ? scans[0].dirName : `${scans.length} folders`,
    files,
    hasSubdirs: scans.some(s => s.hasSubdirs),
    truncated: scans.some(s => s.truncated),
  };
}

/** The shared tail: offer subfolders where relevant, report a capped or empty
 *  scan, then hand the result to the filter table. */
async function openScanInFilter(scan: FolderScan, isAppend: boolean) {
  if (scan.hasSubdirs && platform.rescanFolder && scan.dirPath) {
    loadPhase('waiting', 'Waiting for confirmation');
    const deep = await platform.confirm(`"${scan.dirName}" has subfolders. Include them in the scan?`);
    if (deep) {
      loadPhase('reading', 'Scanning subfolders');
      try { scan = await platform.rescanFolder(scan.dirPath, true) ?? scan; }
      catch (e) { log('error', `Subfolder scan failed: ${errMsg(e)}`); }
    }
  }
  if (scan.truncated) {
    log('info', `Folder scan stopped at a safety limit — showing the first ${scan.files.length} files found. Narrow the folder to see the rest.`);
  }
  if (scan.files.length === 0) {
    log('error', `No wafer test data files found in "${scan.dirName}".`);
    endLoad();
    return;
  }
  log('info', `Scanning ${scan.files.length} file${scan.files.length === 1 ? '' : 's'} from "${scan.dirName}"…`);
  endLoad();
  void openFileFilterDialog(platform, {
    onConfirmedLoad: (chosen, chosenAppend) => handleFiles(chosen, chosenAppend),
    isAppend,
    confirm: (msg) => platform.confirm(msg),
    log,
    timingsOn: () => logTimings,
    onExpanding: (msg) => { if (msg) loadPhase('reading', msg); else endLoad(); },
  }, scan.files.map(pickedFromHandle));
}

let closePickMenu: (() => void) | null = null;

/**
 * The menu behind Open/Add — "how should I find the files?", for a verb the
 * button has already answered.
 *
 * This is the whole reason the toolbar has two buttons rather than three. The
 * old "Filter files…" was a third sibling that answered a *different* question
 * from its neighbours (how to pick, not what to do), so it read as a third
 * operation and then had to re-ask the verb at the end. Keeping the verb on the
 * button and putting the picking method in its menu separates the two axes
 * without a button per combination.
 */
/** Loads a bundled sample lot through the normal load pipeline, with its splits when it has them. */
async function loadSample(lot: SampleLot): Promise<void> {
  if (busy) return;
  try {
    const file = await platform.getSampleFile(lot);
    // Best-effort: a missing/failed splits fetch shouldn't block the load
    // itself, so this deliberately doesn't throw — the lot is still a
    // perfectly good demo without its splits.
    const splitsCsv = await platform.getSampleSplitsCsv(lot).catch(() => null);
    if (splitsCsv) pendingSampleSplitSeed = parseSplitsCsv(splitsCsv);
    handleFiles([file], false);
  } catch (e) {
    log('error', `Failed to load sample data: ${errMsg(e)}`);
  }
}

/** One menu row per sample lot, each saying what it shows: shared by the start screen and Open files ▾. */
function appendSampleRows(popup: HTMLElement, close: () => void): void {
  for (const lot of Object.keys(SAMPLE_LOTS) as SampleLot[]) {
    popup.appendChild(makeMenuRow(close, {
      label: SAMPLE_LOTS[lot].label, hint: SAMPLE_LOTS[lot].hint, enabled: !busy,
      onClick: () => { void loadSample(lot); },
    }));
  }
}

function openPickMenu(anchor: HTMLElement, isAppend: boolean) {
  if (closePickMenu) { closePickMenu(); return; }
  anchor.setAttribute('aria-expanded', 'true');
  closePickMenu = openAnchoredMenu(
    anchor,
    {
      stack: true, minWidth: '300px', maxWidth: '420px', menu: { label: isAppend ? 'Add files' : 'Open files' },
      onClose: () => { closePickMenu = null; anchor.setAttribute('aria-expanded', 'false'); },
    },
    (popup, close) => {
      popup.appendChild(makeMenuRow(close, {
        label: 'Choose files…',
        hint: 'Pick individual files in the usual dialog',
        enabled: !busy,
        onClick: () => startFilePick(isAppend),
      }));
      popup.appendChild(makeMenuRow(close, {
        label: 'Scan a folder…',
        hint: 'Read every wafer-map file in a folder, then filter by lot metadata and pick from a table'
          + (isTauri ? '' : ` ${NO_UPLOAD_NOTE}`),
        enabled: !busy,
        onClick: () => { void scanFolderAndFilter(isAppend); },
      }));

      // The sample lots replace what is open, so they are offered under Open only.
      if (!isAppend) {
        appendMenuHeading(popup, 'Sample data');
        appendSampleRows(popup, close);
      }

      // Recent files are a third way to answer "which file" — the same question
      // this caret exists for — so they belong here rather than behind a
      // separate toolbar button. Deliberately only under Open: reopening a
      // recent replaces the current data (see buildRecentRows), and offering
      // them under Add would promise an append-from-recent that does not exist.
      //
      // Desktop only, because reopening needs a native path.
      if (isAppend || !isTauri || getRecentFiles().length === 0) return;

      appendMenuHeading(popup, 'Recent');

      // Re-entrant: removing the last entry from inside a row closes the menu.
      const rebuild = () => {
        popup.querySelector('.recent-rows')?.remove();
        if (getRecentFiles().length === 0) { close(); return; }
        const rows = buildRecentRows(close, rebuild);
        rows.classList.add('recent-rows');
        popup.appendChild(rows);
      };
      rebuild();
    },
  );
}

/**
 * The reassurance shown wherever a folder scan is offered in the browser.
 *
 * Needed because the browser talks over us at the worst moment. Firefox and
 * Safari have no `showDirectoryPicker`, so tsmap falls back to an
 * `<input webkitdirectory>` there, which Chrome and the others label "Open
 * file" / "Upload" and follow with "Upload N files to this site?" — the
 * browser's own voice, at the one moment the user is paying attention, flatly
 * contradicting the promise the whole product rests on. Those strings are the
 * browser's and cannot be changed from the page (see the notes above
 * `pickFolderViaHandle` in platform.ts for the half we CAN fix).
 *
 * So tsmap says it plainly itself, in the places the user is looking before and
 * during that prompt. Desktop has no such problem and gets no such line —
 * reassurance nobody needed reads as protesting too much.
 */
const NO_UPLOAD_NOTE = 'Folders are read in your browser — no files are uploaded.';

async function scanFolderAndFilter(isAppend: boolean) {
  if (busy) return;
  // Kept short: #file-label is nowrap with an ellipsis and shrinks on a narrow
  // window, so the reassurance has to survive being clipped. The full sentence
  // is on the empty state and both menu hints.
  loadPhase('waiting', isTauri ? 'Waiting for folder selection' : 'Waiting for folder selection — nothing is uploaded');
  let scan;
  try {
    scan = await platform.pickFolder(
      isAppend ? 'Select a folder to scan and add from' : 'Select a folder to scan and load from',
    );
  } catch (e) {
    log('error', `Folder picker failed: ${errMsg(e)}`);
    endLoad();
    return;
  }
  if (!scan) { endLoad(); return; }
  await openScanInFilter(scan, isAppend);
}

async function pickAndHandle(isAppend: boolean) {
  if (busy) return;
  loadPhase('waiting', 'Waiting for file selection');
  let files: FileHandle[];
  try {
    files = await platform.pickFiles(isAppend
      ? 'Select one or more wafer test data files to add'
      : 'Select one or more wafer test data files to open');
  } catch (e) {
    log('error', `File picker failed: ${errMsg(e)}`);
    endLoad();
    return;
  }
  if (files.length === 0) {
    endLoad();
    return;
  }
  if (await offerFilterFirst(files.map(pickedFromHandle), isAppend)) return;
  handleFiles(files, isAppend, true);
}

/** Start the ordinary "pick individual files" flow for a verb. Assigned below
 *  per platform — desktop goes through the native dialog, the browser through
 *  the hidden `#file-input` (whose click must stay in the user-gesture chain).
 *  Both toolbar menus' "Choose files…" row calls this,
 *  so the menu is not silently desktop-only. */
let startFilePick: (isAppend: boolean) => void = () => {};

if (isTauri) {
  startFilePick = (isAppend) => { void pickAndHandle(isAppend); };
} else {
  // On web, trigger the native file input synchronously from the click event
  // so the browser treats it as a user gesture (async calls block the picker).
  const fileInput = document.getElementById('file-input') as HTMLInputElement;
  // From the one list every picker uses, not restated in index.html.
  fileInput.accept = DATA_PICKER_EXTENSIONS.map(e => `.${e}`).join(',');
  let appendOnPick = false;
  // The topbar label used to be captured here and restored afterwards, because
  // the busy message overwrote it. It carries the file identity only now, so
  // there is nothing to save and nothing to put back.

  const handlePicked = async (rawFiles: File[]): Promise<void> => {
    if (rawFiles.length === 0) { endLoad(); return; }
    // Offer the filter route before reading a single byte — a batch big enough
    // to be worth filtering is exactly the one not worth materialising first.
    const picked = rawFiles.map(pickedFromWebFile);
    if (await offerFilterFirst(picked, appendOnPick)) return;
    const files = await Promise.all(picked.map(materializePicked));
    handleFiles(files, appendOnPick, true);
  };

  fileInput.addEventListener('change', () => {
    const rawFiles = Array.from(fileInput.files ?? []);
    fileInput.value = '';  // reset so same file can be re-picked
    void handlePicked(rawFiles);
  });

  // Unlike `change`, the native file input fires no event at all when the
  // dialog is dismissed without picking a file (Cancel / Esc / the dialog's
  // own close button) — without this listener, `busy` stays true forever and
  // the toolbar is stuck showing "Waiting for file selection…". `cancel`
  // (Chrome 113+, Firefox 121+, Safari 16.4+) fires in exactly that case.
  fileInput.addEventListener('cancel', () => endLoad());

  startFilePick = (isAppend) => {
    if (busy) return;
    appendOnPick = isAppend;
    loadPhase('waiting', 'Waiting for file selection');
    // Chromium: a picker that reopens at the last data folder (see
    // DialogPurpose). Decided synchronously — both pickers need the click's
    // user gesture, so there is no trying one and falling back to the other.
    if (canPickWebFilesByPurpose()) {
      void pickWebFilesByPurpose('data', DATA_PICKER_EXTENSIONS, true).then(handlePicked);
      return;
    }
    fileInput.click();
  };

}

// Platform-independent: both rows the caret menu offers work on either platform
// (`startFilePick` is assigned above, `scanFolderAndFilter` handles both), so
// this is wired once rather than inside each branch — which is how the carets
// ended up desktop-only on the first attempt.
openBtn.addEventListener('click', () => openPickMenu(openBtn, false));
addBtn.addEventListener('click', () => openPickMenu(addBtn, true));

resetBtn.addEventListener('click', () => {
  if (session.wafers.length === 0) return;
  endLoad();
  showEmptyState();
});

/**
 * Capacity figures for the "Tests…" selector's memory advisory, derived
 * from what's already loaded rather than from a fresh scan. `dieCount` is the
 * real total across the current wafers; `totalTests` is the widest test list we
 * know about (the first-pass scan if there was one, else the loaded defs), so
 * the "n of N" framing matches the list the selector is actually showing.
 * Returns undefined when there are no dies, which suppresses the advisory
 * rather than showing a meaningless zero.
 */
function filterCapacity(): { dieCount: number; totalTests: number; isWebBuild: boolean } | undefined {
  const dieCount = session.wafers.reduce((n, w) => n + w.results.count, 0);
  if (dieCount === 0) return undefined;
  const totalTests = Object.keys(session.testNames ?? session.testDefs).length;
  // The value ceiling is a browser-only limit — see webValueBudgetWarning.
  return { dieCount, totalTests, isWebBuild: !isTauri };
}

/** "Tests…" — re-run the test selector against the loaded lot and
 *  re-parse. Reached from the Setup ▾ menu (`openLotMenu`); a named function
 *  rather than an inline listener so the menu row can call it directly. */
async function openFilterTests() {
  if (busy || Object.keys(session.testDefs).length === 0) return;
  const overrideUnitNotes: OverrideUnitNote[] = [];
  // For CSV/JSON (no binary files), we only support in-memory filtering — no re-parse available.
  // For STDF/ATDF we use session.testNames from the first-pass scan (may re-parse if user adds tests).
  const selectorTestDefs: StdfTestNames = session.testNames ?? session.testDefs;

  // Both of these are assigned exactly once, on the single 'confirm' path that
  // breaks out of filterLoop below — the 'cancel' path returns and 'scanAll'
  // loops again, so there is no route past the loop that leaves them unset.
  // Declared without initializers so that stays true by construction rather
  // than being masked by a placeholder value nothing ever reads.
  let filterTestOverrides: Map<number, TestOverride>;
  let testSelection: number[];
  let scopedDefs = selectorTestDefs;
  let carrySelection: number[] = Object.keys(session.testDefs).map(Number);
  // Seed with any overrides already baked into session.testDefs (from the
  // initial load's rename/limit-load) but not reflected in selectorTestDefs
  // (the original first-pass scan) — otherwise an override applied earlier
  // would appear to have silently reverted when the selector reopens here.
  let carryOverrides = new Map<number, TestOverride>();
  let carryDerived: DerivedSelection = derivedForSelector();
  for (const [key, def] of Object.entries(session.testDefs)) {
    const scanned = selectorTestDefs[key];
    if (scanned) {
      const diff = diffTestOverride(def, scanned);
      if (diff) carryOverrides.set(Number(key), diff);
    }
  }

  filterLoop: for (;;) {
    // Offer "scan all" only if this is a multi-file binary load not already widened.
    const canScanAll = session.binaryFiles.length > 1 && session.binaryScanScope === 'largest';
    const result = await new Promise<{ kind: 'confirm'; selection: number[]; overrides: Map<number, TestOverride>; derived: DerivedSelection }
                                   | { kind: 'cancel' }
                                   | { kind: 'scanAll'; selection: number[]; overrides: Map<number, TestOverride>; derived: DerivedSelection }>(resolve => {
      showTestSelectorOverlay(
        scopedDefs,
        (sel, overrides, derived) => resolve({ kind: 'confirm', selection: sel, overrides, derived }),
        () => resolve({ kind: 'cancel' }),
        {
          scanScope: session.binaryFiles.length > 1 ? session.binaryScanScope : undefined,
          scanFileCount: session.binaryFiles.length,
          onScanAll: canScanAll ? (sel, overrides, derived) => resolve({ kind: 'scanAll', selection: sel, overrides, derived }) : undefined,
          initialSelection: [...carrySelection, ...carryDerived.selected],
          testOverrides: carryOverrides,
          derivedTests: carryDerived.tests,
          // `capacity` and `onAsk` were previously passed only on the initial
          // load, which had it exactly backwards: this path is the one that can
          // WIDEN a selection and force a full re-parse, so it's the only one
          // where the memory advisory can warn about something the user is
          // about to do. Die count comes from what's already in memory — no
          // rescan needed. `onAsk` keeps the "very large selection" prompt on
          // the themed platform dialog instead of falling back to a bare
          // window.confirm on one path and not the other.
          capacity: filterCapacity(),
          // Same definitions plumbing as the first-load selector — this path had
          // been left on raw platform calls, so the recents list simply did not
          // appear on the one screen a returning user reaches most often.
          onSave: async (entries: TestListEntry[]) => {
            const csv = formatTestListCsv(entries);
            const saved = await platform.saveTextFile(csv, 'test-definitions.csv', 'definitions', 'Save these test definitions to a file');
            if (saved) addRecentDefinition({ kind: 'tests', name: saved.name, path: saved.path, content: csv });
          },
          onLoad: () => pickDefinitionsFile('tests', 'Select a test definitions file to load'),
          recentLoads: () => recentDefinitionRows('tests'),
          recentNote: recentDefinitionsNote(),
          // Reopening an existing lot is not an import: narrowing or relabelling
          // applies in memory, and only widening re-reads the files.
          confirmLabel: (n) => (n === 0 ? 'Apply: bin data only' : `Apply to ${n} test${n !== 1 ? 's' : ''}`),
          onLog: log,
          onAsk: (msg) => platform.confirm(msg),
        },
      );
    });

    if (result.kind === 'cancel') return;

    if (result.kind === 'scanAll') {
      carrySelection = result.selection;
      carryOverrides = result.overrides;
      carryDerived = result.derived;
      const scan = await scanBinaryTests(session.binaryFiles);
      if (scan) {
        scopedDefs = scan.testDefs;
        session.testNames = scan.testDefs;
        session.binaryScanScope = 'all';
        log('info', `Scanned all ${session.binaryFiles.length} files: ${Object.keys(scan.testDefs).length} tests total`);
      }
      endLoad();
      continue filterLoop;
    }

    // A test number the loaded files disagree about does NOT identify one test,
    // so an override for it cannot be applied honestly — writing one name/unit
    // across two different measurements is the conflation the whole per-file
    // definitions path exists to stop. Refused individually, named, and the rest
    // still applies.
    //
    // A LIMITS disagreement is deliberately not refused: an explicit limit is
    // the user stating the spec, which resolves the ambiguity rather than hiding
    // it, and once every file agrees wmap stops withholding capability.
    //
    // This guard used to live only in the lightweight "Test definitions…"
    // dialog. Folding that dialog into this one would have dropped it silently,
    // leaving the surviving door the unguarded one.
    const blocked = new Set(session.testDefCollisions.filter(c => c.kind !== 'limits').map(c => c.testNumber));
    const refused = [...result.overrides.keys()].filter(n => blocked.has(String(n)));
    filterTestOverrides = new Map(
      [...result.overrides].filter(([n]) => !blocked.has(String(n))),
    );
    if (refused.length > 0) {
      log('error', `Not applied to test${refused.length !== 1 ? 's' : ''} ${refused.join(', ')} — the `
        + 'loaded files disagree about what this test number measures, so one definition cannot '
        + 'describe it. Load those files separately to define it.');
    }
    testSelection = result.selection;
    if (session.testProgram) rememberSelection(session.testProgram, testSelection);
    adoptDerived(result.derived);
    break;
  }

  // If the new selection is a subset of already-loaded tests, filter in memory —
  // no re-parse needed. CSV/JSON always use in-memory path (no re-parse available).
  const loadedTestNumbers = new Set(Object.keys(session.testDefs).map(Number));
  const needsReparse = session.binaryFiles.length > 0 && testSelection.some(n => !loadedTestNumbers.has(n));

  if (!needsReparse) {
    const keepSet = new Set(testSelection);
    const filteredWafers = session.wafers.map(w => ({
      ...w,
      results: keepTests(w.results, keepSet),
    }));
    const filteredDefs: Record<string, TestDef> = {};
    for (const key of Object.keys(session.testDefs)) {
      if (keepSet.has(Number(key))) filteredDefs[key] = session.testDefs[key];
    }
    applyTestOverrides(filteredDefs, filterTestOverrides, overrideUnitNotes);
    log('info', `Test filter: ${testSelection.length} of ${Object.keys(selectorTestDefs).length} tests (in-memory)`);
    // The per-source defs are filtered by the same selection — leaving them
    // whole would hand wmap tests the user has just removed, so the map's mode
    // menu and the Insights selectors would still offer them.
    const filteredBySource = new Map<WaferSource, FileDefs>();
    for (const [source, fd] of session.defsBySource) {
      const kept: Record<string, TestDef> = {};
      for (const key of Object.keys(fd.testDefs)) if (keepSet.has(Number(key))) kept[key] = fd.testDefs[key];
      applyTestOverrides(kept, filterTestOverrides, overrideUnitNotes);
      // passHbins is untouched: which TESTS are selected says nothing about how
      // the file classifies its bins.
      filteredBySource.set(source, { testDefs: kept, passHbins: fd.passHbins });
    }
    logOverrideUnitNotes(overrideUnitNotes);
    // Bin catalog/pass-bins describe the whole file's HBR/SBR, independent of
    // which tests are selected — carry the existing values through unchanged
    // rather than defaulting to "none" (renderWafers' default for an omitted
    // binInfo param).
    renderWafers(
      filteredWafers,
      session.fileName,
      filteredDefs,
      { hbinDefs: session.hbinDefs, sbinDefs: session.sbinDefs, passHbins: session.passHbins },
      filteredBySource,
    );
    return;
  }

  // New selection adds tests not in the current load — must re-parse.
  const entries: FileWaferEntry[] = [];
  for (const file of session.binaryFiles) {
    const fileExt = effectiveFileExtension(file.name);
    loadPhase('parsing', `Parsing ${file.name}`);
    try {
      const raw = await logTimed('parse (Rust parse, columnar encode, IPC, decode)', () => isAtdfExt(fileExt)
        ? platform.parseAtdfFiltered(file, testSelection)
        : platform.parseStdfFiltered(file, testSelection));
      logDecodeTime();
      const parsed = await logTimed('rustToLocal (JS reconstruction)', () => rustToLocal(raw, file.name));
      applyTestSelection(parsed, testSelection, session.testNames, filterTestOverrides, overrideUnitNotes, true);
      entries.push({ filePath: file.path ?? file.name, fileName: file.name, parsed });
      log('info', `Re-parsed ${file.name}: ${parsed.wafers.length} wafer${parsed.wafers.length !== 1 ? 's' : ''} (${testSelection.length} tests)`);
      logWarnings(parsed);
    } catch (e) {
      log('error', `Failed to re-parse ${file.name}: ${errMsg(e)}`);
    }
  }

  if (entries.length === 0) {
    endLoad(`${session.wafers.length} wafers loaded`);
    return;
  }
  logOverrideUnitNotes(overrideUnitNotes);
  logUnitConversions(harmoniseTestUnits(entries));

  // Stamp one WaferSource per entry, shared by reference across that entry's
  // wafers — the same guarantee `buildRenameRows` gives on the load path. This
  // path previously produced wafers with NO provenance at all, so a re-parse
  // silently lost both the per-file WCR geometry (`wcrFor`) and, now, the
  // per-file test defs.
  const reparsedBySource = new Map<WaferSource, FileDefs>();
  const allWafers: WaferData[] = [];
  for (const e of entries) {
    const source = makeWaferSource(e.parsed.meta, e.fileName, e.parsed.wafers);
    reparsedBySource.set(source, { testDefs: e.parsed.testDefs, passHbins: e.parsed.passHbins });
    for (const w of e.parsed.wafers) allWafers.push({ ...w, source });
  }
  const reparsed = unionTestDefs(entries.map(e => ({ fileName: e.fileName, testDefs: e.parsed.testDefs })));
  logTestDefCollisions(reparsed.collisions);
  const reparsedBins = unionBinInfo(entries.map(e => ({ ...e.parsed, fileName: e.fileName })));
  logPassBinCollisions(reparsedBins.collisions);
  renderWafers(
    allWafers,
    entries.length === 1 ? entries[0].fileName : `${entries.length} files`,
    reparsed.defs,
    { hbinDefs: reparsedBins.hbinDefs, sbinDefs: reparsedBins.sbinDefs, passHbins: reparsedBins.passHbins },
    reparsedBySource,
  );
}


function openSplitsDialog() {
  if (session.wafers.length === 0) return;
  showSplitsModal(session.wafers, {
    onSave: async (csv) => {
      const saved = await platform.saveTextFile(csv, 'wafer-splits.csv', 'definitions', 'Save wafer splits to a file');
      if (saved) addRecentDefinition({ kind: 'splits', name: saved.name, path: saved.path, content: csv });
    },
    onLoad: () => pickDefinitionsFile('splits', 'Select a wafer splits file to load'),
    persistable: splitsFingerprint(session.wafers) !== null,
    onLog: log,
    onAsk: (msg) => platform.confirm(msg),
    showSplitSuffix,
    onToggleSuffix: (show) => { showSplitSuffix = show; },
    onChange: () => {
      saveSplits(session.wafers);
      rerenderCurrentLot('Rendering');
    },
  });
}

// Three-tier hint for the dialog's pre-fill/disagreement caption — see
// InferredDiameterHint's doc. WCR (this file's own recorded geometry) wins
// over wmap's own inference; the inference tier is only trusted when
// buildWaferMap actually resolved real physical units (`units === 'mm'`) —
// otherwise `.wafer.diameter` is a dimensionless grid-step count, not
// millimetres (see waferGeometry.ts's module doc), and must never be shown
// as one.
function inferredWaferDiameterHint(): InferredDiameterHint {
  if (session.wafers.length === 0) return { source: 'none' };
  const wcr = wcrGeometryFrom(session.wafers[0].source);
  if (wcr?.waferConfig.diameter !== undefined) {
    return { source: 'wcr', diameter: wcr.waferConfig.diameter };
  }
  // Throwaway call with no waferConfig override, purely to read back
  // .wafer.diameter/.units/.inference.wafer.confidence — diameter inference
  // only reads die X/Y positions, so testDefs/metadata are irrelevant here.
  const waferMap = buildWaferMap({ results: session.wafers[0].results });
  if (waferMap.units !== 'mm') return { source: 'none' };
  return {
    source: 'inferred',
    diameter: waferMap.wafer.diameter,
    confidencePercent: Math.round(waferMap.inference.wafer.confidence * 100),
  };
}

// Same pattern as openSplitsDialog's onChange above: waferDiameterMm/
// edgeExclusionMm feed directly into buildWaferMap (both call sites), so
// cachedLotStats — which memoizes buildLotStatsSummary's own buildWaferMap
// output — must be invalidated before re-rendering, or the gallery path
// would silently keep showing the pre-change geometry.
function openWaferGeometryDialog() {
  if (session.wafers.length === 0) return;
  const current: WaferGeometry = { diameterMm: waferDiameterMm, edgeExclusionMm };
  showWaferGeometryDialog(current, inferredWaferDiameterHint(), (geometry) => {
    const normalized = setWaferGeometry(geometry);
    waferDiameterMm = normalized.diameterMm;
    edgeExclusionMm = normalized.edgeExclusionMm;
    rerenderCurrentLot('Rendering');
  });
}

function openValueFilterDialog() {
  showValueFilterDialog(valueFilterMode, (next) => {
    valueFilterMode = setValueFilter(next);
    rerenderCurrentLot('Rendering');
  });
}

/** The lot-independent settings as they stand — what **Setup file…** saves. */
function currentSetup(): SetupSettings {
  return {
    waferDiameterMm,
    edgeExclusionMm: waferDiameterMm === undefined ? undefined : edgeExclusionMm,
    reticle,
    retestPolicy,
    valueFilter: valueFilterMode,
  };
}

/**
 * Applies the settings a setup file states, each through the module that owns it, so a value a dialog would refuse is
 * refused here. `persist` writes them as the dialogs do (a load in the app); without it they hold for this session only
 * (`--setup`, like the flags it stands for). A setting the file does not state is left as it is. Returns whether
 * anything changed; the caller re-renders.
 */
function applySetup(s: SetupSettings, persist: boolean): boolean {
  let changed = false;
  if (s.waferDiameterMm !== undefined || s.edgeExclusionMm !== undefined) {
    const geometry = normalizeWaferGeometry(s.waferDiameterMm ?? waferDiameterMm, s.edgeExclusionMm ?? edgeExclusionMm);
    if (s.edgeExclusionMm !== undefined && geometry.edgeExclusionMm === undefined) {
      log('warn', 'Setup: the edge exclusion was ignored because no wafer diameter is set — the file needs a waferDiameter, or set one via Setup ▾ → Diameter & edge exclusion… first');
    }
    changed ||= geometry.diameterMm !== waferDiameterMm || geometry.edgeExclusionMm !== edgeExclusionMm;
    const kept = persist ? setWaferGeometry(geometry) : geometry;
    waferDiameterMm = kept.diameterMm;
    edgeExclusionMm = kept.edgeExclusionMm;
  }
  if (s.reticle) {
    changed ||= JSON.stringify(s.reticle) !== JSON.stringify(reticle);
    if (reticle === undefined) reticleGridShown = undefined;
    reticle = persist ? setReticle(s.reticle) : s.reticle;
  }
  if (s.retestPolicy) {
    changed ||= s.retestPolicy !== retestPolicy;
    retestPolicy = persist ? setRetestPolicy(s.retestPolicy) : s.retestPolicy;
  }
  if (s.valueFilter) {
    changed ||= s.valueFilter !== valueFilterMode;
    valueFilterMode = persist ? setValueFilter(s.valueFilter) : s.valueFilter;
  }
  return changed;
}

function openSetupFileDialog() {
  showSetupFileDialog({
    current: currentSetup,
    apply: (s) => {
      const changed = applySetup(s, true);
      if (changed) rerenderCurrentLot('Rendering');
      return changed;
    },
    pick: () => pickDefinitionsFile('setup', 'Select a setup file to load'),
    recents: () => recentDefinitionRows('setup'),
    recentNote: recentDefinitionsNote(),
    save: async text => {
      const saved = await platform.saveTextFile(text, 'tsmap-setup.csv', 'definitions', 'Save the setup to a file');
      if (saved) addRecentDefinition({ kind: 'setup', name: saved.name, path: saved.path, content: text });
    },
    onLog: log,
  });
}

function openRetestPolicyDialog() {
  showRetestPolicyDialog(retestPolicy, (next) => {
    retestPolicy = setRetestPolicy(next);
    rerenderCurrentLot('Rendering');
  });
}

/**
 * A reticle that has been set is drawn: the field grid is what the setting is for, and the View menu still
 * hides it. The reader's choice this session wins, then their saved preference.
 */
function reticleViewOption(): { showReticle?: boolean } {
  return reticle === undefined ? {} : { showReticle: reticleGridShown ?? loadMapPrefs().showReticle ?? true };
}

/** The View ▾ → Reticle grid choice, kept across renders; unset until the reader makes one (the grid is then on). */
let reticleGridShown: boolean | undefined;
function onMapViewOptionsChange(opts: WaferViewOptions, changed: readonly (keyof WaferViewOptions)[]): void {
  if (changed.includes('showReticle')) reticleGridShown = opts.showReticle;
  saveMapPrefs(opts, changed);
}

// Same invalidation as openWaferGeometryDialog: the reticle feeds buildWaferMap at both call sites, so
// cachedLotStats must not survive the change (rerenderCurrentLot drops it).
function openReticleDialog() {
  showReticleDialog(reticle, (next) => {
    // A reticle set (or cleared) afresh is drawn again, whatever the last one's grid was set to.
    if (reticle === undefined || next === undefined) reticleGridShown = undefined;
    reticle = setReticle(next);
    rerenderCurrentLot('Rendering');
  });
}

// ── Recently used definitions files ─────────────────────────────────────────

/**
 * Pick a definitions file and remember it. Wraps `platform.pickTextFile` so
 * every interactive load feeds the recents list from one place — a file the user
 * picked is exactly the file they are likely to want again next dataset.
 */
async function pickDefinitionsFile(kind: DefinitionKind, title: string): Promise<string | null> {
  const picked = await platform.pickTextFile('definitions', title);
  if (!picked) return null;
  addRecentDefinition({ kind, name: picked.name, path: picked.path, content: picked.content });
  return picked.content;
}

/**
 * Resolve a remembered definitions file to text, preferring the file on disk.
 *
 * The stored copy is a fallback, not the source of truth. A definitions file
 * carries spec limits, and a limit that has since been edited would otherwise be
 * drawn across a real measurement as though it were current — the silent-wrong
 * failure this codebase treats as the expensive one. So when there is a path and
 * a filesystem to read it with, the file wins, and a difference is reported
 * rather than absorbed. The browser has neither, and says so plainly instead of
 * implying a freshness it cannot offer.
 */
async function loadRecentDefinition(
  kind: DefinitionKind,
  key: string,
): Promise<string | null> {
  const entry = getRecentDefinitions(kind).find(e => recentDefinitionKey(e) === key);
  if (!entry) return null;

  if (entry.path && isTauri) {
    try {
      const fresh = await platform.readTextFile(entry.path);
      if (fresh !== entry.content) {
        log('info', `${entry.name} has changed since it was last used — loading the current file.`);
        addRecentDefinition({ kind, name: entry.name, path: entry.path, content: fresh });
      }
      return fresh;
    } catch {
      log('warn', `${entry.name} could not be read from ${entry.path} — using the copy remembered ${describeAge(entry.time)}.`);
      return entry.content;
    }
  }
  // A cached copy, with no way to check it against the file it came from. Say so
  // in the log — the one place that records what was actually applied — and say
  // it more loudly when the payload is spec limits, which is where being quietly
  // out of date stops being an inconvenience and starts producing confident
  // wrong numbers (a Cpk against superseded limits, out-of-spec marks on dies
  // that are fine).
  const carriesLimits = kind === 'tests' && definitionsCarryLimits(entry.content);
  if (carriesLimits) {
    log('warn',
      `Applied ${entry.name} from the copy saved ${describeAge(entry.time)}. It sets spec limits, `
      + 'and the browser cannot re-read the original file to check it is current — '
      + 'use "Choose a file…" to re-pick it if it has changed.');
  } else {
    log('info',
      `Applied ${entry.name} from the copy saved ${describeAge(entry.time)} `
      + '(the original file is not re-read in the browser).');
  }
  return entry.content;
}

/** Does this test-definitions file set any spec limit? Parsed rather than
 *  pattern-matched so it agrees with what actually gets applied. */
function definitionsCarryLimits(text: string): boolean {
  try {
    return parseTestListFile(text).some(e => e.loLimit !== undefined || e.hiLimit !== undefined
      || e.loSpec !== undefined || e.hiSpec !== undefined);
  } catch {
    // Unparseable here means the load itself will report it — assume the
    // riskier answer rather than staying quiet.
    return true;
  }
}

/**
 * The caveat shown above the recent rows, or undefined when there isn't one.
 *
 * Only the browser has one, and it applies to every row equally — it is a
 * property of the platform's file picker, which hands over content and no path,
 * not of any particular file. Stated once, visibly, above the list rather than
 * buried in each row's hover text.
 */
function recentDefinitionsNote(): string | undefined {
  return isTauri ? undefined : 'Saved copies — the original files are not re-read';
}

/** The rows the selector's "Load definitions ▾" renders. */
function recentDefinitionRows(kind: DefinitionKind) {
  return getRecentDefinitions(kind).map(e => {
    const key = recentDefinitionKey(e);
    const age = describeAge(e.time);
    return {
      label: e.name,
      hint: e.path
        ? `${e.path} — used ${age}. Re-read from disk if it is still there.`
        : `Saved ${age}. This is the copy taken then, not the file as it is now.`,
      run: () => loadRecentDefinition(kind, key),
    };
  });
}
/**
 * Add a plots file's plots to the saved ones (`--plots`), logging exactly what happened. Returns false (and changes
 * nothing) when the file cannot be used at all; the caller re-renders on true.
 */
function adoptPlotsFile(text: string): boolean {
  const r = importPlotsText(text);
  if (r.error !== undefined) {
    log('error', `Charts file not loaded: ${r.error}`);
    return false;
  }
  for (const w of r.warnings) log('warn', `Charts file: ${w}`);
  const count = (n: number, what: string) => `${n} ${what}${n !== 1 ? 's' : ''}`;
  const named = [...r.titles, ...(r.untitled ? [count(r.untitled, 'untitled chart')] : [])];
  log('info', named.length
    ? `Charts loaded: ${named.join(', ')} (${count(r.added, 'added')}${r.replaced ? `, ${r.replaced} replaced` : ''}) — see Insights → My charts`
    : 'The charts file defines no charts');
  return r.added + r.replaced > 0;
}

/**
 * Lot-wide die counts per bin, and each wafer's counts with the pass set its file counts — **the dies wmap counts**: built
 * with the lot's own retest policy, geometry and edge exclusion, so a retested die is one die and a partial or edge-excluded
 * die is not counted, and the yield worked out from them is the yield the map shows. A die is judged by its hard bin, else
 * its soft bin, as wmap's own pass rule does. A wafer with no positioned dies has no map to count, so its records are counted
 * as recorded. `known` lists every bin the data carries, including bins only a superseded probe or an excluded die has.
 */
async function binDieCounts(): Promise<{
  hard: Map<number, number>; soft: Map<number, number>; knownHard: Set<number>; knownSoft: Set<number>;
  perWafer: Array<{ hardCounts: Map<number, number>; w: WaferData }>;
}> {
  const hard = new Map<number, number>(), soft = new Map<number, number>();
  const knownHard = new Set<number>(), knownSoft = new Set<number>();
  const perWafer: Array<{ hardCounts: Map<number, number>; w: WaferData }> = [];
  const bump = (m: Map<number, number>, k: number | undefined) => { if (k !== undefined) m.set(k, (m.get(k) ?? 0) + 1); };
  const add = (into: Map<number, number>, from: Map<number, number>) => { for (const [b, n] of from) into.set(b, (into.get(b) ?? 0) + n); };
  let lastYield = performance.now();
  for (const w of session.wafers) {
    for (const b of binCounts(w.results, 'hbin').keys()) knownHard.add(b);
    for (const b of binCounts(w.results, 'sbin').keys()) knownSoft.add(b);
    // No test values or derived tests: they cannot move which bin a die has, and building them is most of a map's cost.
    const map = buildWaferMap({ ...buildWmapConfig(w, [], wcrGeometryFrom(w.source)), derivedTests: undefined });
    const h = new Map<number, number>(), s = new Map<number, number>();
    if (map.dies.length > 0) {
      for (const d of map.dies) {
        if (!isYieldEligibleDie(d)) continue;
        bump(h, d.hbin ?? d.sbin);
        bump(s, d.sbin);
      }
    } else {
      add(h, binCounts(w.results, 'hbin'));
      add(s, binCounts(w.results, 'sbin'));
    }
    add(hard, h);
    add(soft, s);
    perWafer.push({ hardCounts: h, w });
    if (performance.now() - lastYield > 100) { await yieldToPaint(); lastYield = performance.now(); }
  }
  return { hard, soft, knownHard, knownSoft, perWafer };
}

/** Hand `passHbins` to the lot and to every file that stated a pass set of its own: that set wins in
 *  `passBinsForWafer`, so changing only the lot-wide one would leave such a file's yield untouched. */
function setPassBinsEverywhere(passHbins: number[] | undefined): void {
  session.passHbins = passHbins;
  const next = new Map<WaferSource, FileDefs>();
  for (const [src, defs] of session.defsBySource) {
    next.set(src, defs.passHbins?.length ? { ...defs, passHbins: passHbins ? [...passHbins] : undefined } : defs);
  }
  session.defsBySource = next;
}

/** Bin definitions entries (a `--bins` file) laid over the loaded lot, pass flags included. */
function applyBinEntriesToSession(entries: BinDefEntry[]): void {
  const lotPass = applyPassEntries(session.passHbins, entries);
  const merged = applyBinDefOverrides(
    { hbinDefs: session.hbinDefs, sbinDefs: session.sbinDefs, passHbins: session.passHbins },
    entries,
  );
  session.hbinDefs = merged.hbinDefs;
  session.sbinDefs = merged.sbinDefs;
  session.passHbins = lotPass;
  const next = new Map<WaferSource, FileDefs>();
  for (const [src, defs] of session.defsBySource) {
    next.set(src, defs.passHbins?.length ? { ...defs, passHbins: applyPassEntries(defs.passHbins, entries) } : defs);
  }
  session.defsBySource = next;
}

async function openBinDefinitionsDialog(focusBin?: { type: 'hard' | 'soft'; bin: number }): Promise<void> {
  if (session.wafers.length === 0) return;
  const counts = await binDieCounts();
  const passSetFor = (w: WaferData) => effectivePass(passBinsForWafer(w));
  const bySource = new Map<WaferSource | undefined, Set<number>>();
  for (const { w } of counts.perWafer) bySource.set(w.source, passSetFor(w));
  const mixed = mixedPassBins([...bySource.values()]);

  showBinEditor({
    focusBin,
    rows: buildBinRows({
      hbinDefs: session.hbinDefs, sbinDefs: session.sbinDefs, passHbins: session.passHbins,
      hardCounts: counts.hard, softCounts: counts.soft, knownHard: counts.knownHard, knownSoft: counts.knownSoft, mixed,
    }),
    mixed,
    yieldNow: countYield(counts.perWafer.map(({ hardCounts, w }) => ({ hardCounts, pass: passSetFor(w) }))),
    yieldWith: pass => countYield(counts.perWafer.map(({ hardCounts }) => ({ hardCounts, pass }))),
    pick: () => pickDefinitionsFile('bins', 'Select a bin definitions file to load'),
    recents: () => recentDefinitionRows('bins'),
    recentNote: recentDefinitionsNote(),
    save: async csv => {
      const saved = await platform.saveTextFile(csv, 'bin-definitions.csv', 'definitions', 'Save bin definitions to a file');
      if (saved) addRecentDefinition({ kind: 'bins', name: saved.name, path: saved.path, content: csv });
    },
    colourNow: (type, bin) => {
      const colours = mainViewController?.getBinColors();
      const c = colours?.[type].get(bin);
      return c ? parseHexColor(c) : undefined;
    },
    onApply: result => {
      session.hbinDefs = result.hbinDefs;
      session.sbinDefs = result.sbinDefs;
      if (result.passChanged) setPassBinsEverywhere(result.passHbins);
      rerenderCurrentLot('Rendering');
    },
    onLog: log,
  });
}



let closeHelpMenu: (() => void) | null = null;

/** What the desktop update check needs from the app (see `updateCheck.ts`). */
function updateCheckOptions(): UpdateCheckOptions {
  return {
    currentVersion: __APP_VERSION__,
    fetchLatest: () => platform.checkLatestRelease(),
    openRelease: (url) => { platform.openExternal(url); },
    onLog: log,
  };
}

let closePreferencesMenu: (() => void) | null = null;

/**
 * The **Preferences** menu (the gear): the app and what it remembers on this machine, reachable with nothing loaded.
 * Help is for reading about tsmap, and Setup ▾ is for how the loaded data is read (tests, bins, splits, geometry,
 * retests, value filter, and the setup file of those values); this is what is left — the app itself.
 *
 *  - **Export or import settings…** and **Reset saved settings…** — what tsmap remembers on this machine.
 *  - **File associations…** — OS integration, desktop only (a browser page cannot register a default app).
 *  - **Troubleshooting** — the load-timing switch, for bug reports only.
 */
function openPreferencesMenu(anchor: HTMLElement) {
  if (closePreferencesMenu) { closePreferencesMenu(); return; }

  anchor.setAttribute('aria-expanded', 'true');
  closePreferencesMenu = openAnchoredMenu(
    anchor,
    { stack: true, menu: { label: 'Preferences' }, onClose: () => { closePreferencesMenu = null; anchor.setAttribute('aria-expanded', 'false'); } },
    (popup, close) => {
      popup.appendChild(makeMenuRow(close, {
        label: 'Colour theme…',
        hint: `Now: ${themeLabel(getTheme())}. Choose from the light and dark themes, or Auto to follow your system`,
        onClick: showThemeDialog,
      }));

      popup.appendChild(makeMenuRow(close, {
        label: 'Export or import settings…',
        hint: 'Save the column mappings or your other saved settings (theme, map preferences, pins, charts) as a file, or load one from another machine',
        onClick: () => {
          showSettingsFilesDialog({
            pick: (title) => platform.pickTextFile('definitions', title, ['json']).then(f => f?.content ?? null),
            save: async (text, fileName, title) => { await platform.saveTextFile(text, fileName, 'definitions', title); },
            lotOpen: session.wafers.length > 0,
            reload: () => window.location.reload(),
            onLog: log,
          });
        },
      }));

      popup.appendChild(makeMenuRow(close, {
        label: 'Reset saved settings…',
        hint: 'See what tsmap remembers on this machine — themes, column mappings, splits — and forget any of it',
        onClick: () => {
          showResetSettingsDialog({ isDesktop: isTauri, onLog: log, onCleared: adoptSavedPinnedTests });
        },
      }));

      // No such concept in a browser (there is no OS-level "default app for a file type" a web page can register),
      // so this row only exists on desktop.
      if (isTauri) {
        popup.appendChild(makeMenuRow(close, {
          label: 'File associations…',
          hint: 'Open .stdf/.atdf/.parquet files in tsmap automatically from your file manager',
          onClick: () => {
            showFileAssociationsModal({
              getStatus: () => platform.getFileAssociationStatus(),
              setAssociation: (extension, associate) => platform.setFileAssociation(extension, associate),
            });
          },
        }));
      }

      // Desktop only: the web build is updated by its service worker (pwa.ts), and nothing there asks GitHub.
      if (isTauri) {
        appendMenuHeading(popup, 'Updates');
        popup.appendChild(makeMenuRow(close, {
          label: 'Check for updates at startup',
          hint: 'When tsmap starts it asks GitHub which release is newest and, if yours is older, offers a link to it. Nothing is downloaded or installed, and nothing about your data is sent. Turn off if this machine should not contact the internet',
          checked: startupCheckEnabled(),
          onClick: () => { setStartupCheckEnabled(!startupCheckEnabled()); },
        }));
        popup.appendChild(makeMenuRow(close, {
          label: 'Check for updates now',
          hint: 'Ask GitHub which release is newest, whatever the startup setting',
          onClick: () => { void checkForUpdate(updateCheckOptions(), true, anchor); },
        }));
      }

      appendMenuHeading(popup, 'Troubleshooting');
      popup.appendChild(makeMenuRow(close, {
        label: 'Record load timings',
        hint: 'For bug reports only: adds a timing line to the Log panel at each stage of a load, to copy into a report about a slow load. Leave it off otherwise',
        checked: logTimings,
        onClick: toggleLogTimings,
      }));
    },
  );
}

/**
 * A single Help entry point, one destination: wmap's guide window, carrying
 * BOTH tsmap's own guide content and wmap's built-in wafer-map reference in
 * one combined document (`guideExtension`, folded in via `userGuideExtension`
 * — see the render calls above). Mirrors openRecentMenu's anchored-popup
 * pattern.
 *
 * Used to be two rows (tsmap's own guide as a standalone page always
 * available, "Wafer map reference" gated on a live render) — collapsed to one
 * on 2026-08-28. The old "gated on mainViewController" behaviour would have left
 * the empty state (nothing loaded yet) with no guide access at all, since
 * `mainViewController.openUserGuide()` needs a live render — closed by
 * wmap's new controller-free `openWaferMapGuide` export (used only in that
 * one case; the live-controller method is always preferred once one exists,
 * since it reuses that controller's own live-demo bootstrap wiring).
 *
 * No `showToast` confirmation any more either — that existed specifically
 * for the old guide row's `xdg-open`/external-browser path, where a
 * mis-focused destination window could look like the click did nothing. The
 * guide is now always an in-app modal/floating window that opens
 * synchronously and visibly, so that risk doesn't apply.
 */
function openHelpMenu(anchor: HTMLElement) {
  if (closeHelpMenu) { closeHelpMenu(); return; }

  anchor.setAttribute('aria-expanded', 'true');
  closeHelpMenu = openAnchoredMenu(
    anchor,
    { stack: true, menu: { label: 'Help' }, onClose: () => { closeHelpMenu = null; anchor.setAttribute('aria-expanded', 'false'); } },
    (popup, close) => {
      popup.appendChild(makeMenuRow(close, {
        label: 'User guide',
        hint: 'File loading, mapping, splits, test selector, wafer map controls, Insights, and more',
        onClick: () => {
          if (mainViewController) mainViewController.openUserGuide();
          else openWaferMapGuide(guideExtension, anchor);
        },
      }));

      popup.appendChild(makeMenuRow(close, {
        label: 'Keyboard shortcuts…',
        hint: 'The keys for maps, windows and menus. Press ? anywhere to open this list',
        onClick: () => { showShortcutsDialog(); },
      }));

      popup.appendChild(makeMenuRow(close, {
        label: 'Definitions file formats…',
        hint: 'Save example test-definitions/splits/bin-definitions files — no file needs to be loaded first',
        onClick: () => {
          showDefinitionsTemplatesDialog(
            async (content, fileName, label) => { await platform.saveTextFile(content, fileName, 'definitions', `Save ${label.toLowerCase()} example file`); },
            (level, message) => log(level, message),
          );
        },
      }));

      // Saved-settings files and the troubleshooting switch are in the Preferences menu (the gear), not here:
      // Help is for reading about tsmap. About goes last, as it does in every other application's help menu.
      const sep = document.createElement('div');
      sep.style.cssText = 'height:1px;background:var(--border-dim);margin:6px 0;';
      popup.appendChild(sep);

      popup.appendChild(makeMenuRow(close, {
        label: 'Support tsmap…',
        hint: 'tsmap is free and open source. Your support funds its development',
        onClick: () => { platform.openExternal(SUPPORT_URL); },
      }));

      popup.appendChild(makeMenuRow(close, {
        label: 'About tsmap…',
        hint: 'Version, licence, and the projects this is built on',
        onClick: () => { showAboutModal(); },
      }));
    },
  );
}

/**
 * Help → About. The one place the app states what it is, who wrote it, and what
 * it is built on.
 *
 * Attribution lives here rather than on the toolbar or a splash screen: MIT
 * already binds the copyright notice to every copy, so this is for the person
 * who goes looking, not something to put in front of someone opening a wafer
 * map. It doubles as the answer to "which version am I running?", which
 * previously existed only as a line in the log panel.
 */
/** How to support the project (Ko-fi and GitHub Sponsors) — Help → Support tsmap…, and a link in About. */
const SUPPORT_URL = 'https://wafertools.github.io/support/';

function showAboutModal(): void {
  openModal({
    title: 'About tsmap',
    sizing: 'content',
    contentSize: { width: 'min(460px, 92vw)', height: 'min(420px, 80vh)' },
    mount(body) {
      body.style.cssText += 'padding:16px;gap:12px;font-size:12px;color:var(--text-light);overflow-y:auto';

      const row = (label: string, value: string, detail?: string): HTMLElement => {
        const d = document.createElement('div');
        d.style.cssText = 'display:flex;gap:8px';
        const k = document.createElement('span');
        k.textContent = label;
        k.style.cssText = 'color:var(--text-muted);min-width:82px;flex-shrink:0';
        const v = document.createElement('span');
        v.textContent = value;
        // Secondary precision on hover rather than in the line. A build
        // timestamp matters when telling two builds of one version apart, which
        // is a developer's question, not something to widen every row for.
        if (detail) attachTooltip(v, detail);
        d.append(k, v);
        return d;
      };

      const heading = document.createElement('div');
      heading.textContent = 'tsmap';
      heading.style.cssText = 'font-size:20px;font-weight:700;color:var(--text-primary)';
      body.appendChild(heading);

      const blurb = document.createElement('div');
      blurb.textContent = 'Desktop and browser viewer for semiconductor wafer map data. '
        + 'Files are parsed entirely on this machine and are never uploaded.';
      blurb.style.cssText = 'color:var(--text-secondary);line-height:var(--leading-base)';
      body.appendChild(blurb);

      body.appendChild(row('Version', `${__APP_VERSION__}  ·  built ${__BUILD_DATE__}`));
      // The rendering/analysis engine underneath. Reported by the bundle itself
      // rather than read from package.json, so it names the build actually
      // loaded — the two differ whenever tsmap is linked to a local wmap
      // checkout. When a map looks wrong, which engine drew it is the first
      // thing worth knowing, and it was previously only on a console line.
      //
      // "Engine" as the label so the value does not restate it, and no second
      // build date on the line: two rows each ending "· built <date>" read as
      // repetition, and a published version is immutable anyway. The exact
      // timestamp is on hover, for telling a local build apart from the release.
      body.appendChild(row('Engine', `wafermap ${WMAP_VERSION}`, `Built ${WMAP_BUILD_TIME}`));
      body.appendChild(row('Author', 'Paul Robins'));
      body.appendChild(row('Licence', 'MIT — free to use, modify and redistribute'));

      const links = document.createElement('div');
      links.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-top:4px';
      const link = (text: string, href: string, note: string): HTMLElement => {
        const wrap = document.createElement('div');
        const a = document.createElement('a');
        a.textContent = text;
        a.href = href;
        a.style.cssText = 'color:var(--accent);cursor:pointer';
        a.className = 'link-inline';
        // Route through the platform opener: in Tauri a bare href would try to
        // navigate the app's own webview away from the app.
        a.addEventListener('click', (e) => { e.preventDefault(); void platform.openExternal(href); });
        const n = document.createElement('span');
        n.textContent = ` — ${note}`;
        n.style.color = 'var(--text-muted)';
        wrap.append(a, n);
        return wrap;
      };
      links.appendChild(link('tsmap', 'https://github.com/wafertools/tsmap', 'source, releases and issues'));
      links.appendChild(link('wafermap', 'https://github.com/wafertools/wafermap',
        'the wafer rendering and analysis library this is built on — usable in your own application'));
      links.appendChild(link('wafertools', 'https://wafertools.github.io/', 'both projects, and what changed recently'));
      links.appendChild(link('Support', SUPPORT_URL, 'free and open source; how to support its development'));
      body.appendChild(links);
    },
  });
}

/**
 * The **Setup ▾** menu — every dialog that acts on the already-loaded lot.
 * These were three separate toolbar buttons (Filter tests…, Splits…, Die
 * list…); they're homogeneous (all open a modal, all only meaningful once
 * data is loaded) and they're the group that keeps growing, so they collapse
 * into one trigger rather than widening a row that already needs three
 * separate overflow defences (see #toolbar's own comment in index.html).
 *
 * Rows that don't currently apply are shown DISABLED with the reason in their
 * tooltip, not hidden — a menu whose contents change shape between loads is
 * harder to learn than one with a stable shape and greyed rows.
 */
function openLotMenu(anchor: HTMLElement) {
  if (closeLotMenu) { closeLotMenu(); return; }

  anchor.setAttribute('aria-expanded', 'true');
  closeLotMenu = openAnchoredMenu(
    anchor,
    {
      stack: true, minWidth: '220px', menu: { label: 'Setup' },
      onClose: () => { closeLotMenu = null; anchor.setAttribute('aria-expanded', 'false'); },
    },
    (popup, close) => {
      const hasTests = Object.keys(session.testDefs).length > 0;

      // Grouped, because six unrelated dialogs behind one caret cannot be
      // described by any button label. The headers do the describing the label
      // cannot — the same reason the recents menus carry one.
      const heading = (text: string, first = false) => appendMenuHeading(popup, text, first);

      heading('Tests & bins', true);
      // One entry, not two. "Tests…" and "Test definitions…" were the
      // same file format and the same overrides through two doors; the only
      // real difference was that one could re-parse. That is a consequence of
      // what you changed, not a choice to put to the user — and the selector
      // already re-parses only when the selection *widens* (see needsReparse),
      // so the lightweight dialog's one advantage had already evaporated.
      popup.appendChild(makeMenuRow(close, {
        label: 'Tests…',
        hint: hasTests
          ? 'Choose which tests are imported, rename them, and set limits, units and type'
          : 'This file has no test data',
        enabled: hasTests && !busy,
        onClick: () => { void openFilterTests(); },
      }));
      popup.appendChild(makeMenuRow(close, {
        label: 'Bin definitions…',
        hint: (session.hbinDefs?.length || session.sbinDefs?.length)
          ? `${session.hbinDefs?.length ?? 0} hard, ${session.sbinDefs?.length ?? 0} soft bin name${((session.hbinDefs?.length ?? 0) + (session.sbinDefs?.length ?? 0)) !== 1 ? 's' : ''} — save or load hard/soft bin names and pass/fail flags`
          : 'Save or load hard/soft bin names and pass/fail flags (no HBR/SBR record found in this file)',
        enabled: !busy,
        onClick: openBinDefinitionsDialog,
      }));
      heading('Wafers');
      popup.appendChild(makeMenuRow(close, {
        label: 'Splits…',
        hint: 'Define and assign wafer splits (process corners, experiment groups, etc.)',
        onClick: openSplitsDialog,
      }));
      popup.appendChild(makeMenuRow(close, {
        label: 'Diameter & edge exclusion…',
        hint: waferDiameterMm !== undefined
          ? `${waferDiameterMm} mm wafer${edgeExclusionMm !== undefined ? `, ${edgeExclusionMm} mm exclusion` : ''}`
          : 'Set the wafer diameter and edge-exclusion band (mm), applied to every loaded wafer',
        onClick: openWaferGeometryDialog,
      }));
      popup.appendChild(makeMenuRow(close, {
        label: 'Reticle…',
        hint: reticle !== undefined
          ? `${reticle.width} × ${reticle.height} dies per field`
          : 'Set the stepper field size in dies, to draw the field grid and find failures that repeat in every field',
        onClick: openReticleDialog,
      }));
      popup.appendChild(makeMenuRow(close, {
        label: 'Exclude values outside limits…',
        hint: valueFilterMode === 'none'
          ? 'Off: every value is used as recorded'
          : `Values outside ${VALUE_FILTER_LABEL[valueFilterMode].toLowerCase()} are treated as missing and counted`,
        onClick: openValueFilterDialog,
      }));
      popup.appendChild(makeMenuRow(close, {
        label: 'Retests…',
        hint: `${RETEST_POLICY_LABEL[retestPolicy]} counts when a die was probed more than once`,
        onClick: openRetestPolicyDialog,
      }));

      // The values of the rows above (diameter, edge exclusion, reticle, retest policy, value filter) as one file, for a
      // product or a site: it belongs with them, not with the app's own preferences.
      const sep = document.createElement('div');
      sep.style.cssText = 'height:1px;background:var(--border-dim);margin:6px 0;';
      popup.appendChild(sep);
      popup.appendChild(makeMenuRow(close, {
        label: 'Setup file…',
        hint: 'Save or load the diameter, edge exclusion, reticle, retest policy and value filter above as one file — for a product or a site',
        onClick: openSetupFileDialog,
      }));
    },
  );
}

helpBtn.addEventListener('click', () => openHelpMenu(helpBtn));
preferencesBtn.addEventListener('click', () => openPreferencesMenu(preferencesBtn));
restoreAndWatchPinnedTests();
document.addEventListener('keydown', (e) => {
  if (isShortcutsKey(e)) { e.preventDefault(); showShortcutsDialog(); }
});
lotBtn.addEventListener('click', () => openLotMenu(lotBtn));
/** Presentation… in wmap's Reports menu: slides of what is shown, to present, print to PDF or save. */
function openPresentation(): void {
  const source = reportSource;
  if (!source) { log('warn', 'Presentation…: nothing is shown yet. Load data first.'); return; }
  const meta = (source.maps[0]?.wafer.metadata ?? {}) as Record<string, unknown>;
  const text = (v: unknown): string | undefined => (v === undefined || v === null || v === '' ? undefined : String(v));
  openReportDialog({
    scope: source.scope,
    maps: source.maps,
    gallery: { attributes: wmapAttributes(), insights: insightsOpts(), viewOptions: { ...loadMapPrefs() } },
    fields: { lot: text(meta.lot ?? meta.lotId), wafer: text(meta.waferId ?? meta.wafer), product: text(meta.product) },
    sources: [...new Set(session.wafers.map(w => w.source?.sourceFile).filter((f): f is string => !!f))],
    appVersion: __APP_VERSION__,
    present: (html) => platform.openReport(html, 'Presentation'),
    // The web build shows the report in a browser window of its own (Print → Save as PDF works there), opened at the
    // click; the desktop app hands it to the system browser when it is ready, so needs nothing early.
    presentStart: isTauri ? undefined : () => {
      const win = window.open('', '_blank');
      if (!win) return undefined;
      win.document.write('<!DOCTYPE html><title>Presentation</title><p style="font:16px system-ui;margin:24px">Making the presentation\u2026</p>');
      return {
        // The charts are drawn in this window: it is in front, and a browser pauses drawing in the page behind it.
        document: win.document,
        show: (html) => { win.document.open(); win.document.write(html); win.document.close(); },
        close: () => win.close(),
      };
    },
    save: (html, name) => platform.saveTextFile(html, name, 'exports', 'Save report').then(r => !!r),
    log,
  });
}

// Replace the native `title` tooltips on tsmap's top-toolbar chrome with the
// themed, instant tooltip (see tooltip.ts) so they match the wmap map toolbar
// rather than the OS's slow black hint. Static-text buttons are upgraded from
// their existing `title` markup; the log toggle has runtime-varying text so
// it's wired with a getter instead. Run at the end of module init: the getter
// reads state (logPanel) that is declared above, so wiring earlier would hit
// a temporal-dead-zone ReferenceError and abort the module — killing every
// button handler registered after it.
upgradeTitleTooltips(document.getElementById('toolbar') ?? document);
attachTooltip(logToggle, logToggleTip);
// file-label is CSS-truncated with ellipsis (long paths/filenames would
// otherwise wrap and double the toolbar's height) — a getter-backed tooltip
// shows the untruncated text, since its content changes on every load/idle.
wireTooltip(fileLabel, () => fileLabel.textContent ?? '');

// ── Theme picker ──────────────────────────────────────────────────────────
// Apply the persisted theme, add the toolbar dropdown, and re-render the
// view in place: wmap watches the theme on <html> and repaints its own canvases
// and Insights cards, so the page, tab and selections stay where they are.
initTheme();

// ── PWA (web build only) ──────────────────────────────────────────────────
// Service worker, offline cache, and the "new version available" prompt. Not
// called on desktop: the Tauri build bundles its assets and disables the plugin
// entirely (see vite.config.ts), so there is nothing here for it to do.
if (!isTauri) {
  initPwa({
    onLog: log,
    // Read at prompt time, not now — see PwaOptions. A reload discards these,
    // and on web the originals cannot be re-read, so the prompt says so.
    hasLoadedData: () => session.wafers.length > 0,
  });
}

// ── Update notice (desktop only) ──────────────────────────────────────────
// Deferred a few seconds so it never competes with opening the files the app was
// launched with, and so it is not issued in the same breath as the startup
// commands (see fetch_url.rs's module doc on IPC chained at cold start).
if (isTauri && startupCheckEnabled()) {
  setTimeout(() => { void checkForUpdate(updateCheckOptions(), false); }, 5000);
}

/**
 * Re-analyse and re-render the lot already in memory under a changed setting
 * (test-value findings, geometry, bin definitions, splits). The raw dies are
 * already here, so this is a re-analyse, not a reload.
 *
 * **It awaits the render before ending the load.** Four call sites had this
 * inline as `void renderWaferView(...)` followed immediately by `endLoad(...)`,
 * which ends the load while the render is still starting — and the render's own
 * analysis phase then opened a second load that nothing would ever close. The
 * user-visible result was "Finishing lot summary…" and a sweeping bar that
 * never stopped, with the toolbar disabled behind it. Four copies of one rule
 * is the bug; this is the one copy.
 */
function rerenderCurrentLot(verb: string): void {
  if (session.wafers.length === 0) return;
  clearLotStatsCache();
  const label = session.fileName;
  loadPhase('rendering', `${verb} ${label}`);
  requestAnimationFrame(() => requestAnimationFrame(async () => {
    await renderWaferView(session.wafers, true);
    const dies = session.wafers.reduce((n, w) => n + w.results.count, 0);
    endLoad(`${label} — ${session.wafers.length} wafer${session.wafers.length !== 1 ? 's' : ''}, ${dies} dies`);
  }));
}

// The right-hand group (Preferences, Help) is right-aligned by Preferences' own margin (index.html).
helpBtn.style.marginLeft = '';

showEmptyState();
