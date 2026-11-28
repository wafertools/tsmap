// Presentation… → Save as PowerPoint: writes wmap's report slides (`renderReportSlides`) as a .pptx, slide for slide as the HTML
// deck lays them out (the same breaks, sizes and colours, at 96 px to the inch), with tables as PowerPoint tables a user
// can edit. pptxgenjs is loaded on first use, so it costs nothing until a report is saved this way.

import type { ReportSlides, SlideCell, SlideColours, SlideItem, SlidePage } from '@wafertools/wafermap/render';
import type PptxGenJS from 'pptxgenjs';

type Pptx = InstanceType<typeof PptxGenJS>;
type Slide = ReturnType<Pptx['addSlide']>;
type TableRow = PptxGenJS.TableRow;
type TextRun = PptxGenJS.TextProps;

/** CSS pixels to inches and points, as the HTML deck is laid out: a 1280 × 720 px slide is 13.333 × 7.5 in. */
const IN = (px: number): number => px / 96;
const PT = (px: number): number => px * 0.75;

const SLIDE_W = IN(1280);
const SLIDE_H = IN(720);
/** The slide's padding: 48 px at the top, 64 px at the sides, 40 px at the foot. */
const LEFT = IN(64);
const TOP = IN(48);
const WIDTH = SLIDE_W - 2 * LEFT;
const FOOT = SLIDE_H - IN(40);
/** The least a picture is drawn at when what comes before it leaves no room: small, but never zero or reversed. */
const MIN_PICTURE = IN(120);
/**
 * Arial: on every system that opens the file (Windows, macOS, Google Slides; Linux has the same-width Liberation Sans), so
 * the widths below hold wherever it is opened. A font one system lacks is replaced by a wider one, and tables wrap.
 */
const FONT = 'Arial';
/** Arial's average character, in ems, for estimating how text wraps. */
const EM = 0.5;

/** `#rrggbb` as pptxgenjs takes it. */
const hex = (c: string): string => c.replace(/^#/, '').toUpperCase();
/** A `data:` URL as pptxgenjs takes it (without the scheme). */
const imageData = (src: string): string => src.replace(/^data:/, '');

/** How many lines a text of `chars` characters takes in `widthIn` inches at `px` type. */
const lines = (chars: number, widthIn: number, px: number): number => Math.max(1, Math.ceil((chars * px * EM) / 96 / Math.max(0.5, widthIn)));

interface Ctx { pptx: Pptx; slide: Slide; colours: SlideColours }

// ── Items ─────────────────────────────────────────────────────────────────────

const cellText = (c: SlideCell): string => (c.lead ? `${c.lead} ${c.text}` : c.text);

/** A slide's table type, in CSS pixels, as the HTML deck sets it. */
const TABLE_PX = 20;
/** The width of `chars` characters at `px` type, bold, with a cell's margins either side and a little to spare. */
const textWidthAt = (chars: number, px = TABLE_PX): number => IN(chars * px * 0.62 + 30);

/**
 * Column widths in inches, as a browser lays out a table: each column at least as wide as what cannot wrap (a figure, a
 * level word, the longest word), and the rest of the width shared by how long each column's text is.
 */
function columnWidths(headers: string[], rows: SlideCell[][], width: number, px = TABLE_PX): number[] {
  const textWidth = (chars: number): number => textWidthAt(chars, px);
  // A line breaks only at a space or after a hyphen, as in a browser: a column is never narrower than its longest word.
  const longestWord = (t: string): number => Math.max(0, ...t.split(/\s+|(?<=-)/).map((w) => w.length));
  const min = headers.map((h, i) => textWidth(Math.max(
    longestWord(h),
    ...rows.map((r) => (!r[i] ? 0 : r[i].nowrap || r[i].numeric ? cellText(r[i]).length : longestWord(cellText(r[i])))),
  )));
  const want = headers.map((h, i) => Math.max(min[i], textWidth(Math.min(60, Math.max(h.length, ...rows.map((r) => (r[i] ? cellText(r[i]).length : 0)))))));
  const spare = width - min.reduce((a, b) => a + b, 0);
  const extra = want.map((w, i) => w - min[i]);
  const extraSum = extra.reduce((a, b) => a + b, 0);
  // Too narrow for even the minimums: share by them.
  if (spare <= 0) { const sum = min.reduce((a, b) => a + b, 0); return min.map((m) => (width * m) / sum); }
  return min.map((m, i) => m + (extraSum ? (spare * extra[i]) / extraSum : spare / headers.length));
}

function table(ctx: Ctx, item: Extract<SlideItem, { kind: 'table' }>, x: number, y: number, w: number): number {
  const C = ctx.colours;
  // A short table in larger type, as the HTML deck sets it.
  const px = item.large ? 24 : TABLE_PX;
  const padV = item.large ? 12 : 7;
  const padH = item.large ? 16 : 12;
  const colW = columnWidths(item.headers, item.rows, w, px);
  const rule = (px: number, colour: string) => ({ type: 'solid' as const, pt: PT(px), color: hex(colour) });
  const none = { type: 'none' as const };
  const head: TableRow = item.headers.map((h, i) => ({
    text: h,
    options: { bold: true, color: hex(C.muted), align: item.numeric[i] ? 'right' : 'left', border: [none, none, rule(2, C.line), none] },
  }));
  const body: TableRow[] = item.rows.map((r) => r.map((c) => {
    // Every run with the cell's alignment: pptxgenjs starts a new paragraph where the alignment changes.
    const align = c.numeric ? 'right' as const : 'left' as const;
    const text: TextRun[] = c.lead ? [{ text: c.lead, options: { bold: true, align } }, { text: ` ${c.text}`, options: { align } }] : [{ text: c.text, options: { align } }];
    return {
      text,
      options: {
        align,
        color: hex(c.tone ? C[c.tone] : c.muted ? C.muted : C.ink),
        bold: !!c.tone,
        ...(c.shortfall ? { fill: { color: hex(C.shortfall[c.shortfall - 1]) } } : {}),
        // 28 px at the left of a finding set in under the one before it.
        margin: [PT(padV), PT(padH), PT(padV), PT(c.indent ? 28 : padH)],
        border: [none, none, rule(1, C.line), none],
      },
    };
  }));
  // Each row as tall as its longest cell's text wraps to.
  const rowH = (r: SlideCell[]): number => Math.max(...r.map((c, i) => (c.nowrap ? 1 : lines(cellText(c).length, colW[i] - IN(2 * padH), px)))) * IN(px * 1.35) + IN(2 * padV);
  const headH = Math.max(...item.headers.map((h, i) => lines(h.length, colW[i] - IN(2 * padH), px))) * IN(px * 1.35) + IN(2 * padV + 2);
  const heights = [headH, ...item.rows.map(rowH)];
  ctx.slide.addTable([head, ...body], {
    x, y, w, colW, rowH: heights, fontFace: FONT, fontSize: PT(px), valign: 'top', margin: [PT(padV), PT(padH), PT(padV), PT(padH)], autoPage: false,
  });
  return heights.reduce((a, b) => a + b, 0);
}

function swatches(ctx: Ctx, legend: ReadonlyArray<{ label: string; color: string }>, x: number, y: number, w: number, column: boolean): number {
  if (!legend.length) return 0;
  const box = IN(column ? 16 : 12);
  const px = column ? 17 : 16;
  const rowH = IN(column ? 30 : 22);
  let cx = x;
  let cy = y;
  for (const s of legend) {
    const itemW = box + IN(6) + IN(s.label.length * px * EM) + IN(18);
    if (!column && cx > x && cx + itemW > x + w) { cx = x; cy += rowH; }
    ctx.slide.addShape('rect', { x: cx, y: cy + (rowH - box) / 2, w: box, h: box, fill: { color: hex(s.color) }, line: { color: '8C8C8C', width: 0.5 } });
    ctx.slide.addText(s.label, {
      x: cx + box + IN(6), y: cy, w: column ? w - box - IN(6) : itemW - box - IN(6), h: rowH,
      fontFace: FONT, fontSize: PT(px), color: hex(column ? ctx.colours.ink : ctx.colours.muted), margin: 0, valign: 'middle',
    });
    if (column) cy += rowH; else cx += itemW;
  }
  return cy - y + (column ? 0 : rowH);
}

/** Draws one item at `y` and returns its height. */
function item(ctx: Ctx, it: SlideItem, x: number, y: number, w: number): number {
  const C = ctx.colours;
  const s = ctx.slide;
  switch (it.kind) {
    case 'table':
      return table(ctx, it, x, y, w);
    case 'text': {
      const px = it.style === 'headline' ? 24 : 16;
      const h = lines(it.text.length, w, px) * IN(px * 1.35) + IN(4);
      const top = it.style === 'headline' ? 0 : IN(10);
      s.addText(it.text, { x, y: y + top, w, h, fontFace: FONT, fontSize: PT(px), color: hex(it.style === 'headline' ? C.ink : C.muted), margin: 0, valign: 'top' });
      return top + h + (it.style === 'headline' ? IN(14) : 0);
    }
    case 'subheading':
      s.addText(it.text, { x, y: y + IN(14), w, h: IN(32), fontFace: FONT, fontSize: PT(24), bold: true, color: hex(C.ink), margin: 0, valign: 'top' });
      return IN(14 + 32 + 8);
    case 'badges': {
      // Rounded labels in a row, a level's outlined in its colour.
      const px = 17;
      const h = IN(px * 1.3 + 8);
      let bx = x;
      for (const b of it.badges) {
        const bw = IN(b.text.length * px * EM + 26);
        const line = b.tone === 'high' ? C.high : b.tone === 'medium' ? C.medium : C.line;
        s.addShape('roundRect', { x: bx, y, w: bw, h, rectRadius: h / 2, fill: { color: hex(C.surface) }, line: { color: hex(line), width: 0.75 } });
        s.addText(b.text, { x: bx, y, w: bw, h, fontFace: FONT, fontSize: PT(px), color: hex(C.ink), align: 'center', valign: 'middle', margin: 0 });
        bx += bw + IN(10);
      }
      return h + IN(14);
    }
    case 'metrics': {
      // The layout's tiles to a row.
      const gap = IN(24);
      const per = Math.max(1, it.columns);
      const tileW = (w - (per - 1) * gap) / per;
      const tileH = IN(it.items.some((m) => m.hint) ? 172 : 150);
      it.items.forEach((m, i) => {
        const tx = x + (i % per) * (tileW + gap);
        const ty = y + IN(12) + Math.floor(i / per) * (tileH + gap);
        s.addShape('roundRect', { x: tx, y: ty, w: tileW, h: tileH, rectRadius: IN(8), fill: { color: hex(C.surface) }, line: { color: hex(C.line), width: 0.75 } });
        s.addText([
          { text: m.value, options: { fontSize: PT(60), bold: true, color: hex(C.ink), breakLine: true } },
          { text: m.label, options: { fontSize: PT(20), color: hex(C.muted), breakLine: !!m.hint } },
          ...(m.hint ? [{ text: m.hint, options: { fontSize: PT(16), color: hex(C.muted) } }] : []),
        ], { x: tx, y: ty, w: tileW, h: tileH, fontFace: FONT, margin: [PT(32), PT(30), PT(32), PT(30)], valign: 'top' });
      });
      return IN(12) + Math.ceil(it.items.length / per) * (tileH + gap) - gap;
    }
    case 'definitions':
      return definitions(ctx, it.entries, x, y, w, false);
    case 'map': {
      // One wafer of several, large: its label under it, as in the HTML deck.
      // A map below something else on its slide (a group's sentence) is a little smaller, as in the HTML deck.
      // As large as the rest of the slide allows, 560 px at most, as in the HTML deck.
      const size = Math.min(IN(560), Math.max(MIN_PICTURE, FOOT - y - (it.caption ? IN(28) : 0)));
      s.addImage({ data: imageData(it.src), x, y, w: size, h: size, altText: it.alt });
      if (it.caption) {
        s.addText(it.caption, { x, y: y + size + IN(4), w: size, h: IN(24), fontFace: FONT, fontSize: PT(17), color: hex(C.ink), align: 'center', margin: 0 });
      }
      const lx = x + size + IN(48);
      swatches(ctx, it.legend, lx, y + IN(8), x + w - lx, true);
      return size + (it.caption ? IN(28) : 0);
    }
    case 'grid': {
      const gapX = IN(12);
      const gapY = IN(8);
      // A chosen number to a slide has its size, the grid centred; else the columns share the width.
      const cellW = it.size ? IN(it.size) : (w - (it.columns - 1) * gapX) / it.columns;
      const left = it.size ? x + (w - (it.columns * cellW + (it.columns - 1) * gapX)) / 2 : x;
      const capH = IN(20);
      it.maps.forEach((m, i) => {
        const cx = left + (i % it.columns) * (cellW + gapX);
        const cy = y + Math.floor(i / it.columns) * (cellW + capH + gapY);
        s.addImage({ data: imageData(m.src), x: cx, y: cy, w: cellW, h: cellW, altText: m.label });
        s.addText(m.label, { x: cx, y: cy + cellW + IN(2), w: cellW, h: capH, fontFace: FONT, fontSize: PT(16), color: hex(C.ink), align: 'center', margin: 0, fit: 'shrink' });
      });
      const rows = Math.ceil(it.maps.length / it.columns);
      const h = rows * (cellW + capH + gapY) - gapY;
      return h + IN(10) + swatches(ctx, it.legend, x, y + h + IN(10), w, false);
    }
    case 'charts': {
      // Each chart as large as its share of the width and the rest of the slide allow, at its own shape, as in the HTML deck.
      const gap = IN(32);
      const colW = it.charts.length === 1 ? w : (w - gap) / 2;
      const maxH = Math.max(MIN_PICTURE, FOOT - y);
      let tallest = 0;
      it.charts.forEach((c, i) => {
        const aspect = c.width && c.height ? c.width / c.height : 1.5;
        const cw = Math.min(colW, maxH * aspect);
        const ch = cw / aspect;
        const cx = x + i * (colW + gap) + (colW - cw) / 2;
        s.addImage({ data: imageData(c.src), x: cx, y, w: cw, h: ch, altText: c.alt });
        tallest = Math.max(tallest, ch);
      });
      return tallest;
    }
    case 'evidence': {
      // An item's chart on the left (three fifths of the width), the maps of its dies on the right, as the HTML deck lays them out.
      const gap = IN(32);
      const chartW = it.chart && it.maps.length ? (w - gap) * 0.6 : w;
      const half = it.chart && it.maps.length ? (w - gap) * 0.4 : w;
      const maxH = Math.max(MIN_PICTURE, FOOT - y);
      let tallest = 0;
      if (it.chart) {
        const aspect = it.chart.width && it.chart.height ? it.chart.width / it.chart.height : 1.5;
        const cw = Math.min(chartW, maxH * aspect);
        const ch = cw / aspect;
        const cx = x + (chartW - cw) / 2;
        s.addImage({ data: imageData(it.chart.src), x: cx, y, w: cw, h: ch, altText: it.chart.alt });
        tallest = ch;
      }
      if (it.maps.length) {
        const mx = it.chart ? x + chartW + gap : x;
        const cell = IN(it.size);
        const gridW = it.columns * cell + (it.columns - 1) * IN(12);
        const left = mx + (half - gridW) / 2;
        const capH = IN(20);
        it.maps.forEach((m, i) => {
          const cx = left + (i % it.columns) * (cell + IN(12));
          const cy = y + Math.floor(i / it.columns) * (cell + capH + IN(8));
          s.addImage({ data: imageData(m.src), x: cx, y: cy, w: cell, h: cell, altText: m.label || 'Map' });
          if (m.label) s.addText(m.label, { x: cx, y: cy + cell + IN(2), w: cell, h: capH, fontFace: FONT, fontSize: PT(16), color: hex(C.ink), align: 'center', margin: 0, fit: 'shrink' });
        });
        const rows = Math.ceil(it.maps.length / it.columns);
        const h = rows * (cell + capH + IN(8));
        const legendH = swatches(ctx, it.legend, mx, y + h + IN(4), half, false);
        tallest = Math.max(tallest, h + legendH);
      }
      return tallest + IN(8);
    }
  }
}

/** Label and value pairs: two pairs to a row, or one (`single`), labels grey. */
function definitions(ctx: Ctx, entries: ReadonlyArray<{ label: string; value: string }>, x: number, y: number, w: number, single: boolean, px = 20): number {
  const C = ctx.colours;
  const per = single ? 1 : 2;
  const rows: TableRow[] = [];
  for (let i = 0; i < entries.length; i += per) {
    rows.push(entries.slice(i, i + per).flatMap((e) => [
      { text: e.label, options: { color: hex(C.muted) } },
      { text: e.value, options: { color: hex(C.ink) } },
    ]));
  }
  const labelW = Math.min(w / (per * 2), IN(Math.max(...entries.map((e) => e.label.length)) * px * EM + 24));
  const colW = single ? [labelW, w - labelW] : [labelW, w / 2 - labelW, labelW, w / 2 - labelW];
  const rowH = rows.map((r) => Math.max(...r.map((c, i) => lines(String(c.text).length, colW[i], px))) * IN(px * 1.4) + IN(6));
  if (rows.length) ctx.slide.addTable(rows, { x, y, w, colW, rowH, fontFace: FONT, fontSize: PT(px), margin: [PT(3), PT(12), PT(3), 0], valign: 'top', autoPage: false, border: { type: 'none' } });
  return rowH.reduce((a, b) => a + b, 0);
}

// ── Slides ────────────────────────────────────────────────────────────────────

function heading(ctx: Ctx, text: string, x: number, y: number, w: number, px: number, subtitle?: string): number {
  // Bold type runs wider than the average `lines` counts.
  const h = Math.max(1, Math.ceil((text.length * px * (EM + 0.06)) / 96 / w)) * IN(px * 1.2);
  ctx.slide.addText(text, { x, y, w, h, fontFace: FONT, fontSize: PT(px), bold: true, color: hex(ctx.colours.ink), margin: 0, valign: 'top' });
  if (!subtitle) return h + IN(18);
  // What followed a dash in the title, on a smaller line under it.
  ctx.slide.addText(subtitle, { x, y: y + h + IN(2), w, h: IN(26), fontFace: FONT, fontSize: PT(20), color: hex(ctx.colours.muted), margin: 0, valign: 'top' });
  return h + IN(2 + 26 + 16);
}

/** A section's page: its heading and its items, one under another. Returns where it ends. */
function page(ctx: Ctx, pg: SlidePage, x: number, y: number, w: number, px: number): number {
  let at = y + heading(ctx, pg.title, x, y, w, px, pg.subtitle);
  // A statement: its sentence large in the middle of the slide, any note under it.
  if (pg.statement) {
    const sentence = pg.items.find((it) => it.kind === 'text' && it.style === 'headline');
    const text = sentence?.kind === 'text' ? sentence.text : '';
    const sw = Math.min(w, IN(960));
    const h = lines(text.length, sw, 34) * IN(34 * 1.3);
    const top = at + Math.max(0, (FOOT - at - h) / 2 - IN(20));
    ctx.slide.addText(text, { x, y: top, w: sw, h, fontFace: FONT, fontSize: PT(34), color: hex(ctx.colours.ink), margin: 0, valign: 'top' });
    let below = top + h + IN(12);
    for (const it of pg.items) if (it !== sentence) below += item(ctx, it, x, below, w);
    return below;
  }
  let prev: SlideItem['kind'] | undefined;
  for (const it of pg.items) {
    if (it.kind === 'table' && prev && prev !== 'subheading') at += IN(prev === 'table' ? 22 : 14);
    at += item(ctx, it, x, at, w);
    prev = it.kind;
  }
  return at;
}

function slideNumber(ctx: Ctx, n: number, total: number): void {
  ctx.slide.addText(`${n} / ${total}`, { x: SLIDE_W - IN(32) - 1.5, y: SLIDE_H - IN(18) - IN(18), w: 1.5, h: IN(18), fontFace: FONT, fontSize: PT(13), color: hex(ctx.colours.muted), align: 'right', margin: 0 });
}

/** The report's slides as a PowerPoint file. */
export async function writeReportPptx(deck: ReportSlides): Promise<Blob> {
  const { default: PptxGen } = await import('pptxgenjs');
  const pptx = new PptxGen();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = deck.title;
  pptx.author = deck.generator;
  pptx.company = 'wafertools';
  const C = deck.colours;
  const total = deck.slides.length;

  deck.slides.forEach((sl, i) => {
    const ctx: Ctx = { pptx, slide: pptx.addSlide(), colours: C };
    ctx.slide.background = { color: 'FFFFFF' };
    const x = IN(96);
    switch (sl.kind) {
      case 'title': {
        // Centred down the slide, as the HTML title page is: the mark, the title, the line under it (the lot), the host's own
        // line, and the facts.
        const markH = sl.icon ? IN(96 + 28) : 0;
        const titleH = lines(sl.title.length, SLIDE_W - 2 * x, 52) * IN(52 * 1.12) + IN(12);
        const subs = [sl.subtitle ? { text: sl.subtitle, px: 30, colour: C.ink } : undefined, sl.note ? { text: sl.note, px: 24, colour: C.muted } : undefined]
          .filter((v): v is { text: string; px: number; colour: string } => !!v);
        const subH = subs.reduce((a, t) => a + IN(t.px * 1.3 + 12), 0) + (subs.length ? IN(20) : 0);
        const factsH = sl.facts.length * IN(20 * 1.4 + 6);
        let y = (SLIDE_H - (markH + titleH + subH + factsH)) / 2;
        if (sl.icon) { ctx.slide.addImage({ data: imageData(sl.icon), x, y, w: IN(96), h: IN(96), altText: '' }); y += markH; }
        ctx.slide.addText(sl.title, { x, y, w: SLIDE_W - 2 * x, h: titleH, fontFace: FONT, fontSize: PT(52), bold: true, color: hex(C.ink), margin: 0, valign: 'top' });
        y += titleH;
        for (const t of subs) {
          ctx.slide.addText(t.text, { x, y, w: SLIDE_W - 2 * x, h: IN(t.px * 1.3), fontFace: FONT, fontSize: PT(t.px), color: hex(t.colour), margin: 0 });
          y += IN(t.px * 1.3 + 12);
        }
        if (subs.length) y += IN(20);
        definitions(ctx, sl.facts, x, y, SLIDE_W - 2 * x, true, 20);
        ctx.slide.addText([{ text: sl.madeWith, options: { breakLine: !!sl.url } }, ...(sl.url ? [{ text: sl.url }] : [])], {
          x, y: SLIDE_H - IN(44) - IN(42), w: SLIDE_W - 2 * x, h: IN(42), fontFace: FONT, fontSize: PT(16), color: hex(C.muted), margin: 0, valign: 'bottom',
        });
        return;
      }
      case 'divider': {
        // What sets the part apart, large, and the line under it.
        const titleH = IN(60 * 1.15);
        const y = (SLIDE_H - titleH - (sl.subtitle ? IN(24 * 1.3 + 12) : 0)) / 2;
        ctx.slide.addText(sl.title, { x, y, w: SLIDE_W - 2 * x, h: titleH, fontFace: FONT, fontSize: PT(60), bold: true, color: hex(C.ink), margin: 0, valign: 'top' });
        if (sl.subtitle) ctx.slide.addText(sl.subtitle, { x, y: y + titleH + IN(12), w: SLIDE_W - 2 * x, h: IN(24 * 1.3), fontFace: FONT, fontSize: PT(24), color: hex(C.muted), margin: 0 });
        return;
      }
      case 'contents': {
        const y0 = TOP + heading(ctx, 'Contents', LEFT, TOP, WIDTH, 34);
        const many = sl.entries.length > 22;
        const cols = many ? 3 : 2;
        const px = many ? 16 : 20;
        const gap = IN(48);
        const colW = (WIDTH - (cols - 1) * gap) / cols;
        const per = Math.ceil(sl.entries.length / cols);
        const rowH = IN(px * 1.3 + 10);
        sl.entries.forEach((e, k) => {
          const cx = LEFT + Math.floor(k / per) * (colW + gap);
          const cy = y0 + (k % per) * rowH + (e.part ? IN(6) : 0);
          // Each entry a link to its slide, as in the HTML deck.
          ctx.slide.addText([{ text: e.title, options: { hyperlink: { slide: e.slide, tooltip: `Slide ${e.slide}` }, color: hex(C.ink), bold: !!e.part } }], {
            x: cx, y: cy, w: colW - IN(48), h: rowH, fontFace: FONT, fontSize: PT(px), margin: 0, valign: 'middle', fit: 'shrink',
          });
          ctx.slide.addText(String(e.slide), { x: cx + colW - IN(48), y: cy, w: IN(48), h: rowH, fontFace: FONT, fontSize: PT(px), color: hex(C.muted), align: 'right', margin: 0, valign: 'middle' });
          ctx.slide.addShape('line', { x: cx, y: cy + rowH, w: colW, h: 0, line: { color: hex(e.part ? C.ink : C.line), width: 0.75 } });
        });
        break;
      }
      case 'details': {
        const y = TOP + heading(ctx, 'Data details', LEFT, TOP, WIDTH, 34);
        definitions(ctx, sl.entries, LEFT, y, WIDTH, true);
        break;
      }
      case 'sections': {
        let y = TOP;
        let rest = sl.pages;
        if (sl.columns) {
          // The first two side by side, any others under both.
          const gap = IN(48);
          const colW = (WIDTH - gap) / 2;
          const ends = sl.pages.slice(0, 2).map((pg, k) => page(ctx, pg, LEFT + k * (colW + gap), TOP, colW, 28));
          y = Math.max(...ends) + IN(26);
          rest = sl.pages.slice(2);
        }
        rest.forEach((pg, k) => { y = page(ctx, pg, LEFT, y + (k ? IN(26) : 0), WIDTH, 34); });
        break;
      }
    }
    slideNumber(ctx, i + 1, total);
  });

  return await pptx.write({ outputType: 'blob' }) as Blob;
}
