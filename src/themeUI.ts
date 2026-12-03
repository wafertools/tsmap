import { THEME_GROUPS, getTheme, setTheme, type Theme } from './theme';
import { openModal, clearCancelApplyRow } from './modal';

/** The theme's name as the picker shows it ("Auto (system)", "Dark"). */
export function themeLabel(theme: Theme): string {
  for (const g of THEME_GROUPS) for (const t of g.themes) if (t.value === theme) return t.label;
  return theme;
}

/**
 * **Preferences → Colour theme…**: one radio per theme, grouped as the themes are (System, Light, Dark). A choice is
 * shown at once, so the reader sees a theme before keeping it; Apply keeps it, Cancel, the close button and Escape go
 * back to the theme that was in force, and Clear goes back to Auto.
 */
export function showThemeDialog(): void {
  const original = getTheme();
  let kept = false;
  const handle = openModal({
    title: 'Colour theme',
    sizing: 'content',
    contentSize: { width: 'min(90vw, 440px)', height: 'auto' },
    isDirty: () => getTheme() !== original,
    onClose: () => { if (!kept) setTheme(original); },
    mount(body) {
      body.style.cssText += 'padding:16px;gap:12px;font-size:12px;color:var(--text-light)';

      const intro = document.createElement('div');
      intro.style.cssText = 'font-size:12px;color:var(--text-muted)';
      intro.textContent = 'A theme is shown as soon as you choose it. Auto follows your system: dark, or light when the system is light.';

      const columns = document.createElement('div');
      columns.setAttribute('role', 'radiogroup');
      columns.setAttribute('aria-label', 'Colour theme');
      columns.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:12px 24px';

      for (const g of THEME_GROUPS) {
        const col = document.createElement('div');
        col.style.cssText = 'display:flex;flex-direction:column;gap:6px';
        // System holds Auto alone: it sits above the two columns.
        if (g.group === 'System') col.style.gridColumn = '1 / -1';
        const heading = document.createElement('div');
        heading.style.cssText = 'font-weight:600;color:var(--text-primary)';
        heading.textContent = g.group;
        col.appendChild(heading);
        for (const t of g.themes) {
          const label = document.createElement('label');
          label.className = 'click-row';
          label.style.cssText = 'display:flex;gap:8px;align-items:center;cursor:pointer';
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = 'tsmap-theme';
          input.value = t.value;
          input.checked = t.value === original;
          input.addEventListener('change', () => { if (input.checked) setTheme(t.value); });
          const text = document.createElement('span');
          text.textContent = t.label;
          label.append(input, text);
          col.appendChild(label);
        }
        columns.appendChild(col);
      }

      const footer = clearCancelApplyRow({
        clearHint: 'Go back to following the system theme and close',
        onClear: () => { kept = true; setTheme('auto'); handle.close(); },
        onCancel: () => handle.close(),
        onApply: () => { kept = true; handle.close(); },
      });
      body.append(intro, columns, footer);
      (columns.querySelector('input:checked') as HTMLInputElement | null)?.focus();
    },
  });
}
