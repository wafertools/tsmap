// Tooltips for tsmap's own chrome (top toolbar, dialogs, menus, tables). The tip itself is wmap's (`wireTooltip`), so the
// app's controls and the map's controls look and behave alike: shown on hover and keyboard focus, put away on leaving, on
// a click, on Escape and when the control is removed, and able to be moved onto when it sits beside its control. It is
// shown as plain text, since many hints carry names from the reader's files.
//
// A tsmap dialog or menu stacked above the map's overlays carries `data-wmap-overlay-root`, so its tips are drawn inside it.

import { wireTooltip } from '@wafertools/wafermap/render';

/**
 * Attach the tooltip to `el`, in place of a native `title`. `text` may be a string or a getter — pass a getter for
 * controls whose hint changes at runtime (e.g. a toggle's "Show"/"Hide"). Newlines are honoured.
 *
 * A control with no name of its own (an icon button without an `aria-label`) is named by the tip. One that has a name
 * keeps it, and a tip that says something else is set as its description.
 */
export function attachTooltip(el: HTMLElement, text: string | (() => string)) {
  const resolve = typeof text === 'function' ? text : () => text;
  el.removeAttribute('title');
  const namedByTip = !el.textContent?.trim() && !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby');

  const sync = (): string => {
    const tip = resolve();
    el.setAttribute('data-tip', tip); // what the tip says, readable without hovering (tests, captures)
    if (namedByTip) {
      el.setAttribute('aria-label', tip);
    } else {
      const name = el.getAttribute('aria-label') ?? el.textContent?.trim();
      if (tip && tip !== name) el.setAttribute('aria-description', tip);
      else el.removeAttribute('aria-description');
    }
    return tip;
  };
  sync();
  wireTooltip(el, sync);
  // A click that flips the control's state changes what its tip should say.
  el.addEventListener('click', () => queueMicrotask(sync));
}

/**
 * Convert every element under `root` that carries a `title` attribute into this tooltip. Used for markup authored with
 * `title` (the static top toolbar in index.html, dialog templates).
 */
export function upgradeTitleTooltips(root: ParentNode = document) {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[title]'))) {
    const text = el.getAttribute('title');
    if (text) attachTooltip(el, text);
  }
}
