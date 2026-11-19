import { describe, expect, it } from 'vitest';
import {
  currentConfig, fillTitle, freeName, isStandard, orderedSections, parseReportConfigs, removeConfig, saveAs, standardConfig,
  standardId, toggleChart, withConfig, writeReportConfigs,
} from './reportConfigs';

describe('report configurations', () => {
  it('always has the two standard configurations, even with nothing stored or a damaged store', () => {
    for (const text of [null, '', 'not json', '{"configs": 3}']) {
      const state = parseReportConfigs(text);
      expect(state.configs.map((c) => c.id).sort()).toEqual(['standard-lot', 'standard-wafer']);
      expect(currentConfig(state, 'lot').name).toBe('Standard lot report');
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
    expect(currentConfig(state, 'wafer').id).toBe('standard-wafer');
    expect(parseReportConfigs(writeReportConfigs(state))).toEqual(state);
  });

  it('a standard configuration can be edited but not removed', () => {
    let state = parseReportConfigs(null);
    const std = currentConfig(state, 'lot');
    expect(isStandard(std)).toBe(true);
    state = withConfig(state, toggleChart(std, 'card-yield'));
    expect(currentConfig(state, 'lot').charts).toEqual(['card-yield']);
    expect(removeConfig(state, currentConfig(state, 'lot'))).toBe(state);
    // Restore standard: the standard written back.
    state = withConfig(state, standardConfig('lot'));
    expect(currentConfig(state, 'lot').charts).toEqual([]);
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
    expect(currentConfig(state, 'lot').id).toBe('standard-lot');
  });

  it('a chart toggles in and out, and goes in at the end', () => {
    const c = toggleChart(toggleChart(standardConfig('lot'), 'card-yield'), 'card-scatter');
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
});
