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
  /** The charts in the report, by id, in report order. */
  charts: string[];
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
    id: o.id, name: o.name, scope: o.scope, sections, charts: strings(o.charts),
    title: typeof o.title === 'string' ? o.title : '', subtitle: typeof o.subtitle === 'string' ? o.subtitle : '',
  };
}

/** Every configuration, the standard ones always among them. */
export function parseReportConfigs(text: string | null): ReportConfigs {
  let raw: unknown;
  try { raw = text ? JSON.parse(text) : undefined; } catch { raw = undefined; }
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const configs = (Array.isArray(o.configs) ? o.configs : []).flatMap((c) => { const r = readConfig(c); return r ? [r] : []; });
  for (const scope of ['wafer', 'lot'] as const) if (!configs.some((c) => c.id === standardId(scope))) configs.unshift(standardConfig(scope));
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

/** Removes a configuration; the standard ones cannot be removed (Restore standard puts them back instead). */
export function removeConfig(state: ReportConfigs, config: ReportConfig): ReportConfigs {
  if (isStandard(config)) return state;
  const lastUsed = { ...state.lastUsed };
  if (lastUsed[config.scope] === config.id) delete lastUsed[config.scope];
  return { configs: state.configs.filter((c) => c.id !== config.id), lastUsed };
}

/**
 * Every section, in this configuration's order, with whether it is on: the stored list first, then any section it does
 * not name (one a later version added), on, where the report's own order puts it last.
 */
export function orderedSections(config: ReportConfig, all: readonly ReportSectionId[]): Array<{ id: ReportSectionId; on: boolean }> {
  if (!config.sections) return all.map((id) => ({ id, on: true }));
  const known = new Set(all);
  const kept = config.sections.filter((s) => known.has(s.id));
  const named = new Set(kept.map((s) => s.id));
  return [...kept, ...all.filter((id) => !named.has(id)).map((id) => ({ id, on: true }))];
}

/** Adds a chart to a configuration's report, at the end, or removes it when it is there. */
export function toggleChart(config: ReportConfig, chartId: string): ReportConfig {
  return { ...config, charts: config.charts.includes(chartId) ? config.charts.filter((c) => c !== chartId) : [...config.charts, chartId] };
}

/** A title pattern with `{lot}`, `{wafer}` and `{product}` filled; a field the data lacks becomes empty. */
export function fillTitle(pattern: string, fields: Readonly<Record<string, string | undefined>>): string {
  return pattern.replace(/\{(lot|wafer|product)\}/g, (_m, k: string) => fields[k] ?? '').replace(/\s{2,}/g, ' ').trim();
}
