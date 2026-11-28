// The user's presentation configurations: which sections and charts a presentation holds, in which order, how its maps are
// shown, which tests it is about, and its title, by name, for a wafer and for a lot. Kept across loads and restarts, and
// carried in the settings file.
//
// The ready-made configurations are wmap's ready-made presentations (`presentationPresets`): What stands out, one per
// Insights Overview group, Test report and Full report. Several can be ticked together as one (`combinePresets`). They
// always exist and can be edited like any other; Restore puts one back as it ships, and only a changed one is stored. A
// configuration is a list of ids and settings, never data: it applies to any lot, and an id the data or this version lacks
// is left out (a chart the data does not draw is named on the presentation's last slide). A test it names that a lot does
// not have is left out too.

import { combinePresets, presentationPresets } from '@wafertools/wafermap/render';
import type {
  OverviewGroup, PresentationPreset, ReportItemsOptions, ReportMapOptions, ReportScope, ReportSectionId, ReportValueMapOptions,
} from '@wafertools/wafermap/render';
import { storageKey } from './storageKeys';

const KEY = storageKey('tsmap:report-configs');
/**
 * 3: the ready-made presentations come from wmap (`presentationPresets`) and can be ticked together. The copies earlier
 * versions stored of their own ready-made configurations are dropped (Presentation… was not yet released).
 */
const VERSION = 3;

export interface ReportConfig {
  id: string;
  name: string;
  scope: ReportScope;
  /** Each section, in report order, and whether it is in the report. `null`: every section, in the report's own order. */
  sections: Array<{ id: ReportSectionId; on: boolean }> | null;
  /** A section the list does not name is off (a ready-made configuration names only what it includes); else it is on. */
  othersOff?: boolean;
  /** The charts in the report, by id, in report order: always the ticked rows of `chartOrder`, in its order. */
  charts: string[];
  /**
   * Where every chart sits in the dialog's list, ticked or not, once the user has moved one: the report takes the ticked
   * ones in this order, as it takes the sections. Absent: Insights' order, with the chosen charts in their own order.
   */
  chartOrder?: string[];
  /** The report's title, with `{lot}`, `{wafer}` and `{product}` filled from the data; empty for the report's own. */
  title: string;
  subtitle: string;
  /** How the wafers' bin maps are shown (bins, maps to a slide, order, Stacked fails, the wafers' maps, fail-bin stacks). */
  maps?: ReportMapOptions;
  /** How the test value maps are shown (stacked, or every wafer's). */
  valueMaps?: Pick<ReportValueMapOptions, 'layout'>;
  /** The tests the presentation is about, by test number (at most the library's limit); all when absent or empty. */
  tests?: number[];
  /** A presentation about chosen tests (Test report): choosing it asks for the tests when none are chosen. */
  needsTests?: boolean;
  /** The Overview groups whose items it shows; every group's when absent. */
  topics?: OverviewGroup[];
  /** How many items get a slide, what is done with the Low ones, and whether their maps are drawn. */
  items?: ReportItemsOptions;
}

export interface ReportConfigs {
  configs: ReportConfig[];
  /** The configuration last used for each kind of report: the dialog opens on it, and Add to report changes it. */
  lastUsed: Partial<Record<ReportScope, string>>;
}

// The ready-made ones, by id: `preset-<scope>-<key>`, or several keys joined by `+` for ready-made ones ticked together.
const PREFIX = 'preset-';
export const presetId = (scope: ReportScope, keys: readonly string[]): string => {
  const order = presentationPresets(scope).map((p) => p.key);
  return `${PREFIX}${scope}-${[...keys].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join('+')}`;
};
/** The ready-made presentations a configuration is, by key: one, several ticked together, or none (one of the user's). */
export function presetKeys(config: Pick<ReportConfig, 'id' | 'scope'>): string[] {
  const head = `${PREFIX}${config.scope}-`;
  if (!config.id.startsWith(head)) return [];
  const keys = config.id.slice(head.length).split('+');
  const known = new Set(presentationPresets(config.scope).map((p) => p.key));
  return keys.length && keys.every((k) => known.has(k)) ? keys : [];
}

/** Full report: every section, in the library's order (and any a later version adds). Its title is the report's own. */
export const standardId = (scope: ReportScope): string => presetId(scope, ['full']);
export const isStandard = (config: ReportConfig): boolean => config.id === standardId(config.scope);
/** The configuration a kind of report opens on the first time: What stands out. */
const firstId = (scope: ReportScope): string => presetId(scope, ['worth']);

function fromPreset(scope: ReportScope, keys: readonly string[], p: PresentationPreset): ReportConfig {
  return {
    id: presetId(scope, keys), name: p.name, scope,
    sections: p.sections ? p.sections.map((id) => ({ id, on: true })) : null, ...(p.sections ? { othersOff: true } : {}),
    charts: [...p.charts], title: '', subtitle: '',
    ...(p.maps && Object.keys(p.maps).length ? { maps: { ...p.maps } } : {}),
    ...(p.valueMaps ? { valueMaps: { ...p.valueMaps } } : {}),
    ...(p.needsTests ? { needsTests: true } : {}),
    ...(p.topics ? { topics: [...p.topics] } : {}),
    ...(p.items ? { items: { ...p.items } } : {}),
  };
}

/** The ready-made presentation as it ships: Full report alone, else every one ticked (`combinePresets`). */
export function presetConfig(scope: ReportScope, keys: readonly string[]): ReportConfig | undefined {
  const p = combinePresets(scope, keys);
  return p ? fromPreset(scope, p.key.split('+'), p) : undefined;
}

export function standardConfig(scope: ReportScope): ReportConfig {
  return presetConfig(scope, ['full'])!;
}

/** Every ready-made presentation of a kind, as shipped, in wmap's order. */
export function builtInConfigs(scope: ReportScope): ReportConfig[] {
  return presentationPresets(scope).map((p) => fromPreset(scope, [p.key], p));
}

/** A configuration that ships with tsmap (one ready-made presentation, or several ticked together): restored, never deleted or renamed. */
export const isBuiltIn = (config: ReportConfig): boolean => presetKeys(config).length > 0;

/** A ready-made configuration as it ships, for Restore. */
export function shippedConfig(config: Pick<ReportConfig, 'id' | 'scope'>): ReportConfig | undefined {
  const keys = presetKeys(config);
  return keys.length ? presetConfig(config.scope, keys) : undefined;
}

/** The ready-made presentation behind a configuration: what it needs of the data (`needs`), greyed when that is missing. */
export function presetOf(config: Pick<ReportConfig, 'id' | 'scope'>): PresentationPreset | undefined {
  const keys = presetKeys(config);
  return keys.length ? combinePresets(config.scope, keys) : undefined;
}

const isScope = (v: unknown): v is ReportScope => v === 'wafer' || v === 'lot';
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** One stored configuration, or nothing when it cannot be read: a bad entry costs only itself. */
function readConfig(v: unknown): ReportConfig | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.name !== 'string' || !isScope(o.scope)) return undefined;
  const sections = Array.isArray(o.sections)
    ? o.sections.flatMap((x) => (x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string'
      ? [{ id: (x as { id: string }).id as ReportSectionId, on: (x as { on?: unknown }).on !== false }] : []))
    : null;
  return {
    id: o.id, name: o.name, scope: o.scope, sections, ...(o.othersOff === true ? { othersOff: true } : {}), charts: strings(o.charts), ...(Array.isArray(o.chartOrder) ? { chartOrder: strings(o.chartOrder) } : {}),
    title: typeof o.title === 'string' ? o.title : '', subtitle: typeof o.subtitle === 'string' ? o.subtitle : '',
    ...readSettings(o),
  };
}

const PER_SLIDE = ['auto', 12, 6, 2, 1] as const;
const TOPICS = ['yield', 'bins', 'tests', 'where', 'why'] as const;

/** A configuration's map and test settings, each kept only when it is one this version knows. */
function readSettings(o: Record<string, unknown>): Pick<ReportConfig, 'maps' | 'valueMaps' | 'tests' | 'needsTests' | 'topics' | 'items'> {
  const m = (o.maps && typeof o.maps === 'object' ? o.maps : {}) as Record<string, unknown>;
  const maps: ReportMapOptions = {
    ...(m.bins === 'hard' || m.bins === 'soft' ? { bins: m.bins } : {}),
    ...(PER_SLIDE.includes(m.perSlide as never) ? { perSlide: m.perSlide as ReportMapOptions['perSlide'] } : {}),
    ...(m.order === 'loaded' || m.order === 'lowest' ? { order: m.order } : {}),
    ...(m.stacked === true ? { stacked: true } : {}),
    ...(m.grid === false ? { grid: false } : {}),
    ...(m.binStacks === 3 || m.binStacks === 5 ? { binStacks: m.binStacks } : {}),
  };
  const it = (o.items && typeof o.items === 'object' ? o.items : undefined) as Record<string, unknown> | undefined;
  const items: ReportItemsOptions | undefined = it ? {
    ...(it.count === 5 || it.count === 10 || it.count === 'all' ? { count: it.count } : {}),
    ...(it.low === 'table' || it.low === 'omit' ? { low: it.low } : {}),
    ...(typeof it.maps === 'boolean' ? { maps: it.maps } : {}),
  } : undefined;
  const topics = strings(o.topics).filter((t): t is OverviewGroup => (TOPICS as readonly string[]).includes(t));
  const v = (o.valueMaps && typeof o.valueMaps === 'object' ? o.valueMaps : {}) as Record<string, unknown>;
  const tests = Array.isArray(o.tests) ? o.tests.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)) : [];
  return {
    ...(Object.keys(maps).length ? { maps } : {}),
    ...(v.layout === 'stacked' || v.layout === 'every' ? { valueMaps: { layout: v.layout } } : {}),
    ...(tests.length ? { tests } : {}),
    ...(o.needsTests === true ? { needsTests: true } : {}),
    ...(topics.length ? { topics } : {}),
    ...(items ? { items } : {}),
  };
}

/** Every configuration, the standard ones always among them. */
export function parseReportConfigs(text: string | null): ReportConfigs {
  let raw: unknown;
  try { raw = text ? JSON.parse(text) : undefined; } catch { raw = undefined; }
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  // Earlier versions' ready-made configurations (standard-…, example-…) are gone; a copy of one would hide what ships now.
  const old = (id: string): boolean => id.startsWith('standard-') || id.startsWith('example-');
  const stored = (Array.isArray(o.configs) ? o.configs : []).flatMap((c) => { const r = readConfig(c); return r ? [r] : []; })
    // A ready-made id this version does not know (a presentation since removed) is dropped.
    .filter((c) => !c.id.startsWith(PREFIX) || isBuiltIn(c));
  const kept = o.version === VERSION ? stored : stored.filter((c) => !old(c.id));
  // The ready-made ones first, in their order (the stored copy where it was changed), then changed combinations, then the user's own.
  const builtIns = (['wafer', 'lot'] as const).flatMap((scope) => builtInConfigs(scope).map((b) => kept.find((c) => c.id === b.id) ?? b));
  const rest = kept.filter((c) => !builtIns.some((b) => b.id === c.id));
  const configs = [...builtIns, ...rest.filter(isBuiltIn), ...rest.filter((c) => !isBuiltIn(c))];
  const last = (o.lastUsed && typeof o.lastUsed === 'object' ? o.lastUsed : {}) as Record<string, unknown>;
  const lastUsed: ReportConfigs['lastUsed'] = {};
  for (const scope of ['wafer', 'lot'] as const) {
    const id = last[scope];
    if (typeof id === 'string' && (configs.some((c) => c.id === id && c.scope === scope) || shippedConfig({ id, scope }))) lastUsed[scope] = id;
  }
  return { configs, lastUsed };
}

/**
 * The configurations to keep: the user's own, and a ready-made one only when it was changed, so one left as it ships takes
 * what a later version ships.
 */
export function writeReportConfigs(state: ReportConfigs): string {
  const changed = (c: ReportConfig): boolean => {
    const ship = shippedConfig(c);
    return !ship || JSON.stringify(ship) !== JSON.stringify(c);
  };
  return JSON.stringify({ version: VERSION, configs: state.configs.filter(changed), lastUsed: state.lastUsed });
}

export function loadReportConfigs(): ReportConfigs {
  let text: string | null = null;
  try { text = localStorage.getItem(KEY); } catch { /* storage unavailable: the standards only */ }
  return parseReportConfigs(text);
}

export function saveReportConfigs(state: ReportConfigs): void {
  try { localStorage.setItem(KEY, writeReportConfigs(state)); } catch { /* storage full or unavailable: kept for this session */ }
}

/** A configuration by id: a stored one, else a ready-made one (or combination) as it ships. */
export function configById(state: ReportConfigs, scope: ReportScope, id: string): ReportConfig | undefined {
  return state.configs.find((c) => c.id === id && c.scope === scope) ?? shippedConfig({ id, scope });
}

/** The configuration a kind of report uses now: the last one used, else What stands out. */
export function currentConfig(state: ReportConfigs, scope: ReportScope): ReportConfig {
  return configById(state, scope, state.lastUsed[scope] ?? firstId(scope)) ?? configById(state, scope, firstId(scope))!;
}

/** Replaces a configuration (by id), or adds it. */
export function withConfig(state: ReportConfigs, config: ReportConfig): ReportConfigs {
  const i = state.configs.findIndex((c) => c.id === config.id);
  const configs = i < 0 ? [...state.configs, config] : state.configs.map((c, k) => (k === i ? config : c));
  return { ...state, configs };
}

/** A name not yet used for this kind of report: `base`, else `base (2)`, `base (3)`… */
export function freeName(state: ReportConfigs, scope: ReportScope, base: string): string {
  const taken = new Set(state.configs.filter((c) => c.scope === scope).map((c) => c.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base} (${n})`.toLowerCase())) return `${base} (${n})`;
}

/** A copy of a configuration under a new name, made the one in use. */
export function saveAs(state: ReportConfigs, from: ReportConfig, name: string): { state: ReportConfigs; config: ReportConfig } {
  const config: ReportConfig = { ...from, id: `report-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, name: freeName(state, from.scope, name.trim() || from.name) };
  const next = withConfig(state, config);
  return { state: { ...next, lastUsed: { ...next.lastUsed, [from.scope]: config.id } }, config };
}

/** Removes a configuration; a ready-made one cannot be removed (Restore puts it back as it ships instead). */
export function removeConfig(state: ReportConfigs, config: ReportConfig): ReportConfigs {
  if (isBuiltIn(config)) return state;
  const lastUsed = { ...state.lastUsed };
  if (lastUsed[config.scope] === config.id) delete lastUsed[config.scope];
  return { configs: state.configs.filter((c) => c.id !== config.id), lastUsed };
}

/**
 * Every section, in this configuration's order, with whether it is on: the stored list first, then any section it does
 * not name (one a later version added), last: on, unless the configuration names only what it includes (`othersOff`).
 */
export function orderedSections(config: ReportConfig, all: readonly ReportSectionId[]): Array<{ id: ReportSectionId; on: boolean }> {
  if (!config.sections) return all.map((id) => ({ id, on: true }));
  const known = new Set(all);
  const kept = config.sections.filter((s) => known.has(s.id));
  const named = new Set(kept.map((s) => s.id));
  return [...kept, ...all.filter((id) => !named.has(id)).map((id) => ({ id, on: !config.othersOff }))];
}

/**
 * Every chart, as the dialog lists it, with whether it is in the report: one list, as for the sections, whose ticked rows in
 * order are the report's charts. With no order of the user's yet, Insights' order (`all`), the chosen charts taking the
 * places of the chosen ones in their own order; a chosen chart this data does not offer is listed last.
 */
export function orderedCharts(config: ReportConfig, all: readonly string[]): Array<{ id: string; on: boolean }> {
  const chosen = new Set(config.charts);
  let ids: string[];
  if (config.chartOrder) {
    const placed = new Set(config.chartOrder);
    ids = [...config.chartOrder, ...all.filter((id) => !placed.has(id))];
  } else {
    const offered = new Set(all);
    const placedChosen = config.charts.filter((id) => offered.has(id));
    let next = 0;
    ids = all.map((id) => (chosen.has(id) ? placedChosen[next++] : id));
    ids.push(...config.charts.filter((id) => !offered.has(id)));
  }
  const seen = new Set<string>();
  const known = new Set([...all, ...config.charts]);
  return ids.filter((id) => known.has(id) && !seen.has(id) && seen.add(id)).map((id) => ({ id, on: chosen.has(id) }));
}

/** A configuration with its chart list as given: the order kept, and the ticked rows, in order, its report's charts. */
export function withChartRows(config: ReportConfig, rows: ReadonlyArray<{ id: string; on: boolean }>): ReportConfig {
  return { ...config, chartOrder: rows.map((r) => r.id), charts: rows.filter((r) => r.on).map((r) => r.id) };
}

/**
 * Adds a chart to a configuration's report or removes it (a card's Add to report): it stays where the list has it, so the
 * report and the dialog agree on the order; a chart the list has not placed goes last.
 */
export function toggleChart(config: ReportConfig, chartId: string): ReportConfig {
  if (!config.chartOrder) {
    return { ...config, charts: config.charts.includes(chartId) ? config.charts.filter((c) => c !== chartId) : [...config.charts, chartId] };
  }
  const rows = orderedCharts(config, [...config.chartOrder, chartId]);
  return withChartRows(config, rows.map((r) => (r.id === chartId ? { ...r, on: !r.on } : r)));
}

/** A configuration with this section in its report (a chart added from its card brings its section with it). */
export function withSectionOn(config: ReportConfig, id: ReportSectionId): { config: ReportConfig; changed: boolean } {
  if (!config.sections) return { config, changed: false };
  const at = config.sections.findIndex((x) => x.id === id);
  if (at >= 0 && config.sections[at].on) return { config, changed: false };
  if (at < 0 && !config.othersOff) return { config, changed: false };
  const sections = at >= 0 ? config.sections.map((x, i) => (i === at ? { ...x, on: true } : x)) : [...config.sections, { id, on: true }];
  return { config: { ...config, sections }, changed: true };
}

/** A title pattern with `{lot}`, `{wafer}` and `{product}` filled; a field the data lacks becomes empty. */
export function fillTitle(pattern: string, fields: Readonly<Record<string, string | undefined>>): string {
  return pattern.replace(/\{(lot|wafer|product)\}/g, (_m, k: string) => fields[k] ?? '').replace(/\s{2,}/g, ' ').trim();
}
