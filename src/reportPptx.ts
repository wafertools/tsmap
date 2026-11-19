// Report… → Save as PowerPoint: writes wmap's report slides (`renderReportSlides`) as a .pptx, slide for slide as the HTML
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

/** The width of `chars` characters at 18 px type, bold, with a cell's 10 px margins either side and a little to spare. */
const textWidth = (chars: number): number => IN(chars * 18 * 0.62 + 26);

/**
 * Column widths in inches, as a browser lays out a table: each column at least as wide as what cannot wrap (a figure, a
 * level word, the longest word), and the rest of the width shared by how long each column's text is.
 */
function columnWidths(headers: string[], rows: SlideCell[][], width: number): number[] {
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
  const colW = columnWidths(item.headers, item.rows, w);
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
        // 5 px by 10 px, and 28 px at the left of a finding set in under the one before it.
        margin: [PT(5), PT(10), PT(5), PT(c.indent ? 28 : 10)],
        border: [none, none, rule(1, C.line), none],
      },
    };
  }));
  // Each row as tall as its longest cell's text wraps to.
  const rowH = (r: SlideCell[]): number => Math.max(...r.map((c, i) => (c.nowrap ? 1 : lines(cellText(c).length, colW[i] - IN(20), 18)))) * IN(24) + IN(10);
  const headH = Math.max(...item.headers.map((h, i) => lines(h.length, colW[i] - IN(20), 18))) * IN(24) + IN(12);
  const heights = [headH, ...item.rows.map(rowH)];
  ctx.slide.addTable([head, ...body], {
    x, y, w, colW, rowH: heights, fontFace: FONT, fontSize: PT(18), valign: 'top', margin: [PT(6), PT(10), PT(6), PT(10)], autoPage: false,
  });
  return heights.reduce((a, b) => a + b, 0);
}

function swatches(ctx: Ctx, legend: ReadonlyArray<{ label: string; color: string }>, x: number, y: number, w: number, column: boolean): number {
  if (!legend.length) return 0;
  const box = IN(column ? 16 : 12);
  const px = column ? 17 : 14;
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
      const px = it.style === 'headline' ? 21 : 15;
      const h = lines(it.text.length, w, px) * IN(px * 1.35) + IN(4);
      const top = it.style === 'headline' ? 0 : IN(10);
      s.addText(it.text, { x, y: y + top, w, h, fontFace: FONT, fontSize: PT(px), color: hex(it.style === 'headline' ? C.ink : C.muted), margin: 0, valign: 'top' });
      return top + h + (it.style === 'headline' ? IN(12) : 0);
    }
    case 'subheading':
      s.addText(it.text, { x, y: y + IN(14), w, h: IN(28), fontFace: FONT, fontSize: PT(20), bold: true, color: hex(C.ink), margin: 0, valign: 'top' });
      return IN(14 + 28 + 6);
    case 'metrics': {
      const gap = IN(16);
      const tileW = (w - 3 * gap) / 4;
      const tileH = IN(it.items.some((m) => m.hint) ? 100 : 84);
      it.items.forEach((m, i) => {
        const tx = x + (i % 4) * (tileW + gap);
        const ty = y + Math.floor(i / 4) * (tileH + gap);
        s.addShape('roundRect', { x: tx, y: ty, w: tileW, h: tileH, rectRadius: IN(6), fill: { color: hex(C.surface) }, line: { color: hex(C.line), width: 0.75 } });
        s.addText([
          { text: m.value, options: { fontSize: PT(30), bold: true, color: hex(C.ink), breakLine: true } },
          { text: m.label, options: { fontSize: PT(15), color: hex(C.muted), breakLine: !!m.hint } },
          ...(m.hint ? [{ text: m.hint, options: { fontSize: PT(13), color: hex(C.muted) } }] : []),
        ], { x: tx, y: ty, w: tileW, h: tileH, fontFace: FONT, margin: [PT(14), PT(18), PT(14), PT(18)], valign: 'top' });
      });
      return Math.ceil(it.items.length / 4) * (tileH + gap) - gap;
    }
    case 'definitions':
      return definitions(ctx, it.entries, x, y, w, false);
    case 'map': {
      const size = IN(560);
      s.addImage({ data: imageData(it.src), x, y, w: size, h: size, altText: it.alt });
      const lx = x + size + IN(48);
      swatches(ctx, it.legend, lx, y + IN(8), x + w - lx, true);
      return size;
    }
    case 'grid': {
      const gapX = IN(12);
      const gapY = IN(8);
      const cellW = (w - (it.columns - 1) * gapX) / it.columns;
      const capH = IN(20);
      it.maps.forEach((m, i) => {
        const cx = x + (i % it.columns) * (cellW + gapX);
        const cy = y + Math.floor(i / it.columns) * (cellW + capH + gapY);
        s.addImage({ data: imageData(m.src), x: cx, y: cy, w: cellW, h: cellW, altText: m.label });
        s.addText(m.label, { x: cx, y: cy + cellW + IN(2), w: cellW, h: capH, fontFace: FONT, fontSize: PT(14), color: hex(C.ink), align: 'center', margin: 0, fit: 'shrink' });
      });
      const rows = Math.ceil(it.maps.length / it.columns);
      const h = rows * (cellW + capH + gapY) - gapY;
      return h + IN(10) + swatches(ctx, it.legend, x, y + h + IN(10), w, false);
    }
    case 'charts': {
      const gap = IN(32);
      const colW = it.charts.length === 1 ? w : (w - gap) / 2;
      const maxH = Math.min(IN(560), FOOT - y);
      let tallest = 0;
      it.charts.forEach((c, i) => {
        const aspect = c.width && c.height ? c.width / c.height : 1.5;
        const cw = Math.min(colW, maxH * aspect);
        const ch = cw / aspect;
        const cx = x + i * (colW + gap) + (colW - cw) / 2;
        s.addImage({ data: imageData(c.src), x: cx, y, w: cw, h: ch, altText: c.alt });
        s.addShape('rect', { x: cx, y, w: cw, h: ch, fill: { type: 'none' }, line: { color: hex(C.line), width: 0.75 } });
        tallest = Math.max(tallest, ch);
      });
      return tallest;
    }
  }
}

/** Label and value pairs: two pairs to a row, or one (`single`), labels grey. */
function definitions(ctx: Ctx, entries: ReadonlyArray<{ label: string; value: string }>, x: number, y: number, w: number, single: boolean, px = 18): number {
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

function heading(ctx: Ctx, text: string, x: number, y: number, w: number, px: number): number {
  // Bold type runs wider than the average `lines` counts.
  const h = Math.max(1, Math.ceil((text.length * px * (EM + 0.06)) / 96 / w)) * IN(px * 1.2);
  ctx.slide.addText(text, { x, y, w, h, fontFace: FONT, fontSize: PT(px), bold: true, color: hex(ctx.colours.ink), margin: 0, valign: 'top' });
  return h + IN(20);
}

/** A section's page: its heading and its items, one under another. Returns where it ends. */
function page(ctx: Ctx, pg: SlidePage, x: number, y: number, w: number, px: number): number {
  let at = y + heading(ctx, pg.title, x, y, w, px);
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
        // Centred down the slide, as the HTML title page is: the mark, the title, the subtitle and the facts.
        const markH = sl.icon ? IN(96 + 28) : 0;
        const titleH = lines(sl.title.length, SLIDE_W - 2 * x, 46) * IN(46 * 1.15) + IN(8);
        const subH = sl.subtitle ? IN(22 * 1.3 + 28) : 0;
        const factsH = sl.facts.length * IN(19 * 1.4 + 6);
        let y = (SLIDE_H - (markH + titleH + subH + factsH)) / 2;
        if (sl.icon) { ctx.slide.addImage({ data: imageData(sl.icon), x, y, w: IN(96), h: IN(96), altText: '' }); y += markH; }
        ctx.slide.addText(sl.title, { x, y, w: SLIDE_W - 2 * x, h: titleH, fontFace: FONT, fontSize: PT(46), bold: true, color: hex(C.ink), margin: 0, valign: 'top' });
        y += titleH;
        if (sl.subtitle) {
          ctx.slide.addText(sl.subtitle, { x, y, w: SLIDE_W - 2 * x, h: IN(22 * 1.3), fontFace: FONT, fontSize: PT(22), color: hex(C.muted), margin: 0 });
          y += subH;
        }
        definitions(ctx, sl.facts, x, y, SLIDE_W - 2 * x, true, 19);
        ctx.slide.addText([{ text: sl.madeWith, options: { breakLine: !!sl.url } }, ...(sl.url ? [{ text: sl.url }] : [])], {
          x, y: SLIDE_H - IN(44) - IN(42), w: SLIDE_W - 2 * x, h: IN(42), fontFace: FONT, fontSize: PT(14), color: hex(C.muted), margin: 0, valign: 'bottom',
        });
        return;
      }
      case 'divider':
        ctx.slide.addText(sl.title, { x, y: 0, w: SLIDE_W - 2 * x, h: SLIDE_H, fontFace: FONT, fontSize: PT(46), bold: true, color: hex(C.ink), margin: 0, valign: 'middle' });
        return;
      case 'contents': {
        const y0 = TOP + heading(ctx, 'Contents', LEFT, TOP, WIDTH, 32);
        const many = sl.entries.length > 22;
        const cols = many ? 3 : 2;
        const px = many ? 15 : 18;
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
        const y = TOP + heading(ctx, 'Data details', LEFT, TOP, WIDTH, 32);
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
        rest.forEach((pg, k) => { y = page(ctx, pg, LEFT, y + (k ? IN(26) : 0), WIDTH, 32); });
        break;
      }
    }
    slideNumber(ctx, i + 1, total);
  });

  return await pptx.write({ outputType: 'blob' }) as Blob;
}
