// Presentation…: choose what a report holds (its sections and charts, in order), keep the choice under a name, and make the
// report as a slide deck to present in the browser, or save as HTML or PowerPoint. A configuration is saved as it is
// changed, as plots are, so Close only closes. wmap makes the report (`renderReportDeck`, and `renderReportSlides` for
// reportPptx.ts to write) and says what it can hold (`reportContents`); this dialog is tsmap's choice of it.

import { presentationPresets, reportContents, renderReportDeck, renderReportSlides } from '@wafertools/wafermap/render';
import type { GalleryOptions, ReportContents, ReportDeckRequest, ReportScope, ReportSectionId } from '@wafertools/wafermap/render';
import { writeReportPptx } from './reportPptx';
import type { WaferMapResult } from '@wafertools/wafermap';
import { openModal, confirmDialog } from './modal';
import { makeMenuSelect } from './menuSelect';
import { appendMenuHeading, makeMenuRow, openAnchoredMenu, setMenuRowChecked } from './anchoredMenu';
import { createRangeSelection } from './listSelection';
import { attachTooltip } from './tooltip';
import {
  configById, currentConfig, fillTitle, isBuiltIn, isStandard, loadReportConfigs, presetId, presetKeys, presetOf, shippedConfig, orderedCharts, orderedSections, withChartRows, removeConfig, saveAs, saveReportConfigs,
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
  presentStart?: () => { show: (html: string) => void; close: () => void; /** Where the charts are drawn: the window in front. */ document?: Document } | undefined;
  /** Saves the report under `name`: the HTML deck as text, a PowerPoint file as a Blob. */
  save: (content: string | Blob, name: string) => Promise<boolean>;
  log: (level: 'info' | 'warn' | 'error', message: string) => void;
}

/** Sections that hold only charts: not counted as sections in the summary line. */
const CHART_ONLY: ReadonlySet<string> = new Set(['correlation', 'my-plots']);
const TAB_LABELS: Readonly<Record<string, string>> = { overview: 'Overview', distributions: 'Distributions', correlation: 'Correlation', plots: 'My charts' };

/** The wafertools mark for the title page, as a `data:` URL (the deck is one file); none when it cannot be read. */
async function markDataUrl(): Promise<string | undefined> {
  try {
    // Relative to the page, as the web build is served from a folder (/tsmap/app/), not from the site root.
    const res = await fetch(new URL('pwa-512.png', document.baseURI));
    const blob = await res.blob();
    // A missing file is an error page, never a picture for the title slide.
    if (!res.ok || !blob.type.startsWith('image/')) return undefined;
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
    title: `Presentation (${scope === 'lot' ? `${options.maps.length} wafer${options.maps.length === 1 ? '' : 's'}` : options.fields.wafer ?? 'wafer'})`,
    sizing: 'content',
    contentSize: { width: 'min(92vw, 900px)', height: 'min(88vh, 760px)' },
    bodyOverflow: 'hidden',
    maximizable: false,
    onClose: () => running?.abort(),
    mount(body) {
      css(body, body.style.cssText + ';padding:16px;gap:10px;font-size:12px;color:var(--text-light);display:flex;flex-direction:column');

      // ── Configuration ──────────────────────────────────────────────────────
      const configRow = el('div', undefined, 'display:flex;gap:8px;align-items:center;flex-wrap:wrap');
      const configLabel = el('span', 'Presentation', 'min-width:84px;color:var(--text-secondary)');
      const saveAsBtn = button('Save as…');
      const renameBtn = button('Rename…');
      const deleteBtn = button('Delete');
      const nameRow = el('div', undefined, 'display:none;gap:8px;align-items:center');
      const nameInput = el('input', undefined, INPUT_STYLE);
      nameInput.type = 'text';
      nameInput.setAttribute('aria-label', 'Configuration name');
      const nameOk = button('Save');
      const nameCancel = button('Cancel');
      nameRow.append(el('span', 'Name', 'min-width:84px;color:var(--text-secondary)'), nameInput, nameOk, nameCancel);
      let naming: 'save-as' | 'rename' | undefined;

      // The picker: the ready-made presentations, which can be ticked together (Full report only alone), then the user's own,
      // one at a time. Ticking keeps the menu open, so several can be ticked in turn.
      const presets = presentationPresets(scope);
      /** A ready-made presentation has something to show for this data unless none of its own sections has. */
      const offered = (key: string): boolean => {
        const needs = presets.find((p) => p.key === key)?.needs;
        if (!needs?.length || !contents) return true;
        return needs.some((id) => contents?.sections.find((x) => x.id === id)?.available);
      };
      const choose = (c: ReportConfig): void => {
        commit(c);
        refresh();
        // A presentation about chosen tests asks for them when none are chosen yet.
        if (c.needsTests && !chosenTests().length) { closeMenu?.(); pickTests(); }
      };
      let closeMenu: (() => void) | undefined;
      const openPicker = (): void => {
        if (closeMenu) { closeMenu(); return; }
        closeMenu = openAnchoredMenu(picker, {
          minWidth: `${picker.offsetWidth}px`, maxWidth: '520px', fontSize: '12px', stack: true,
          menu: { label: 'Presentation' }, onClose: () => { closeMenu = undefined; },
        }, (popup, close) => {
          appendMenuHeading(popup, 'Ready-made: tick several to combine them', true);
          const rows = new Map<string, HTMLButtonElement>();
          const sync = (): void => { const on = new Set(presetKeys(config)); for (const [k, r] of rows) setMenuRowChecked(r, on.has(k)); };
          for (const p of presets) {
            const ok = offered(p.key);
            const r = makeMenuRow(close, {
              label: p.name, checked: presetKeys(config).includes(p.key), keepOpen: true, enabled: ok,
              hint: ok ? p.description : `${p.description} This data has nothing for it to show.`,
              onClick: () => {
                const now = presetKeys(config);
                const keys = p.key === 'full' ? ['full']
                  : now.includes(p.key) ? now.filter((k) => k !== p.key)
                    : [...now.filter((k) => k !== 'full'), p.key];
                // Unticking the last one leaves it ticked: a presentation always has something in it.
                const next = configById(state, scope, presetId(scope, keys.length ? keys : [p.key]));
                if (next) choose(next);
                sync();
              },
            });
            rows.set(p.key, r);
            popup.append(r);
          }
          const own = state.configs.filter((c) => c.scope === scope && !isBuiltIn(c));
          if (own.length) {
            appendMenuHeading(popup, 'Your configurations');
            for (const c of own) {
              const line = el('div', undefined, 'display:flex;align-items:center;gap:2px');
              const r = makeMenuRow(close, { label: c.name, onClick: () => choose(c), hint: 'Use this configuration' });
              r.style.flex = '1';
              r.style.minWidth = '0';
              r.setAttribute('role', 'menuitemradio');
              r.setAttribute('aria-checked', String(c.id === config.id));
              if (c.id === config.id) r.style.fontWeight = '600';
              const action = (glyph: string, label: string, tip: string, run: () => void): HTMLButtonElement => {
                const b = el('button', glyph, 'flex-shrink:0;font-size:14px');
                b.type = 'button';
                b.className = 'btn-icon';
                b.setAttribute('aria-label', `${label} ${c.name}`);
                attachTooltip(b, tip);
                b.addEventListener('click', (e) => { e.stopPropagation(); close(); run(); });
                return b;
              };
              line.append(
                r,
                action('✎', 'Rename', 'Rename this configuration', () => { choose(c); startNaming('rename'); }),
                action('×', 'Delete', 'Delete this configuration', () => { void deleteOwn(c); }),
              );
              popup.append(line);
            }
          }
        });
      };
      const picker = el('button', '', 'flex:1;text-align:left;display:flex;align-items:center;gap:6px');
      picker.type = 'button';
      picker.className = 'btn-secondary';
      picker.setAttribute('aria-haspopup', 'menu');
      const pickerText = el('span', '', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap');
      picker.append(pickerText, el('span', '▾', 'color:var(--text-dim)'));
      picker.addEventListener('click', openPicker);
      attachTooltip(picker, () => presetOf(config)?.description ?? 'Choose which sections and charts the presentation has. Ready-made ones can be ticked together, changed, and restored as they ship.');
      const buildPicker = (): void => {
        pickerText.textContent = config.name;
        picker.setAttribute('aria-label', `Presentation: ${config.name}`);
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
      attachTooltip(saveAsBtn, 'Keep this choice of sections and charts as a new configuration, under a new name');
      attachTooltip(renameBtn, 'Give this configuration a new name. Ready-made configurations keep their names.');
      attachTooltip(deleteBtn, () => (isBuiltIn(config)
        ? 'Put this ready-made configuration back as it ships. Your changes to it are lost.'
        : 'Delete this configuration'));
      attachTooltip(nameOk, () => (naming === 'rename' ? 'Rename the configuration' : 'Save the configuration under this name'));
      attachTooltip(nameCancel, 'Close the name field without saving');
      saveAsBtn.addEventListener('click', () => startNaming('save-as'));
      renameBtn.addEventListener('click', () => startNaming('rename'));
      nameOk.addEventListener('click', finishNaming);
      nameCancel.addEventListener('click', endNaming);
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); finishNaming(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endNaming(); }
      });
      /** Deletes one of the user's own configurations, after asking; if it was the one in use, the report falls back to the standard one. */
      const deleteOwn = async (c: ReportConfig): Promise<void> => {
        if (!await confirmDialog({ title: 'Delete configuration', message: `Delete ${c.name}? This cannot be undone.`, confirmLabel: 'Delete' })) return;
        state = removeConfig(state, c);
        saveReportConfigs(state);
        config = currentConfig(state, scope);
        refresh();
      };
      deleteBtn.addEventListener('click', async () => {
        const shipped = shippedConfig(config);
        if (shipped) {
          // A ready-made configuration is never deleted; this puts it back as it ships.
          if (!await confirmDialog({ title: 'Restore', message: `Put ${config.name} back as it ships? Your changes to it are lost.`, confirmLabel: 'Restore' })) return;
          commit(shipped);
        } else {
          await deleteOwn(config);
          return;
        }
        refresh();
      });

      // ── Title and subtitle ─────────────────────────────────────────────────
      /**
       * A text field of the configuration. `shown` is what it shows when the configuration holds nothing (the title the report
       * will have), so the field always says what will be used; typing that same text, or clearing the field, keeps nothing.
       */
      const field = (label: string, placeholder: string, tip: string, read: () => string, write: (v: string) => void, shown: () => string = () => ''): HTMLElement => {
        const row = el('label', undefined, 'display:flex;gap:8px;align-items:center');
        const input = el('input', undefined, INPUT_STYLE);
        input.type = 'text';
        input.placeholder = placeholder;
        input.addEventListener('input', () => write(input.value.trim() === shown() ? '' : input.value));
        input.addEventListener('blur', () => { if (!input.value.trim()) input.value = shown(); });
        row.append(el('span', label, 'min-width:84px;color:var(--text-secondary)'), input);
        // On the row once it holds its label, not on the field: the field keeps its label as its name.
        attachTooltip(row, tip);
        (row as HTMLElement & { sync?: () => void }).sync = () => { input.value = read() || shown(); };
        return row;
      };
      // What the report is about, as a title names it: the lot, and for a wafer report the wafer.
      const subject = (): string | undefined => {
        const { lot, wafer } = options.fields;
        return scope === 'lot' ? (lot ? `Lot ${lot}` : undefined) : [lot, wafer].filter(Boolean).join(' · ') || undefined;
      };
      /**
       * The title used when none is typed: a configuration other than the standard one names itself ("Bin analysis — Lot
       * L1"), so the report says what it is; the standard one has the report's own title.
       */
      const defaultTitle = (): string => {
        if (isStandard(config)) return contents?.title ?? '';
        // About chosen tests, the title names them: "Test report — iddq_uA, Lot PROD-LOT-12".
        const about = [chosenTests().map(testName).join(', '), subject()].filter(Boolean).join(', ');
        return [config.name, about].filter(Boolean).join(' — ');
      };
      const titleRow = field('Title', '{lot}, {wafer} and {product} are filled from the data',
        'The title on the first slide. Leave it to use the title shown, or type your own: {lot}, {wafer} and {product} are filled from the data.',
        () => config.title, (v) => commit({ ...config, title: v }), defaultTitle);
      const subtitleRow = field('Subtitle', 'A second line on the title page', 'A second line under the title, for example the meeting or the purpose', () => config.subtitle, (v) => commit({ ...config, subtitle: v }));

      // ── Tests ──────────────────────────────────────────────────────────────
      // The tests the presentation is about: its test tables, test value maps and group comparison cover only these, and a
      // chart of one test is drawn once for each. A test this data lacks is left out.
      const chosenTests = (): number[] => (config.tests ?? []).filter((n) => !contents || contents.tests.some((t) => t.testNumber === n));
      const testName = (n: number): string => contents?.tests.find((t) => t.testNumber === n)?.name ?? `Test ${n}`;
      const testsRow = el('div', undefined, 'display:flex;gap:8px;align-items:center');
      const testsText = el('span', 'All tests', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-secondary)');
      const chooseTestsBtn = button('Choose tests…');
      const allTestsBtn = button('All tests');
      testsRow.append(el('span', 'Tests', 'min-width:84px;color:var(--text-secondary)'), testsText, chooseTestsBtn, allTestsBtn);
      attachTooltip(chooseTestsBtn, () => `Choose up to ${contents?.maxTests ?? 6} tests: the test tables, the test value maps and the group comparison cover only those, and a chart of one test is drawn for each`);
      attachTooltip(allTestsBtn, 'Cover every test again');
      const syncTests = (): void => {
        const t = chosenTests();
        testsText.textContent = t.length ? t.map(testName).join(', ') : 'All tests';
        allTestsBtn.style.display = t.length ? '' : 'none';
        chooseTestsBtn.disabled = !contents?.tests.length;
      };
      allTestsBtn.addEventListener('click', () => { const { tests: _t, ...rest } = config; commit(rest); refresh(); });
      chooseTestsBtn.addEventListener('click', () => pickTests());

      /** The test picker: a filtered list of the data's tests, at most the library's limit ticked. */
      function pickTests(): void {
        if (!contents?.tests.length) return;
        const all = contents.tests;
        const max = contents.maxTests;
        const picked = new Set(chosenTests());
        const picker = openModal({
          title: 'Choose tests',
          sizing: 'content',
          contentSize: { width: 'min(92vw, 520px)', height: 'min(80vh, 600px)' },
          bodyOverflow: 'hidden',
          maximizable: false,
          mount(b) {
            css(b, b.style.cssText + ';padding:16px;gap:10px;display:flex;flex-direction:column;font-size:12px;color:var(--text-light)');
            const intro = el('p', `Choose up to ${max} tests. The presentation's test tables, test value maps and group comparison cover only these, and a chart of one test is drawn for each.`, 'margin:0;color:var(--text-secondary)');
            // Not stretched: the field's own height in the column.
            const filter = el('input', undefined, `${INPUT_STYLE};flex:none`);
            filter.type = 'search';
            filter.placeholder = 'Filter tests';
            filter.setAttribute('aria-label', 'Filter tests');
            const box = el('div', undefined, LIST_STYLE);
            box.setAttribute('role', 'group');
            box.setAttribute('aria-label', 'Tests');
            const count = el('span', '', 'flex:1;color:var(--text-secondary)');
            count.setAttribute('role', 'status');
            const cancel = button('Cancel');
            const ok = button('Use these tests', 'primary');
            const foot = el('div', undefined, 'display:flex;gap:8px;align-items:center');
            foot.append(count, cancel, ok);
            const render = (): void => {
              const q = filter.value.trim().toLowerCase();
              box.replaceChildren();
              for (const t of all) {
                if (q && !`${t.name} ${t.testNumber}`.toLowerCase().includes(q)) continue;
                const on = picked.has(t.testNumber);
                const full = !on && picked.size >= max;
                const r = el('label', undefined, 'display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--border-mid);cursor:pointer');
                r.className = 'click-row';
                const cb = el('input');
                cb.type = 'checkbox';
                cb.checked = on;
                cb.disabled = full;
                cb.addEventListener('change', () => { if (cb.checked) picked.add(t.testNumber); else picked.delete(t.testNumber); render(); });
                // wmap's label: the name, and the unit unless the name states it.
                r.append(cb, el('span', t.label, 'flex:1'), el('span', t.functional ? 'Functional' : String(t.testNumber), 'color:var(--text-dim)'));
                if (full) { r.style.opacity = '0.5'; attachTooltip(r, `At most ${max} tests: untick one to choose this one`); }
                box.append(r);
              }
              count.textContent = `${picked.size} of at most ${max} chosen`;
              ok.disabled = picked.size === 0;
            };
            filter.addEventListener('input', render);
            ok.addEventListener('click', () => {
              commit({ ...config, tests: all.filter((t) => picked.has(t.testNumber)).map((t) => t.testNumber) });
              picker.close();
              refresh();
            });
            cancel.addEventListener('click', () => picker.close());
            attachTooltip(ok, 'Make the presentation about these tests');
            attachTooltip(cancel, 'Close without changing the tests');
            b.append(intro, filter, box, foot);
            render();
            filter.focus();
          },
        });
      }

      // ── Sections, each with its charts ─────────────────────────────────────
      // One list: each section, then the Insights charts that belong to it, indented. A chart is in the report when it
      // and its section are ticked; a section ticked off greys its charts but keeps their ticks. Ticking never moves a
      // row; Move up / Move down move the focused section with its charts, or the focused chart within its section.
      const lists = el('div', undefined, 'display:flex;flex-direction:column;gap:6px;flex:1;min-height:0');
      const head = el('div', undefined, 'display:flex;gap:8px;align-items:center');
      const allBtn = button('Select all');
      const noneBtn = button('Select none');
      head.append(el('div', 'Sections and their charts', 'font-weight:600;color:var(--text-primary);font-size:13px;flex:1'), allBtn, noneBtn);
      const list = el('div', undefined, LIST_STYLE);
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', 'Sections and their charts');
      const upBtn = button('Move up');
      const downBtn = button('Move down');
      attachTooltip(allBtn, 'Tick every section and every chart');
      attachTooltip(noneBtn, 'Untick every section and every chart');
      attachTooltip(upBtn, 'Move the selected section, with its charts, one place up; or the selected chart one place up within its section');
      attachTooltip(downBtn, 'Move the selected section, with its charts, one place down; or the selected chart one place down within its section');
      const moves = el('div', undefined, 'display:flex;gap:8px');
      moves.append(upBtn, downBtn);
      lists.append(head, list, moves);

      type Key = string; // 's:<section id>' or 'c:<chart id>'
      let focused: Key | undefined;
      const sectionIds = (): ReportSectionId[] => (contents?.sections ?? []).map((x) => x.id);
      const sectionsNow = (): Array<{ id: ReportSectionId; on: boolean }> => orderedSections(config, sectionIds());
      const chartInfo = (id: string) => contents?.charts.find((c) => c.id === id);
      const sectionOf = (id: string): ReportSectionId => chartInfo(id)?.section ?? 'my-plots';
      const chartsNow = (): Array<{ id: string; on: boolean }> => orderedCharts(config, (contents?.charts ?? []).map((c) => c.id));
      const sectionOn = (id: ReportSectionId): boolean => sectionsNow().find((x) => x.id === id)?.on ?? false;
      /** Every row in list order: a section, then its charts. */
      const rowsNow = (): Array<{ key: Key; id: string; chart: boolean; on: boolean }> => {
        const charts = chartsNow();
        return sectionsNow().flatMap((sec) => [
          { key: `s:${sec.id}`, id: sec.id as string, chart: false, on: sec.on },
          ...charts.filter((c) => sectionOf(c.id) === sec.id).map((c) => ({ key: `c:${c.id}`, id: c.id, chart: true, on: c.on })),
        ]);
      };
      const setSection = (id: ReportSectionId, on: boolean): void => commit({ ...config, sections: sectionsNow().map((x) => (x.id === id ? { ...x, on } : x)) });
      const setChart = (id: string, on: boolean): void => commit(withChartRows(config, chartsNow().map((c) => (c.id === id ? { ...c, on } : c))));
      const setRow = (key: Key, on: boolean): void => (key.startsWith('s:') ? setSection(key.slice(2) as ReportSectionId, on) : setChart(key.slice(2), on));
      const selection = createRangeSelection<Key>({
        visibleIds: () => rowsNow().map((r) => r.key),
        isSelected: (key) => rowsNow().find((r) => r.key === key)?.on ?? false,
        setSelected: setRow,
        onChanged: () => renderList(),
        focusRow: (n) => list.querySelectorAll<HTMLInputElement>('input[data-row]')[n]?.focus(),
      });

      /** A list row: a checkbox and its label; `note` greys it with the reason it has nothing to show, `tag` adds a grey word (a chart's tab). */
      const row = (label: string, on: boolean, note: string | undefined, onToggle: (on: boolean) => void, tag?: string): { row: HTMLElement; box: HTMLInputElement } => {
        const r = el('label', undefined, 'display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--border-mid);cursor:pointer');
        r.className = 'click-row';
        const box = el('input');
        box.type = 'checkbox';
        box.checked = on;
        // The list's own rows, apart from the settings rows' controls: what range selection and Move up / down count.
        box.dataset.row = '1';
        box.addEventListener('change', () => onToggle(box.checked));
        r.append(box, el('span', label, `flex:1;${note ? 'color:var(--text-dim)' : ''}`));
        if (note) r.append(el('span', note, 'color:var(--text-dim);font-weight:400'));
        if (tag) r.append(el('span', tag, 'color:var(--text-dim);font-size:12px;font-weight:400'));
        return { row: r, box };
      };

      // The data's bins: the Bins choice is offered when it has both.
      const hasHard = options.maps.some((m) => m.dies.some((d) => d.hbin != null));
      const hasSoft = options.maps.some((m) => m.dies.some((d) => d.sbin != null));

      /** A settings row under a section: its label and control, greyed like the section's charts while it is off. */
      const settingRow = (label: string, control: HTMLElement, section: ReportSectionId, tip: string): HTMLElement => {
        const r = el('div', undefined, 'display:flex;align-items:center;gap:8px;padding:4px 8px 4px 2rem;border-bottom:1px solid var(--border-mid)');
        r.append(el('span', label, 'min-width:120px;color:var(--text-secondary)'), control);
        attachTooltip(control, tip);
        if (!sectionOn(section)) r.style.opacity = '0.5';
        return r;
      };
      const choice = (label: string, values: ReadonlyArray<readonly [string, string]>, current: string, set: (v: string) => void): HTMLButtonElement =>
        makeMenuSelect([{ group: '', options: values.map(([value, text]) => ({ value, label: text })) }], current, set, { ariaLabel: label, className: 'btn-secondary' });

      const tick = (label: string, on: boolean, set: (on: boolean) => void): HTMLElement => {
        const cb = el('input');
        cb.type = 'checkbox';
        cb.checked = on;
        cb.setAttribute('aria-label', label);
        cb.addEventListener('change', () => set(cb.checked));
        const l = el('label', undefined, 'display:inline-flex;align-items:center;gap:6px');
        l.append(cb, el('span', label));
        return l;
      };

      /** The settings of a section that has them: the items', the wafer maps', the bins' and the test value maps'. */
      function appendSettings(id: ReportSectionId): void {
        const maps = config.maps ?? {};
        const setMaps = (patch: Partial<NonNullable<ReportConfig['maps']>>): void => { commit({ ...config, maps: { ...maps, ...patch } }); renderList(); };
        if ((id === 'gallery' || id === 'wafer-map') && hasHard && hasSoft) {
          list.append(settingRow('Bins', choice('Bins', [['hard', 'Hard bins'], ['soft', 'Soft bins']], maps.bins ?? 'hard', (v) => setMaps({ bins: v as 'hard' | 'soft' })),
            id, 'Which bins the maps show'));
        }
        if (id === 'gallery') {
          list.append(settingRow('Maps per slide', choice('Maps per slide', [['auto', 'As many as fit'], ['12', '12'], ['6', '6'], ['2', '2'], ['1', '1, large, with its legend']],
            String(maps.perSlide ?? 'auto'), (v) => setMaps({ perSlide: v === 'auto' ? 'auto' : Number(v) as 12 | 6 | 2 | 1 })),
          id, 'How many wafer maps go on one slide. Fewer maps are drawn larger.'));
          list.append(settingRow('Order', choice('Order', [['loaded', 'As loaded'], ['lowest', 'Lowest yield first']], maps.order ?? 'loaded', (v) => setMaps({ order: v as 'loaded' | 'lowest' })),
            id, 'The order of the wafer maps'));
          list.append(settingRow('Stacked fails', tick('Stacked fails map first', !!maps.stacked, (on) => setMaps({ stacked: on })),
            id, 'Before the wafers\u2019 maps, one map of the lot: at each die position, the number of wafers on which the die fails'));
          list.append(settingRow('Wafer maps', tick('The wafers\u2019 maps', maps.grid !== false, (on) => setMaps({ grid: on })),
            id, 'A map of each wafer. Untick to show the Stacked fails map alone.'));
        }
        if (id === 'bins' && scope === 'lot') {
          list.append(settingRow('Fail bin maps', choice('Fail bin maps', [['0', 'None'], ['3', 'The 3 largest fail bins'], ['5', 'The 5 largest fail bins']],
            String(maps.binStacks ?? 0), (v) => setMaps({ binStacks: Number(v) as 0 | 3 | 5 })),
          id, 'Stacked maps of the largest fail bins: at each die position, the number of wafers on which the die has that bin'));
        }
        if (id === 'items') {
          const items = config.items ?? {};
          const setItems = (patch: Partial<NonNullable<ReportConfig['items']>>): void => { commit({ ...config, items: { ...items, ...patch } }); renderList(); };
          list.append(settingRow('Items', choice('Items', [['5', '5'], ['10', '10'], ['all', 'All']], String(items.count ?? 10),
            (v) => setItems({ count: v === 'all' ? 'all' : Number(v) as 5 | 10 })),
          id, 'How many items get a slide of their own, the most important first'));
          list.append(settingRow('Low items', choice('Low items', [['table', 'In one table at the end'], ['omit', 'Leave out']], items.low ?? 'table',
            (v) => setItems({ low: v as 'table' | 'omit' })),
          id, 'The items of Low importance: listed together in one table after the others, or left out'));
          list.append(settingRow('Maps', tick('Maps of the dies', items.maps !== false, (on) => setItems({ maps: on })),
            id, 'Beside each item\u2019s chart, maps that mark the dies it is about'));
        }
        if (id === 'value-maps' && scope === 'lot') {
          list.append(settingRow('Maps', choice('Test value maps', [['stacked', 'Stacked: one map per test'], ['every', 'Every wafer\u2019s map of each test']],
            config.valueMaps?.layout ?? 'stacked', (v) => { commit({ ...config, valueMaps: { layout: v as 'stacked' | 'every' } }); renderList(); }),
          id, 'Stacked: each die position\u2019s value over the wafers, combined as the app\u2019s stacked maps are. Every wafer: a map of each wafer.'));
        }
      }

      function renderList(): void {
        const scroll = list.scrollTop;
        list.replaceChildren();
        const info = new Map((contents?.sections ?? []).map((x) => [x.id, x]));
        const groupLabel = new Map((contents?.groups ?? []).map((g) => [g.id, g.label]));
        let lastGroup: string | undefined;
        for (const r of rowsNow()) {
          // A heading where the Insights Overview group changes: the sections are grouped as the Overview groups them.
          if (!r.chart) {
            const g = info.get(r.id as ReportSectionId)?.group;
            if (g && g !== lastGroup) list.append(el('div', groupLabel.get(g) ?? g, 'padding:8px 8px 2px;font-size:12px;font-weight:600;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.04em;border-bottom:1px solid var(--border-mid)'));
            lastGroup = g;
          }
          let label: string, note: string | undefined, tag: string | undefined;
          if (r.chart) {
            const c = chartInfo(r.id);
            label = c?.title ?? r.id;
            note = c ? undefined : 'not offered for this data';
            tag = c ? TAB_LABELS[c.tab] : undefined;
          } else {
            const i = info.get(r.id as ReportSectionId);
            if (!i) continue;
            label = i.label;
            note = i.available ? undefined : i.empty;
          }
          const { row: el2, box } = row(label, r.on, note, (on) => {
            setRow(r.key, on);
            selection.setAnchor(r.key);
            // A section's tick greys or ungreys its charts; a chart's changes its own box only.
            if (r.chart) renderSummary(); else renderList();
          }, tag);
          if (r.chart) {
            el2.style.paddingLeft = '2rem';
            // Greyed, not unticked, while its section is off: ticking the section again brings it back as it was.
            if (!sectionOn(sectionOf(r.id))) {
              el2.style.opacity = '0.5';
              const sectionName = info.get(sectionOf(r.id) as ReportSectionId)?.label ?? sectionOf(r.id);
              attachTooltip(el2, `Left out while its section, ${sectionName}, is unticked. Tick the section to bring it back.`);
            }
          } else {
            el2.style.fontWeight = '600';
            // All · None: tick or untick this section's charts only, leaving the section's own tick alone.
            const mine = chartsNow().filter((c) => sectionOf(c.id) === r.id);
            if (mine.length) {
              const name = info.get(r.id as ReportSectionId)?.label ?? r.id;
              const pick = (on: boolean): void => {
                const ids = new Set(mine.map((c) => c.id));
                commit(withChartRows(config, chartsNow().map((c) => (ids.has(c.id) ? { ...c, on } : c))));
                renderList();
              };
              const link = (text: string, label: string, on: boolean): HTMLButtonElement => {
                const b = el('button', text, 'padding:2px 4px;font-weight:400');
                b.className = 'btn-link';
                b.type = 'button';
                b.setAttribute('aria-label', label);
                attachTooltip(b, `${label}. The section's own tick does not change.`);
                b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); pick(on); });
                return b;
              };
              el2.append(
                link('All', `Tick all charts of ${name}`, true),
                el('span', '·', 'color:var(--text-dim);font-weight:400'),
                link('None', `Untick all charts of ${name}`, false),
              );
            }
          }
          box.addEventListener('click', (e) => { if (selection.handleClick(r.key, e)) e.preventDefault(); });
          box.addEventListener('keydown', (e) => { if (selection.handleKeydown(r.key, e)) e.preventDefault(); });
          box.addEventListener('focus', () => { focused = r.key; });
          list.append(el2);
          if (!r.chart) appendSettings(r.id as ReportSectionId);
        }
        list.scrollTop = scroll;
        renderSummary();
      }

      const move = <T>(items: readonly T[], at: number, by: number): T[] | undefined => {
        const to = at + by;
        if (at < 0 || to < 0 || to >= items.length) return undefined;
        const out = [...items];
        [out[at], out[to]] = [out[to], out[at]];
        return out;
      };
      const moveFocused = (by: number): void => {
        if (!focused) return;
        const id = focused.slice(2);
        if (focused.startsWith('s:')) {
          const all = sectionsNow();
          const next = move(all, all.findIndex((x) => x.id === id), by);
          if (!next) return;
          commit({ ...config, sections: next });
        } else {
          // Within its section: swap with the chart before or after it there, the other sections' charts untouched.
          const all = chartsNow();
          const mine = all.filter((c) => sectionOf(c.id) === sectionOf(id));
          const next = move(mine, mine.findIndex((c) => c.id === id), by);
          if (!next) return;
          let k = 0;
          commit(withChartRows(config, all.map((c) => (sectionOf(c.id) === sectionOf(id) ? next[k++] : c))));
        }
        const key = focused;
        renderList();
        list.querySelectorAll<HTMLInputElement>('input[data-row]')[rowsNow().findIndex((r) => r.key === key)]?.focus();
      };
      upBtn.addEventListener('click', () => moveFocused(-1));
      downBtn.addEventListener('click', () => moveFocused(1));
      const selectAll = (on: boolean): void => {
        commit(withChartRows({ ...config, sections: sectionsNow().map((x) => ({ ...x, on })) }, chartsNow().map((c) => ({ ...c, on }))));
        renderList();
      };
      allBtn.addEventListener('click', () => selectAll(true));
      noneBtn.addEventListener('click', () => selectAll(false));

      // ── Summary line and footer ────────────────────────────────────────────
      const summary = el('div', undefined, 'color:var(--text-secondary)');
      function renderSummary(): void {
        if (!contents) return;
        const info = new Map(contents.sections.map((x) => [x.id, x]));
        const ticked = new Set(sectionsNow().filter((x) => x.on && info.get(x.id)?.available && !CHART_ONLY.has(x.id)).map((x) => x.id));
        // With Worth a look in, what was compared is its closing line, not a section of its own.
        if (ticked.has('highlights')) ticked.delete('compared');
        const on = ticked.size;
        const charts = config.charts.filter((id) => sectionOn(sectionOf(id))).length;
        const greyed = config.charts.length - charts;
        const tests = chosenTests().length;
        summary.textContent = `${on} section${on === 1 ? '' : 's'} and ${charts} chart${charts === 1 ? '' : 's'}${tests ? `, about ${tests} test${tests === 1 ? '' : 's'}` : ''}. The title page, the contents and the data details are always included.`
          + (greyed ? ` ${greyed} ticked chart${greyed === 1 ? ' is' : 's are'} left out because ${greyed === 1 ? 'its section is' : 'their sections are'} off.` : '');
      }

      const footer = el('div', undefined, 'display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap');
      const note = el('span', 'For a PDF: Present, then Print in the browser and choose Save as PDF, Landscape.', 'color:var(--text-dim);flex:1;min-width:200px');
      const buttons = el('div', undefined, 'display:flex;gap:8px;align-items:center');
      const status = el('span', '', 'color:var(--text-secondary);display:none');
      status.setAttribute('role', 'status');
      // Changes are saved as they are made, so this only closes; while a report is being made it stops it.
      const cancelBtn = button('Close');
      const saveBtn = button('Save as HTML…');
      const pptxBtn = button('Save as PowerPoint…');
      const presentBtn = button('Present', 'primary');
      buttons.append(status, cancelBtn, saveBtn, pptxBtn, presentBtn);
      attachTooltip(cancelBtn, () => (running ? 'Stop making the report' : 'Close this window. Your changes are already saved.'));
      attachTooltip(saveBtn, 'Save the report as one HTML file. Open it in a browser to show the slides, or print it there to make a PDF.');
      attachTooltip(pptxBtn, 'Save the report as a PowerPoint file (.pptx), with tables you can edit');
      attachTooltip(presentBtn, 'Show the report as slides in the browser. The arrow keys move between slides; F is full screen.');
      footer.append(note, buttons);

      const busy = (on: boolean): void => {
        if (on) status.style.display = '';
        cancelBtn.textContent = on ? 'Cancel' : 'Close';
        saveBtn.style.display = on ? 'none' : '';
        pptxBtn.style.display = on ? 'none' : '';
        presentBtn.style.display = on ? 'none' : '';
        for (const b of [saveAsBtn, renameBtn, deleteBtn, upBtn, downBtn, allBtn, noneBtn]) b.disabled = on;
      };
      cancelBtn.addEventListener('click', () => { if (running) { running.abort(); } else handle.close(); });

      /** Makes the report with `render` (as HTML, or as slides for PowerPoint), then does `then` with it. */
      const make = async <T>(
        render: (maps: readonly WaferMapResult[], request: ReportDeckRequest) => Promise<T>,
        then: (report: T) => Promise<string | undefined> | string | undefined,
        onFail?: () => void,
        /** The document to draw the charts in (the Present window, which is in front); this page's when absent. */
        drawIn?: Document,
      ): Promise<void> => {
        if (running) return;
        running = new AbortController();
        busy(true);
        try {
          const sections = sectionsNow().filter((s) => s.on).map((s) => s.id);
          const report = await render(options.maps, {
            scope,
            sections,
            // wmap leaves out the charts of a section that is off.
            charts: config.charts,
            maps: config.maps,
            valueMaps: config.valueMaps,
            ...(config.topics?.length ? { topics: config.topics } : {}),
            ...(config.items ? { items: config.items } : {}),
            ...(chosenTests().length ? { tests: chosenTests() } : {}),
            title: config.title.trim() ? fillTitle(config.title, options.fields) : (isStandard(config) ? undefined : defaultTitle()),
            subtitle: config.subtitle.trim() || undefined,
            producer: { name: 'tsmap', version: options.appVersion, url: 'https://wafertools.github.io', icon: await markDataUrl() },
            details: options.sources.length ? [{ label: options.sources.length === 1 ? 'Source file' : 'Source files', value: options.sources.join(', ') }] : [],
            gallery: options.gallery,
            onProgress: (message) => { status.textContent = message; },
            ...(drawIn ? { document: drawIn } : {}),
            signal: running.signal,
          });
          // The dialog stays open: a report presented can still be saved, and the other way round.
          status.textContent = (await then(report)) ?? '';
          if (!status.textContent) status.style.display = 'none';
        } catch (err) {
          onFail?.();
          status.style.display = 'none';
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
        void make(renderReportDeck, (html) => {
          if (early) early.show(html); else options.present(html);
          options.log('info', `Report opened: ${config.name}.`);
          return 'Opened in the browser.';
        }, () => early?.close(), early?.document);
      });
      // The data's name, then the configuration's (unless standard): PROD-LOT-12-bin-analysis.html.
      const fileName = (ext: string): string => {
        const slug = (t: string): string => t.trim().toLowerCase().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '');
        return `${[options.fields.lot ?? options.fields.wafer ?? 'report', isStandard(config) ? 'report' : slug(config.name)].map((t) => t.replace(/[^\w.-]+/g, '_')).join('-')}.${ext}`;
      };
      const saved = async (content: string | Blob, name: string): Promise<string | undefined> => {
        if (!await options.save(content, name)) return undefined;
        options.log('info', `Report saved: ${name}.`);
        return `Saved: ${name}.`;
      };
      saveBtn.addEventListener('click', () => void make(renderReportDeck, (html) => saved(html, fileName('html'))));
      pptxBtn.addEventListener('click', () => void make(renderReportSlides, async (slides) => {
        status.textContent = 'Writing the PowerPoint file…';
        return saved(await writeReportPptx(slides), fileName('pptx'));
      }));

      // ── Assembly ───────────────────────────────────────────────────────────
      const loading = el('div', 'Reading what this report can hold…', 'color:var(--text-secondary)');
      body.append(configRow, nameRow, titleRow, subtitleRow, testsRow, loading, lists, summary, footer);
      lists.style.display = 'none';

      function refresh(): void {
        buildPicker();
        deleteBtn.textContent = isBuiltIn(config) ? 'Restore' : 'Delete';
        renameBtn.disabled = isBuiltIn(config);
        for (const r of [titleRow, subtitleRow]) (r as HTMLElement & { sync?: () => void }).sync?.();
        syncTests();
        renderList();
      }
      refresh();
      void reportContents(options.maps, scope, options.gallery.insights?.plots ?? []).then((c) => {
        contents = c;
        loading.remove();
        lists.style.display = 'flex';
        refresh();
      }).catch((err: unknown) => {
        loading.textContent = `What this report can hold could not be read: ${err instanceof Error ? err.message : String(err)}`;
      });
    },
  });
}
