// The PowerPoint file Presentation… saves: one slide per slide of wmap's layout, tables as real tables, pictures with their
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
  title: 'Lot summary — L1',
  generator: 'tsmap 1.0.0 and wafermap 9.9.9',
  colours: COLOURS,
  slides: [
    { kind: 'title', title: 'Lot summary', subtitle: 'L1', note: 'Weekly review', facts: [{ label: 'Lot', value: 'L1' }], madeWith: 'Made with tsmap 1.0.0 and wafermap 9.9.9', url: 'wafertools.github.io', icon: PNG },
    { kind: 'contents', entries: [{ title: 'Summary', slide: 3 }, { title: 'Wafer maps', slide: 4 }, { title: 'Data details', slide: 5 }] },
    {
      kind: 'sections', columns: false, pages: [{
        title: 'Summary', items: [
          { kind: 'metrics', columns: 2, items: [{ label: 'Wafers', value: '3' }, { label: 'Mean wafer yield', value: '91.2%', hint: 'pass bins 1' }] },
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
    expect(xml['docProps/core.xml']).toContain('Lot summary — L1');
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

  it('draws one wafer to a slide with its label, and a chosen number of maps at their size', async () => {
    const deck: ReportSlides = { ...DECK, slides: [
      { kind: 'sections', columns: false, pages: [{ title: 'Wafer Maps', items: [{ kind: 'map', src: PNG, alt: 'W01 · 93.0%', legend: [{ label: 'Bin 1', color: '#2e7d32' }], caption: 'W01 · 93.0%' }] }] },
      { kind: 'sections', columns: false, pages: [{ title: 'Wafer Maps', items: [{ kind: 'grid', columns: 3, size: 222, maps: Array.from({ length: 6 }, (_, i) => ({ src: PNG, label: `W0${i + 1}` })), legend: [] }] }] },
    ] };
    const xml = await read(deck);
    expect(xml['ppt/slides/slide1.xml']).toContain('W01 · 93.0%');
    // 222 px is 2.3125 in: 2114550 EMU wide.
    expect(xml['ppt/slides/slide2.xml'].match(/<a:ext cx="2114550" cy="2114550"\/>/g)).toHaveLength(6);
  });

  it('links each contents entry to its slide', async () => {
    const xml = await read(DECK);
    expect(xml['ppt/slides/slide2.xml']).toContain('Summary');
    const rels = xml['ppt/slides/_rels/slide2.xml.rels'];
    expect(rels).toMatch(/Target="slide3\.xml"/);
    expect(rels).toMatch(/Target="slide4\.xml"/);
  });
  it('writes an item\u2019s labels, a title\u2019s second line and a part\u2019s divider as the HTML deck shows them', async () => {
    const deck: ReportSlides = { ...DECK, slides: [
      DECK.slides[0],
      { kind: 'divider', title: 'Temperature 25', subtitle: 'Part 1 of 2 · 19 wafers' },
      { kind: 'sections', columns: false, pages: [{ title: 'Hard bin breakdown', subtitle: 'Share of 4,199 dies', items: [
        { kind: 'text', style: 'headline', text: 'Ring 4 (edge): pass rate 13.4 points below the rest of the wafer.' },
        { kind: 'badges', badges: [{ text: 'Importance High', tone: 'high' }, { text: '19 of 19 wafers' }] },
      ] }] },
    ] };
    const xml = await read(deck);
    const title = xml['ppt/slides/slide1.xml'];
    expect(title).toContain('Lot summary');
    expect(title).toContain('Weekly review');
    const divider = xml['ppt/slides/slide2.xml'];
    expect(divider).toContain('Temperature 25');
    expect(divider).toContain('Part 1 of 2 · 19 wafers');
    const page = xml['ppt/slides/slide3.xml'];
    expect(page).toContain('Share of 4,199 dies');
    expect(page).toContain('Importance High');
    // The High label outlined in its level's colour.
    expect(page).toContain('B4372F');
  });
});
