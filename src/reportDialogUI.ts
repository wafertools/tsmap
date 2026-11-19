// Report…: choose what a report holds (its sections and charts, in order), keep the choice under a name, and make the
// report as a slide deck to present in the browser or save as HTML. A configuration is saved as it is changed, as plots
// are, so Cancel only closes. wmap makes the report (`renderReportDeck`) and says what it can hold (`reportContents`);
// this dialog is tsmap's choice of it (notes/designs/report-export.md §12a).

import { reportContents, renderReportDeck } from '@wafertools/wafermap/render';
import type { GalleryOptions, ReportContents, ReportScope, ReportSectionId } from '@wafertools/wafermap/render';
import type { WaferMapResult } from '@wafertools/wafermap';
import { openModal, confirmDialog } from './modal';
import { makeMenuSelect } from './menuSelect';
import { createRangeSelection } from './listSelection';
import {
  currentConfig, fillTitle, isStandard, loadReportConfigs, orderedSections, removeConfig, saveAs, saveReportConfigs, standardConfig,
  withConfig, type ReportConfig, type ReportConfigs,
} from './reportConfigs';

export interface ReportDialogOptions {
  scope: ReportScope;
  /** The maps the report is of: one for a wafer report, the lot's for a lot report. */
  maps: readonly WaferMapResult[];
  /** The gallery options the view was rendered with, so the charts are drawn as in the app (with the user's plots). */
  gallery: GalleryOptions;
  /** What a title pattern fills `{lot}`, `{wafer}` and `{product}` with. */
  fields: Readonly<Record<string, string | undefined>>;
  /** The data's source files, named on the report's last slide. */
  sources: readonly string[];
  appVersion: string;
  present: (html: string) => void;
  /**
   * Called at the click on Present, before the report is made: a host that must open its window during the click (a
   * browser blocks a window opened later) opens it here and returns how to show the report in it, or `undefined` to
   * have `present` called when the report is ready. `close` is for a report that was cancelled or failed.
   */
  presentStart?: () => { show: (html: string) => void; close: () => void } | undefined;
  save: (html: string, name: string) => Promise<boolean>;
  log: (level: 'info' | 'warn' | 'error', message: string) => void;
}

const TAB_LABELS: Readonly<Record<string, string>> = { overview: 'Overview', distributions: 'Distributions', correlation: 'Correlation', plots: 'My plots' };

/** The wafertools mark for the title page, as a `data:` URL (the deck is one file); none when it cannot be read. */
async function markDataUrl(): Promise<string | undefined> {
  try {
    const blob = await (await fetch('/pwa-512.png')).blob();
    return await new Promise((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = () => done(undefined); r.readAsDataURL(blob); });
  } catch { return undefined; }
}

const css = (el: HTMLElement, text: string): void => { el.style.cssText = text; };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, style?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (style) css(e, style);
  return e;
};
const button = (label: string, kind: 'secondary' | 'primary' = 'secondary'): HTMLButtonElement => {
  const b = el('button', label);
  b.type = 'button';
  b.className = kind === 'primary' ? 'btn-primary' : 'btn-secondary';
  return b;
};
const LIST_STYLE = 'overflow-y:auto;flex:1;min-height:0;border:1px solid var(--border-mid);border-radius:var(--radius-control);font-size:12px';
const INPUT_STYLE = 'flex:1;min-width:120px;padding:6px 8px;border:1px solid var(--border-mid);border-radius:var(--radius-control);background:var(--bg-input);color:var(--text-secondary);font-size:12px';

export function openReportDialog(options: ReportDialogOptions): void {
  const { scope } = options;
  let state: ReportConfigs = loadReportConfigs();
  let config: ReportConfig = currentConfig(state, scope);
  let contents: ReportContents | undefined;
  let running: AbortController | undefined;

  /** Writes the configuration as it is now: every change is kept at once. */
  const commit = (next: ReportConfig): void => {
    config = next;
    state = withConfig(state, next);
    state = { ...state, lastUsed: { ...state.lastUsed, [scope]: next.id } };
    saveReportConfigs(state);
  };

  const handle = openModal({
    title: `Report (${scope === 'lot' ? `${options.maps.length} wafer${options.maps.length === 1 ? '' : 's'}` : options.fields.wafer ?? 'wafer'})`,
    sizing: 'content',
    contentSize: { width: 'min(92vw, 900px)', height: 'min(88vh, 760px)' },
    bodyOverflow: 'hidden',
    maximizable: false,
    onClose: () => running?.abort(),
    mount(body) {
      css(body, body.style.cssText + ';padding:16px;gap:10px;font-size:12px;color:var(--text-light);display:flex;flex-direction:column');

      // ── Configuration ──────────────────────────────────────────────────────
      const configRow = el('div', undefined, 'display:flex;gap:8px;align-items:center;flex-wrap:wrap');
      const configLabel = el('span', 'Configuration', 'min-width:84px;color:var(--text-secondary)');
      const saveAsBtn = button('Save as…');
      const renameBtn = button('Rename…');
      const deleteBtn = button('Delete');
      let picker: HTMLButtonElement = document.createElement('button');
      const nameRow = el('div', undefined, 'display:none;gap:8px;align-items:center');
      const nameInput = el('input', undefined, INPUT_STYLE);
      nameInput.type = 'text';
      nameInput.setAttribute('aria-label', 'Configuration name');
      const nameOk = button('Save');
      const nameCancel = button('Cancel');
      nameRow.append(el('span', 'Name', 'min-width:84px;color:var(--text-secondary)'), nameInput, nameOk, nameCancel);
      let naming: 'save-as' | 'rename' | undefined;

      const buildPicker = (): void => {
        const next = makeMenuSelect(
          [{ group: scope === 'lot' ? 'Lot reports' : 'Wafer reports', options: state.configs.filter((c) => c.scope === scope).map((c) => ({ value: c.id, label: c.name })) }],
          config.id,
          (id) => { const c = state.configs.find((x) => x.id === id); if (c) { commit(c); refresh(); } },
          { ariaLabel: 'Report configuration', className: 'btn-secondary' },
        );
        next.style.flex = '1';
        picker.replaceWith(next);
        picker = next;
      };
      configRow.append(configLabel, picker, saveAsBtn, renameBtn, deleteBtn);

      const startNaming = (mode: 'save-as' | 'rename'): void => {
        naming = mode;
        nameInput.value = mode === 'rename' ? config.name : `${config.name} (copy)`;
        nameOk.textContent = mode === 'rename' ? 'Rename' : 'Save';
        nameRow.style.display = 'flex';
        nameInput.focus();
        nameInput.select();
      };
      const endNaming = (): void => { naming = undefined; nameRow.style.display = 'none'; };
      const finishNaming = (): void => {
        const name = nameInput.value.trim();
        if (!name) { nameInput.focus(); return; }
        if (naming === 'save-as') { const r = saveAs(state, config, name); state = r.state; config = r.config; saveReportConfigs(state); }
        else if (naming === 'rename') commit({ ...config, name });
        endNaming();
        refresh();
      };
      saveAsBtn.addEventListener('click', () => startNaming('save-as'));
      renameBtn.addEventListener('click', () => startNaming('rename'));
      nameOk.addEventListener('click', finishNaming);
      nameCancel.addEventListener('click', endNaming);
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); finishNaming(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endNaming(); }
      });
      deleteBtn.addEventListener('click', async () => {
        if (isStandard(config)) {
          // A standard configuration is never deleted; this puts it back as it ships.
          if (!await confirmDialog({ title: 'Restore standard', message: `Put ${config.name} back as it ships? Your changes to it are lost.`, confirmLabel: 'Restore' })) return;
          commit(standardConfig(scope));
        } else {
          if (!await confirmDialog({ title: 'Delete configuration', message: `Delete ${config.name}? This cannot be undone.`, confirmLabel: 'Delete' })) return;
          state = removeConfig(state, config);
          saveReportConfigs(state);
          config = currentConfig(state, scope);
        }
        refresh();
      });

      // ── Title and subtitle ─────────────────────────────────────────────────
      const field = (label: string, placeholder: string, read: () => string, write: (v: string) => void): HTMLElement => {
        const row = el('label', undefined, 'display:flex;gap:8px;align-items:center');
        const input = el('input', undefined, INPUT_STYLE);
        input.type = 'text';
        input.placeholder = placeholder;
        input.addEventListener('input', () => write(input.value));
        row.append(el('span', label, 'min-width:84px;color:var(--text-secondary)'), input);
        (row as HTMLElement & { sync?: () => void }).sync = () => { input.value = read(); };
        return row;
      };
      const titleRow = field('Title', 'The report’s own title. {lot}, {wafer} and {product} are filled from the data.', () => config.title, (v) => commit({ ...config, title: v }));
      const subtitleRow = field('Subtitle', 'A second line on the title page', () => config.subtitle, (v) => commit({ ...config, subtitle: v }));

      // ── Sections and charts ────────────────────────────────────────────────
      const lists = el('div', undefined, 'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;flex:1;min-height:0');
      const column = (heading: string): { col: HTMLElement; list: HTMLElement; up: HTMLButtonElement; down: HTMLButtonElement } => {
        const col = el('div', undefined, 'display:flex;flex-direction:column;gap:6px;min-height:0');
        const list = el('div', undefined, LIST_STYLE);
        list.setAttribute('role', 'group');
        list.setAttribute('aria-label', heading);
        const up = button('Move up');
        const down = button('Move down');
        const moves = el('div', undefined, 'display:flex;gap:8px');
        moves.append(up, down);
        col.append(el('div', heading, 'font-weight:600;color:var(--text-primary);font-size:13px'), list, moves);
        return { col, list, up, down };
      };
      const sectionsCol = column('Sections');
      const chartsCol = column('Charts');
      lists.append(sectionsCol.col, chartsCol.col);

      const row = (label: string, on: boolean, note: string | undefined, onToggle: (on: boolean) => void): { row: HTMLElement; box: HTMLInputElement } => {
        const r = el('label', undefined, 'display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--border-mid)');
        r.style.cursor = 'pointer';
        r.addEventListener('mouseenter', () => { r.style.background = 'var(--bg-hover-row)'; });
        r.addEventListener('mouseleave', () => { r.style.background = ''; });
        const box = el('input');
        box.type = 'checkbox';
        box.checked = on;
        box.addEventListener('change', () => onToggle(box.checked));
        const text = el('span', label, `flex:1;${note ? 'color:var(--text-dim)' : ''}`);
        r.append(box, text);
        if (note) r.append(el('span', note, 'color:var(--text-dim)'));
        return { row: r, box };
      };
      const groupLabel = (text: string): HTMLElement => el('div', text, 'padding:4px 8px;font-size:12px;color:var(--text-dim);background:var(--bg-overlay);border-bottom:1px solid var(--border-mid)');

      // Move up / Move down act on the row last focused in their list.
      let focusedSection: ReportSectionId | undefined;
      let focusedChart: string | undefined;

      const sectionIds = (): ReportSectionId[] => (contents?.sections ?? []).map((s) => s.id);
      const sectionsNow = (): Array<{ id: ReportSectionId; on: boolean }> => orderedSections(config, sectionIds());
      const sectionSel = createRangeSelection<ReportSectionId>({
        visibleIds: () => sectionsNow().map((s) => s.id),
        isSelected: (id) => sectionsNow().find((s) => s.id === id)?.on ?? false,
        setSelected: (id, on) => commit({ ...config, sections: sectionsNow().map((s) => (s.id === id ? { ...s, on } : s)) }),
        onChanged: () => renderSections(),
        focusRow: (n) => sectionsCol.list.querySelectorAll<HTMLInputElement>('input')[n]?.focus(),
      });
      function renderSections(): void {
        const list = sectionsCol.list;
        list.replaceChildren();
        const info = new Map((contents?.sections ?? []).map((s) => [s.id, s]));
        for (const s of sectionsNow()) {
          const i = info.get(s.id);
          if (!i) continue;
          const { row: r, box } = row(i.label, s.on, i.available ? undefined : i.empty, (on) => {
            commit({ ...config, sections: sectionsNow().map((x) => (x.id === s.id ? { ...x, on } : x)) });
            sectionSel.setAnchor(s.id);
            renderSummary();
          });
          box.addEventListener('click', (e) => { if (sectionSel.handleClick(s.id, e)) e.preventDefault(); });
          box.addEventListener('keydown', (e) => { if (sectionSel.handleKeydown(s.id, e)) e.preventDefault(); });
          box.addEventListener('focus', () => { focusedSection = s.id; });
          list.append(r);
        }
        renderSummary();
      }

      const chartTitle = (id: string): string => contents?.charts.find((c) => c.id === id)?.title ?? id;
      const chartSel = createRangeSelection<string>({
        visibleIds: () => [...config.charts, ...(contents?.charts ?? []).map((c) => c.id).filter((id) => !config.charts.includes(id))],
        isSelected: (id) => config.charts.includes(id),
        setSelected: (id, on) => {
          const has = config.charts.includes(id);
          if (on && !has) commit({ ...config, charts: [...config.charts, id] });
          else if (!on && has) commit({ ...config, charts: config.charts.filter((c) => c !== id) });
        },
        onChanged: () => renderCharts(),
        focusRow: (n) => chartsCol.list.querySelectorAll<HTMLInputElement>('input')[n]?.focus(),
      });
      function renderCharts(): void {
        const list = chartsCol.list;
        list.replaceChildren();
        const known = new Set((contents?.charts ?? []).map((c) => c.id));
        const add = (id: string, on: boolean, note?: string): void => {
          const { row: r, box } = row(chartTitle(id), on, note, (now) => {
            commit({ ...config, charts: now ? [...config.charts, id] : config.charts.filter((c) => c !== id) });
            chartSel.setAnchor(id);
            renderCharts();
            chartsCol.list.querySelectorAll<HTMLInputElement>('input')[[...chartSel_visible()].indexOf(id)]?.focus();
          });
          box.addEventListener('click', (e) => { if (chartSel.handleClick(id, e)) e.preventDefault(); });
          box.addEventListener('keydown', (e) => { if (chartSel.handleKeydown(id, e)) e.preventDefault(); });
          box.addEventListener('focus', () => { focusedChart = id; });
          list.append(r);
        };
        // The report's charts first, in report order (Move up / Move down change it); then the rest, by Insights tab.
        if (config.charts.length) {
          list.append(groupLabel('In the report, in this order'));
          for (const id of config.charts) add(id, true, known.has(id) ? undefined : 'not offered for this data');
        }
        for (const tab of ['overview', 'distributions', 'correlation', 'plots']) {
          const rest = (contents?.charts ?? []).filter((c) => c.tab === tab && !config.charts.includes(c.id));
          if (!rest.length) continue;
          list.append(groupLabel(TAB_LABELS[tab]));
          for (const c of rest) add(c.id, false);
        }
        renderSummary();
      }
      const chartSel_visible = (): string[] => [...config.charts, ...(contents?.charts ?? []).map((c) => c.id).filter((id) => !config.charts.includes(id))];

      const move = <T>(items: readonly T[], at: number, by: number): T[] | undefined => {
        const to = at + by;
        if (at < 0 || to < 0 || to >= items.length) return undefined;
        const out = [...items];
        [out[at], out[to]] = [out[to], out[at]];
        return out;
      };
      const moveSection = (by: number): void => {
        const all = sectionsNow();
        const next = move(all, all.findIndex((s) => s.id === focusedSection), by);
        if (!next) return;
        commit({ ...config, sections: next });
        renderSections();
        sectionsCol.list.querySelectorAll<HTMLInputElement>('input')[next.findIndex((s) => s.id === focusedSection)]?.focus();
      };
      const moveChart = (by: number): void => {
        if (!focusedChart || !config.charts.includes(focusedChart)) return;
        const next = move(config.charts, config.charts.indexOf(focusedChart), by);
        if (!next) return;
        commit({ ...config, charts: next });
        renderCharts();
        chartsCol.list.querySelectorAll<HTMLInputElement>('input')[next.indexOf(focusedChart)]?.focus();
      };
      sectionsCol.up.addEventListener('click', () => moveSection(-1));
      sectionsCol.down.addEventListener('click', () => moveSection(1));
      chartsCol.up.addEventListener('click', () => moveChart(-1));
      chartsCol.down.addEventListener('click', () => moveChart(1));

      // ── Summary line and footer ────────────────────────────────────────────
      const summary = el('div', undefined, 'color:var(--text-secondary)');
      function renderSummary(): void {
        if (!contents) return;
        const info = new Map(contents.sections.map((s) => [s.id, s]));
        const on = sectionsNow().filter((s) => s.on && info.get(s.id)?.available && s.id !== 'charts').length;
        const charts = sectionsNow().find((s) => s.id === 'charts')?.on ? config.charts.length : 0;
        summary.textContent = `${on} section${on === 1 ? '' : 's'} and ${charts} chart${charts === 1 ? '' : 's'}. The title page and the data details are always included.`
          + (config.charts.length && !charts ? ' The Charts section is off, so no chart is included.' : '');
      }

      const footer = el('div', undefined, 'display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap');
      const note = el('span', 'For a PDF: Present, then Print in the browser and choose Save as PDF, Landscape.', 'color:var(--text-dim);flex:1;min-width:200px');
      const buttons = el('div', undefined, 'display:flex;gap:8px;align-items:center');
      const status = el('span', '', 'color:var(--text-secondary);display:none');
      status.setAttribute('role', 'status');
      const cancelBtn = button('Cancel');
      const saveBtn = button('Save as HTML…');
      const presentBtn = button('Present', 'primary');
      buttons.append(status, cancelBtn, saveBtn, presentBtn);
      footer.append(note, buttons);

      const busy = (on: boolean): void => {
        status.style.display = on ? '' : 'none';
        saveBtn.style.display = on ? 'none' : '';
        presentBtn.style.display = on ? 'none' : '';
        for (const b of [saveAsBtn, renameBtn, deleteBtn, sectionsCol.up, sectionsCol.down, chartsCol.up, chartsCol.down]) b.disabled = on;
      };
      cancelBtn.addEventListener('click', () => { if (running) { running.abort(); } else handle.close(); });

      const make = async (then: (html: string) => Promise<void> | void, onFail?: () => void): Promise<void> => {
        if (running) return;
        running = new AbortController();
        busy(true);
        try {
          const sections = sectionsNow().filter((s) => s.on).map((s) => s.id);
          const html = await renderReportDeck(options.maps, {
            scope,
            sections,
            charts: sections.includes('charts') ? config.charts : [],
            title: config.title.trim() ? fillTitle(config.title, options.fields) : undefined,
            subtitle: config.subtitle.trim() || (isStandard(config) ? undefined : config.name),
            producer: { name: 'tsmap', version: options.appVersion, url: 'https://wafertools.github.io', icon: await markDataUrl() },
            details: options.sources.length ? [{ label: options.sources.length === 1 ? 'Source file' : 'Source files', value: options.sources.join(', ') }] : [],
            gallery: options.gallery,
            onProgress: (message) => { status.textContent = message; },
            signal: running.signal,
          });
          await then(html);
          handle.close();
        } catch (err) {
          onFail?.();
          if ((err as { name?: string })?.name === 'AbortError') options.log('info', 'Report cancelled.');
          else options.log('error', `The report could not be made: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          running = undefined;
          busy(false);
        }
      };
      presentBtn.addEventListener('click', () => {
        // The window opens now, while the click still counts as the user's: a browser blocks one opened later.
        const early = options.presentStart?.();
        void make((html) => {
          if (early) early.show(html); else options.present(html);
          options.log('info', `Report opened: ${config.name}.`);
        }, () => early?.close());
      });
      saveBtn.addEventListener('click', () => void make(async (html) => {
        const name = `${(options.fields.lot ?? options.fields.wafer ?? 'report').replace(/[^\w.-]+/g, '_')}-report.html`;
        if (await options.save(html, name)) options.log('info', `Report saved: ${name}.`);
      }));

      // ── Assembly ───────────────────────────────────────────────────────────
      const loading = el('div', 'Reading what this report can hold…', 'color:var(--text-secondary)');
      body.append(configRow, nameRow, titleRow, subtitleRow, loading, lists, summary, footer);
      lists.style.display = 'none';

      function refresh(): void {
        buildPicker();
        deleteBtn.textContent = isStandard(config) ? 'Restore standard' : 'Delete';
        renameBtn.disabled = isStandard(config);
        for (const r of [titleRow, subtitleRow]) (r as HTMLElement & { sync?: () => void }).sync?.();
        renderSections();
        renderCharts();
      }
      refresh();
      void reportContents(options.maps, scope, options.gallery.insights?.plots ?? []).then((c) => {
        contents = c;
        loading.remove();
        lists.style.display = 'grid';
        refresh();
      }).catch((err: unknown) => {
        loading.textContent = `What this report can hold could not be read: ${err instanceof Error ? err.message : String(err)}`;
      });
    },
  });
}
