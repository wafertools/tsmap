// Desktop only in its folder parts: opening a report, the **Preferences → Reports folder…** dialog, and the notice when
// a report cannot be written. The folder itself, and the rule that nothing is written anywhere else, are Rust's
// (`reports.rs`); this is what the user is told and asked.

import { openModal } from './modal';
import type { ReportsDir } from './platform';

export interface ReportsFolderHost {
  /** Writes and opens a report (`platform.openReport`): the file written, or nothing in a browser. */
  write: (html: string) => Promise<string | undefined>;
  get: () => Promise<ReportsDir>;
  choose: () => Promise<boolean>;
  reset: () => Promise<void>;
  log: (level: 'info' | 'warn' | 'error', message: string) => void;
}

const reason = (e: unknown): string => (e instanceof Error ? e.message : String(e));

let known: ReportsDir | undefined;

/** Reads the folder in force, so the Preferences row can name it as soon as the menu opens. */
export async function refreshReportsFolder(host: ReportsFolderHost): Promise<ReportsDir | undefined> {
  try {
    known = await host.get();
  } catch (e) {
    known = undefined;
    host.log('warn', `The reports folder could not be read: ${reason(e)}`);
  }
  return known;
}

/** The Preferences row's hint. */
export function reportsFolderHint(): string {
  const where = known ? `Now: ${known.path}. ` : '';
  return `${where}Reports you open are saved there, and saving a report starts there`;
}

/**
 * Opens a report. When it cannot be written or opened, says why and offers another folder, trying again with the one
 * chosen. Resolves to whether the report was opened.
 */
export async function openReportInFolder(html: string, host: ReportsFolderHost): Promise<boolean> {
  try {
    const path = await host.write(html);
    if (path) host.log('info', `Report saved: ${path}`);
    return true;
  } catch (e) {
    host.log('error', `Report: ${reason(e)}`);
    return (await askForAnotherFolder(reason(e), host)) ? openReportInFolder(html, host) : false;
  }
}

function paragraph(text: string, css = 'color:var(--text-light)'): HTMLElement {
  const p = document.createElement('div');
  p.style.cssText = `font-size:12px;overflow-wrap:anywhere;${css}`;
  p.textContent = text;
  return p;
}

function button(text: string, kind: 'btn-primary' | 'btn-secondary'): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = kind;
  b.textContent = text;
  return b;
}

function footerRow(...buttons: HTMLButtonElement[]): HTMLElement {
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
  row.append(...buttons);
  return row;
}

const SIZE = { width: 'min(90vw, 480px)', height: 'auto' };

/** The notice for a report that could not be opened. Resolves to whether a folder was chosen, to try again. */
function askForAnotherFolder(why: string, host: ReportsFolderHost): Promise<boolean> {
  return new Promise((resolve) => {
    let chosen = false;
    const handle = openModal({
      title: 'The report could not be opened',
      sizing: 'content',
      contentSize: SIZE,
      onClose: () => resolve(chosen),
      mount(body) {
        body.style.cssText += 'padding:16px;gap:12px';
        const alert = paragraph(why);
        alert.setAttribute('role', 'alert');
        const close = button('Close', 'btn-secondary');
        const choose = button('Choose folder…', 'btn-primary');
        close.addEventListener('click', () => handle.close());
        choose.addEventListener('click', () => {
          void (async () => {
            try {
              if (!await host.choose()) return;
              await refreshReportsFolder(host);
              chosen = true;
              handle.close();
            } catch (e) {
              alert.textContent = reason(e);
            }
          })();
        });
        body.append(alert, footerRow(close, choose));
        choose.focus();
      },
    });
  });
}

/** **Preferences → Reports folder…**: the folder in force, Choose…, Use default. Each choice takes effect at once. */
export function showReportsFolderDialog(host: ReportsFolderHost): void {
  const handle = openModal({
    title: 'Reports folder',
    sizing: 'content',
    contentSize: SIZE,
    mount(body) {
      body.style.cssText += 'padding:16px;gap:12px';
      const intro = paragraph(
        'Reports you open are saved in this folder, each under its title with the date and time, and saving a report starts there. Images and exported tables are saved wherever you choose.',
        'color:var(--text-muted)',
      );
      const path = paragraph('Reading the folder…', 'color:var(--text-primary);font-weight:600');
      const note = paragraph('', 'color:var(--text-secondary)');
      note.setAttribute('role', 'status');
      const useDefault = button('Use default', 'btn-secondary');
      const close = button('Close', 'btn-secondary');
      const choose = button('Choose…', 'btn-primary');
      useDefault.disabled = true;

      const show = async (): Promise<void> => {
        const dir = await refreshReportsFolder(host);
        path.textContent = dir?.path ?? 'The folder could not be read.';
        note.textContent = dir?.isDefault ? 'This is the default folder.' : '';
        useDefault.disabled = !dir || dir.isDefault;
      };
      const change = (action: () => Promise<unknown>): void => {
        void action().then(show, (e: unknown) => {
          note.textContent = reason(e);
          host.log('error', `Reports folder: ${reason(e)}`);
        });
      };
      choose.addEventListener('click', () => change(() => host.choose()));
      useDefault.addEventListener('click', () => change(() => host.reset()));
      close.addEventListener('click', () => handle.close());
      body.append(intro, path, note, footerRow(useDefault, close, choose));
      choose.focus();
      void show();
    },
  });
}
