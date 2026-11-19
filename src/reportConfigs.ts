// The user's report configurations: which sections and charts a report holds, in which order, and its title, by name,
// for the wafer report and the lot report. Kept across loads and restarts, and carried in the settings file.
//
// The two standard configurations always exist and can be edited like any other; Restore standard puts one back. A
// configuration is a list of ids, never data: it applies to any lot, and an id the data or this version lacks is left out
// of the report (a chart the data does not draw is named on the report's last slide).

import type { ReportScope, ReportSectionId } from '@wafertools/wafermap/render';
import { storageKey } from './storageKeys';

const KEY = storageKey('tsmap:report-configs');
const VERSION = 1;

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
}

export interface ReportConfigs {
  configs: ReportConfig[];
  /** The configuration last used for each kind of report: the dialog opens on it, and Add to report changes it. */
  lastUsed: Partial<Record<ReportScope, string>>;
}

const STANDARD_NAMES: Readonly<Record<ReportScope, string>> = { wafer: 'Standard wafer report', lot: 'Standard lot report' };
export const standardId = (scope: ReportScope): string => `standard-${scope}`;
export const isStandard = (config: ReportConfig): boolean => config.id === standardId(config.scope);

export function standardConfig(scope: ReportScope): ReportConfig {
  return { id: standardId(scope), name: STANDARD_NAMES[scope], scope, sections: null, charts: [], title: '', subtitle: '' };
}

/**
 * Ready-made configurations, from the least to the most, after each kind's standard one: a starting point to present as
 * it is or to change. Each names the sections it includes, in order (every other section is off), and its charts.
 */
const READY: Readonly<Record<ReportScope, ReadonlyArray<{ key: string; name: string; sections: ReportSectionId[]; charts: string[] }>>> = {
  lot: [
    { key: 'summary', name: 'Summary only', sections: ['summary', 'highlights', 'wafer-yield', 'gallery', 'findings'], charts: ['card-yield'] },
    { key: 'bins', name: 'Bin analysis', sections: ['summary', 'highlights', 'wafer-yield', 'gallery', 'bins', 'findings'], charts: ['card-bin-pareto', 'card-bins-by-wafer'] },
    { key: 'regions', name: 'Region analysis', sections: ['summary', 'highlights', 'gallery', 'regions', 'findings', 'findings-by-wafer'], charts: ['card-ring-wafer', 'card-quadrant-wafer', 'card-ring-yield', 'card-quadrant-yield'] },
    { key: 'tests', name: 'Test analysis', sections: ['summary', 'highlights', 'test-values', 'functional-tests', 'capability', 'group-comparison', 'correlation', 'findings'], charts: ['card-pass-rate', 'card-box', 'card-trend', 'card-capability', 'card-correlation'] },
    {
      key: 'complete', name: 'Complete report',
      sections: ['summary', 'highlights', 'wafer-yield', 'gallery', 'bins', 'test-values', 'functional-tests', 'capability', 'regions', 'group-comparison', 'correlation', 'wafer-info', 'findings', 'findings-by-wafer'],
      charts: ['card-yield', 'card-bin-pareto', 'card-bins-by-wafer', 'card-ring-wafer', 'card-quadrant-wafer', 'card-pass-rate', 'card-box', 'card-trend', 'card-capability', 'card-correlation'],
    },
  ],
  wafer: [
    { key: 'summary', name: 'Summary only', sections: ['summary', 'highlights', 'wafer-map', 'findings'], charts: [] },
    { key: 'bins', name: 'Bin analysis', sections: ['summary', 'highlights', 'wafer-map', 'bins', 'findings'], charts: ['card-bin-pareto'] },
    { key: 'regions', name: 'Region analysis', sections: ['summary', 'highlights', 'wafer-map', 'regions', 'findings'], charts: ['card-ring-yield', 'card-quadrant-yield'] },
    { key: 'tests', name: 'Test analysis', sections: ['summary', 'highlights', 'test-values', 'functional-tests', 'capability', 'correlation', 'findings'], charts: ['card-pass-rate', 'card-box', 'card-histogram', 'card-capability', 'card-correlation'] },
    {
      key: 'complete', name: 'Complete report',
      sections: ['summary', 'highlights', 'wafer-map', 'bins', 'test-values', 'functional-tests', 'capability', 'regions', 'correlation', 'wafer-info', 'findings'],
      charts: ['card-bin-pareto', 'card-ring-yield', 'card-quadrant-yield', 'card-pass-rate', 'card-box', 'card-histogram', 'card-capability', 'card-correlation'],
    },
  ],
};

/** Every ready-made configuration of a kind, as shipped: the standard one first, then the examples from least to most. */
export function builtInConfigs(scope: ReportScope): ReportConfig[] {
  return [standardConfig(scope), ...READY[scope].map((r): ReportConfig => ({
    id: `example-${scope}-${r.key}`, name: r.name, scope,
    sections: r.sections.map((id) => ({ id, on: true })), othersOff: true, charts: [...r.charts], title: '', subtitle: '',
  }))];
}

/** A configuration that ships with tsmap: it can be changed and restored, never deleted or renamed. */
export const isBuiltIn = (config: ReportConfig): boolean => builtInConfigs(config.scope).some((b) => b.id === config.id);

/** A ready-made configuration as it ships, for Restore. */
export function shippedConfig(config: ReportConfig): ReportConfig | undefined {
  return builtInConfigs(config.scope).find((b) => b.id === config.id);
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
  };
}

/** Every configuration, the standard ones always among them. */
export function parseReportConfigs(text: string | null): ReportConfigs {
  let raw: unknown;
  try { raw = text ? JSON.parse(text) : undefined; } catch { raw = undefined; }
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const configs = (Array.isArray(o.configs) ? o.configs : []).flatMap((c) => { const r = readConfig(c); return r ? [r] : []; });
  // The ready-made ones first, in their order (the stored copy where it was changed), then the user's own.
  const builtIns = (['wafer', 'lot'] as const).flatMap((scope) => builtInConfigs(scope).map((b) => configs.find((c) => c.id === b.id) ?? b));
  const own = configs.filter((c) => !builtIns.some((b) => b.id === c.id));
  configs.splice(0, configs.length, ...builtIns, ...own);
  const last = (o.lastUsed && typeof o.lastUsed === 'object' ? o.lastUsed : {}) as Record<string, unknown>;
  const lastUsed: ReportConfigs['lastUsed'] = {};
  for (const scope of ['wafer', 'lot'] as const) {
    const id = last[scope];
    if (typeof id === 'string' && configs.some((c) => c.id === id && c.scope === scope)) lastUsed[scope] = id;
  }
  return { configs, lastUsed };
}

export function writeReportConfigs(state: ReportConfigs): string {
  return JSON.stringify({ version: VERSION, configs: state.configs, lastUsed: state.lastUsed });
}

export function loadReportConfigs(): ReportConfigs {
  let text: string | null = null;
  try { text = localStorage.getItem(KEY); } catch { /* storage unavailable: the standards only */ }
  return parseReportConfigs(text);
}

export function saveReportConfigs(state: ReportConfigs): void {
  try { localStorage.setItem(KEY, writeReportConfigs(state)); } catch { /* storage full or unavailable: kept for this session */ }
}

/** The configuration a kind of report uses now: the last one used, else its standard. */
export function currentConfig(state: ReportConfigs, scope: ReportScope): ReportConfig {
  const id = state.lastUsed[scope] ?? standardId(scope);
  return state.configs.find((c) => c.id === id) ?? state.configs.find((c) => c.id === standardId(scope))!;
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
