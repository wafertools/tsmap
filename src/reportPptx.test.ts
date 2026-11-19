// The PowerPoint file Report… saves: one slide per slide of wmap's layout, tables as real tables, pictures with their
// text alternatives, a shortfall's tint and the contents slide's links, read back from the written file.

import { describe, expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import type { ReportSlides } from '@wafertools/wafermap/render';
import { writeReportPptx } from './reportPptx';

// A 1 × 1 white PNG.
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

const COLOURS = {
  ink: '#1f2328', muted: '#5c6570', line: '#d8dee6', surface: '#f7f8fa', bar: '#9db8d3', high: '#b4372f', medium: '#a8741a',
  shortfall: ['#f9ecec', '#f2d8d8', '#eac1c1'] as const,
};

const DECK: ReportSlides = {
  title: 'Lot Summary — L1',
  generator: 'tsmap 1.0.0 and wafermap 9.9.9',
  colours: COLOURS,
  slides: [
    { kind: 'title', title: 'Lot Summary — L1', subtitle: 'Weekly review', facts: [{ label: 'Lot', value: 'L1' }], madeWith: 'Made with tsmap 1.0.0 and wafermap 9.9.9', url: 'wafertools.github.io', icon: PNG },
    { kind: 'contents', entries: [{ title: 'Summary', slide: 3 }, { title: 'Wafer maps', slide: 4 }, { title: 'Data details', slide: 5 }] },
    {
      kind: 'sections', columns: false, pages: [{
        title: 'Summary', items: [
          { kind: 'metrics', items: [{ label: 'Wafers', value: '3' }, { label: 'Mean wafer yield', value: '91.2%', hint: 'pass bins 1' }] },
          { kind: 'table', headers: ['Wafer', 'Yield', 'vs lot'], numeric: [false, true, true], rows: [
            [{ text: 'W01' }, { text: '93.0%', numeric: true, bar: { percent: 93 } }, { text: '+1.8', numeric: true }],
            [{ text: 'W02' }, { text: '86.1%', numeric: true, bar: { percent: 86 } }, { text: '−5.1', numeric: true, shortfall: 3 }],
          ] },
          { kind: 'table', headers: ['Strength', 'Region', 'Metric'], numeric: [false, false, false], rows: [
            [{ text: 'High', tone: 'high', nowrap: true }, { text: 'Edge ring' }, { text: 'Yield' }],
            [{ text: 'High', tone: 'high', nowrap: true }, { text: 'Edge arc ~N', indent: true }, { text: 'Yield' }],
          ] },
          { kind: 'text', text: 'Bars show yield on a 0–100% scale.', style: 'legend' },
        ],
      }],
    },
    {
      kind: 'sections', columns: false, pages: [{
        title: 'Wafer maps', items: [
          { kind: 'grid', columns: 7, maps: [{ src: PNG, label: 'W01' }, { src: PNG, label: 'W02' }], legend: [{ label: 'Bin 1', color: '#2e7d32' }] },
        ],
      }],
    },
    { kind: 'details', entries: [{ label: 'Pass bins', value: 'bin 1' }, { label: 'Made with', value: 'tsmap 1.0.0 and wafermap 9.9.9' }] },
  ],
};

async function read(deck: ReportSlides): Promise<Record<string, string>> {
  const blob = await writeReportPptx(deck);
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  return Object.fromEntries(Object.entries(files).filter(([n]) => /\.(xml|rels)$/.test(n)).map(([n, b]) => [n, strFromU8(b)]));
}

describe('report as PowerPoint', () => {
  it('writes one slide per slide of the layout, wide, titled', async () => {
    const xml = await read(DECK);
    const slides = Object.keys(xml).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    expect(slides).toHaveLength(DECK.slides.length);
    // 13.333 × 7.5 in, PowerPoint's wide slide, in EMU.
    expect(xml['ppt/presentation.xml']).toMatch(/<p:sldSz cx="12192000" cy="6858000"/);
    expect(xml['docProps/core.xml']).toContain('Lot Summary — L1');
  });

  it('writes tables as tables, with a shortfall tinted and a strength in its colour', async () => {
    const summary = (await read(DECK))['ppt/slides/slide3.xml'];
    expect(summary.match(/<a:tbl>/g)).toHaveLength(2);
    expect(summary).toContain('W02');
    expect(summary).toContain('EAC1C1');
    expect(summary).toMatch(/<a:rPr[^>]*b="1"[^>]*>(?:(?!<\/a:rPr>).)*B4372F/);
  });

  it('gives every picture its text alternative', async () => {
    const maps = (await read(DECK))['ppt/slides/slide4.xml'];
    expect(maps).toContain('descr="W01"');
    expect(maps).toContain('descr="W02"');
  });

  it('links each contents entry to its slide', async () => {
    const xml = await read(DECK);
    expect(xml['ppt/slides/slide2.xml']).toContain('Summary');
    const rels = xml['ppt/slides/_rels/slide2.xml.rels'];
    expect(rels).toMatch(/Target="slide3\.xml"/);
    expect(rels).toMatch(/Target="slide4\.xml"/);
  });
});
