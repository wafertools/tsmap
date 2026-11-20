import { describe, expect, it } from 'vitest';
import { buildWaferMap } from '@wafertools/wafermap';
import { reportContents } from '@wafertools/wafermap/render';
import {
  builtInConfigs, configById, orderedCharts, withChartRows, withSectionOn, currentConfig, fillTitle, freeName, isBuiltIn, isStandard, orderedSections, presetConfig, presetId, presetKeys,
  shippedConfig, parseReportConfigs, removeConfig, saveAs, standardConfig, standardId, toggleChart, withConfig, writeReportConfigs,
} from './reportConfigs';

describe('report configurations', () => {
  it('always has wmap\u2019s ready-made presentations, opening on What stands out, even with nothing stored or a damaged store', () => {
    for (const text of [null, '', 'not json', '{"configs": 3}']) {
      const state = parseReportConfigs(text);
      expect(state.configs.filter((c) => c.scope === 'lot').map((c) => c.name)).toEqual(
        ['What stands out', 'Yield', 'Bins', 'Tests', 'Where', 'Why', 'Test report', 'Full report']);
      expect(state.configs.filter((c) => c.scope === 'wafer').map((c) => c.name)).not.toContain('Why');
      expect(currentConfig(state, 'lot').name).toBe('What stands out');
    }
  });

  it('the lot ones that show the wafer maps start with Stacked fails; Test report asks for its tests', () => {
    for (const c of builtInConfigs('lot')) {
      const maps = c.sections === null || c.sections.some((x) => x.id === 'gallery');
      expect(!!c.maps?.stacked, c.name).toBe(maps);
    }
    expect(builtInConfigs('lot').find((c) => c.name === 'Test report')!.needsTests).toBe(true);
    expect(builtInConfigs('lot').find((c) => c.name === 'Where')!.topics).toEqual(['where']);
  });

  it('a ready-made configuration includes only the sections it names, in its order', () => {
    const yieldOne = builtInConfigs('lot').find((c) => c.name === 'Yield')!;
    const all = ['summary', 'highlights', 'items', 'wafer-yield', 'gallery', 'bins', 'findings'] as const;
    expect(orderedSections(yieldOne, all).filter((s) => s.on).map((s) => s.id)).toEqual(['summary', 'items', 'wafer-yield', 'gallery']);
    expect(isBuiltIn(yieldOne)).toBe(true);
  });

  it('ready-made presentations ticked together are one configuration, named for them, Full report only alone', () => {
    const state = parseReportConfigs(null);
    const both = configById(state, 'lot', presetId('lot', ['why', 'yield']))!;
    expect(both.id).toBe(presetId('lot', ['yield', 'why']));
    expect(both.name).toBe('Yield and Why');
    expect(presetKeys(both)).toEqual(['yield', 'why']);
    expect(isBuiltIn(both)).toBe(true);
    expect(both.sections!.map((s) => s.id)).toEqual(expect.arrayContaining(['wafer-yield', 'gallery', 'divides', 'group-comparison']));
    expect(both.topics).toEqual(['yield', 'why']);
    expect(presetConfig('lot', ['yield', 'full'])!.name).toBe('Full report');
    // Left as it ships, a combination is not stored, yet it is still the one in use after a restart.
    const used = { ...state, lastUsed: { lot: both.id } };
    const reread = parseReportConfigs(writeReportConfigs(used));
    expect(currentConfig(reread, 'lot').name).toBe('Yield and Why');
    // Changed, it is stored, and Restore puts it back as the presentations combine.
    const changed = withConfig(used, { ...both, subtitle: 'Weekly' });
    const kept = parseReportConfigs(writeReportConfigs(changed));
    expect(currentConfig(kept, 'lot').subtitle).toBe('Weekly');
    expect(shippedConfig(currentConfig(kept, 'lot'))!.subtitle).toBe('');
  });

  it('a ready-made configuration left as it ships is not stored, so a later version’s takes its place', () => {
    const state = parseReportConfigs(null);
    const stored = JSON.parse(writeReportConfigs(state)) as { configs: unknown[] };
    expect(stored.configs).toEqual([]);
    // Earlier versions' ready-made ones are dropped, the user's own kept.
    const v2 = JSON.stringify({ version: 2, configs: [{ id: 'standard-lot', name: 'Full report', scope: 'lot', sections: null, charts: [] }, { id: presetId('lot', ['bins']), name: 'Bin analysis', scope: 'lot', sections: null, charts: [] }, { id: 'mine', name: 'Mine', scope: 'lot', sections: null, charts: [] }], lastUsed: { lot: 'standard-lot' } });
    const read = parseReportConfigs(v2);
    expect(currentConfig(read, 'lot').name).toBe('What stands out');
    expect(read.configs.some((c) => c.id.startsWith('standard-') || c.id.startsWith('example-'))).toBe(false);
    expect(read.configs.some((c) => c.id === 'mine')).toBe(true);
  });

  it('keeps a configuration’s map and test settings, and only the ones it knows', () => {
    const text = JSON.stringify({ version: 3, configs: [{ id: 'm', name: 'Maps', scope: 'lot', sections: null, charts: [],
      maps: { bins: 'soft', perSlide: 12, order: 'lowest', stacked: true, grid: false, binStacks: 5, extra: 1 }, valueMaps: { layout: 'every' }, tests: [1050, 'x', 2010],
      topics: ['why', 'nope'], items: { count: 'all', low: 'omit', maps: false, other: 1 } },
    { id: 'n', name: 'Odd', scope: 'lot', sections: null, charts: [], maps: { perSlide: 7, bins: 'both' } }] });
    const state = parseReportConfigs(text);
    const m = state.configs.find((c) => c.id === 'm')!;
    expect(m.maps).toEqual({ bins: 'soft', perSlide: 12, order: 'lowest', stacked: true, grid: false, binStacks: 5 });
    expect(m.topics).toEqual(['why']);
    expect(m.items).toEqual({ count: 'all', low: 'omit', maps: false });
    expect(m.valueMaps).toEqual({ layout: 'every' });
    expect(m.tests).toEqual([1050, 2010]);
    expect(state.configs.find((c) => c.id === 'n')!.maps).toBeUndefined();
  });

  it('a changed ready-made configuration is kept, restored as it ships, and never removed', () => {
    let state = parseReportConfigs(null);
    const bins = state.configs.find((c) => c.id === presetId('lot', ['bins']))!;
    state = withConfig(state, toggleChart(bins, 'card-yield'));
    const reread = parseReportConfigs(writeReportConfigs(state)).configs.find((c) => c.id === presetId('lot', ['bins']))!;
    expect(reread.charts).toContain('card-yield');
    expect(reread.othersOff).toBe(true);
    expect(shippedConfig(reread)!.charts).not.toContain('card-yield');
    expect(removeConfig(state, reread)).toBe(state);
  });

  it('every section and chart a ready-made configuration names is one wafermap offers', async () => {
    const map = buildWaferMap({
      results: Array.from({ length: 16 }, (_, k) => ({ x: k % 4, y: Math.floor(k / 4), hbin: k % 5 ? 1 : 2 })),
      waferConfig: { diameter: 60 }, dieConfig: { width: 10, height: 10 }, passBins: [1],
    });
    for (const scope of ['wafer', 'lot'] as const) {
      const offered = await reportContents(scope === 'lot' ? [map, map] : [map], scope);
      const sections = new Set(offered.sections.map((s) => s.id));
      const charts = new Set(offered.charts.map((c) => c.id));
      for (const c of builtInConfigs(scope)) {
        for (const s of c.sections ?? []) expect(sections.has(s.id), `${c.name}: section ${s.id}`).toBe(true);
        for (const id of c.charts) expect(charts.has(id), `${c.name}: chart ${id}`).toBe(true);
      }
    }
  });

  it('keeps what it can read of a stored list and drops what it cannot', () => {
    const text = JSON.stringify({ configs: [{ id: 'a', name: 'Weekly', scope: 'lot', charts: ['card-yield', 4], sections: [{ id: 'summary' }, { id: 'bins', on: false }] }, { id: 'b' }], lastUsed: { lot: 'a', wafer: 'gone' } });
    const state = parseReportConfigs(text);
    const weekly = state.configs.find((c) => c.id === 'a')!;
    expect(weekly.charts).toEqual(['card-yield']);
    expect(weekly.sections).toEqual([{ id: 'summary', on: true }, { id: 'bins', on: false }]);
    expect(state.configs.some((c) => c.id === 'b')).toBe(false);
    expect(currentConfig(state, 'lot').id).toBe('a');
    expect(currentConfig(state, 'wafer').id).toBe(presetId('wafer', ['worth']));
    expect(parseReportConfigs(writeReportConfigs(state))).toEqual(state);
  });

  it('a standard configuration can be edited but not removed', () => {
    let state = parseReportConfigs(null);
    const std = configById(state, 'lot', standardId('lot'))!;
    expect(isStandard(std)).toBe(true);
    state = { ...withConfig(state, toggleChart(std, 'card-yield')), lastUsed: { lot: std.id } };
    expect(currentConfig(state, 'lot').charts).not.toContain('card-yield');
    expect(removeConfig(state, currentConfig(state, 'lot'))).toBe(state);
    // Restore: Full report as it ships.
    state = withConfig(state, standardConfig('lot'));
    expect(currentConfig(state, 'lot').charts).toContain('card-yield');
  });

  it('Save as makes a named copy, the one in use, never with a name already taken', () => {
    let state = parseReportConfigs(null);
    const first = saveAs(state, currentConfig(state, 'lot'), 'Weekly yield review');
    state = first.state;
    expect(currentConfig(state, 'lot').id).toBe(first.config.id);
    expect(first.config.id).not.toBe(standardId('lot'));
    expect(saveAs(state, first.config, 'weekly yield review').config.name).toBe('weekly yield review (2)');
    expect(freeName(state, 'wafer', 'Weekly yield review')).toBe('Weekly yield review');
    state = removeConfig(state, first.config);
    expect(currentConfig(state, 'lot').id).toBe(presetId('lot', ['worth']));
  });

  it('a chart toggles in and out, and goes in at the end', () => {
    const c = toggleChart(toggleChart({ ...standardConfig('lot'), charts: [] }, 'card-yield'), 'card-scatter');
    expect(c.charts).toEqual(['card-yield', 'card-scatter']);
    expect(toggleChart(c, 'card-yield').charts).toEqual(['card-scatter']);
  });

  it('lists every section in the configuration’s order, a section it does not name on and last', () => {
    const all = ['summary', 'highlights', 'bins', 'findings'] as const;
    expect(orderedSections(standardConfig('lot'), all)).toEqual(all.map((id) => ({ id, on: true })));
    const c = { ...standardConfig('lot'), sections: [{ id: 'findings' as const, on: true }, { id: 'summary' as const, on: false }, { id: 'gone' as never, on: true }] };
    expect(orderedSections(c, all)).toEqual([
      { id: 'findings', on: true }, { id: 'summary', on: false }, { id: 'highlights', on: true }, { id: 'bins', on: true },
    ]);
  });

  it('fills a title pattern from the data', () => {
    expect(fillTitle('Lot {lot}: weekly review', { lot: 'DEMO-01' })).toBe('Lot DEMO-01: weekly review');
    expect(fillTitle('{product} {lot}', { lot: 'L1' })).toBe('L1');
  });

  it('lists the charts as one list: Insights\u2019 order, the chosen ones in their own order in the places of the chosen', () => {
    const all = ['a', 'b', 'c', 'd'];
    const c = { ...standardConfig('lot'), charts: ['c', 'a'] };
    expect(orderedCharts(c, all)).toEqual([{ id: 'c', on: true }, { id: 'b', on: false }, { id: 'a', on: true }, { id: 'd', on: false }]);
    // A chosen chart this data does not offer is listed last, never in an offered one's place.
    expect(orderedCharts({ ...c, charts: ['x', 'a'] }, all).map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'x']);
  });

  it('moving rows sets the report\u2019s order, and a card\u2019s Add to report keeps a chart where the list has it', () => {
    const all = ['a', 'b', 'c', 'd'];
    let c = { ...standardConfig('lot'), charts: ['a', 'c'] };
    const rows = orderedCharts(c, all);
    c = withChartRows(c, [rows[2], rows[1], rows[0], rows[3]]);  // c, b, a, d
    expect(c.charts).toEqual(['c', 'a']);
    c = toggleChart(c, 'b');
    expect(c.charts).toEqual(['c', 'b', 'a']); // b goes in at its row, between c and a
    c = toggleChart(c, 'e');
    expect(c.charts).toEqual(['c', 'b', 'a', 'e']); // a chart the list has not placed goes last
    expect(orderedCharts(c, all).filter((r) => r.on).map((r) => r.id)).toEqual(c.charts);
  });

  it('turns a section on for a chart added from its card, only where the section is off', () => {
    const std = standardConfig('lot');
    expect(withSectionOn(std, 'bins').changed).toBe(false); // every section on already
    const summary = builtInConfigs('lot').find((c) => c.name === 'Yield')!;
    const r = withSectionOn(summary, 'bins');
    expect(r.changed).toBe(true);
    expect(orderedSections(r.config, ['summary', 'bins', 'findings']).find((x) => x.id === 'bins')!.on).toBe(true);
    const off = { ...std, sections: [{ id: 'bins' as const, on: false }] };
    expect(withSectionOn(off, 'bins').config.sections).toEqual([{ id: 'bins', on: true }]);
  });
});
