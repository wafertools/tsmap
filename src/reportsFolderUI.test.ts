import { describe, expect, it, vi } from 'vitest';
import { fileStamp } from './lib';
import { openReportInFolder, refreshReportsFolder, reportsFolderHint, type ReportsFolderHost } from './reportsFolderUI';

const host = (over: Partial<ReportsFolderHost> = {}): ReportsFolderHost => ({
  write: vi.fn(async () => '/home/me/Documents/tsmap/Lot.html'),
  get: async () => ({ path: '/home/me/Documents/tsmap', isDefault: true }),
  choose: async () => false,
  reset: async () => {},
  log: vi.fn(),
  ...over,
});

describe('opening a report', () => {
  it('logs the file written', async () => {
    const h = host();
    expect(await openReportInFolder('<p></p>', h)).toBe(true);
    expect(h.log).toHaveBeenCalledWith('info', 'Report saved: /home/me/Documents/tsmap/Lot.html');
  });

  it('writes during the call, so a browser still counts the click', () => {
    const h = host({ write: vi.fn(async () => undefined) });
    void openReportInFolder('<p></p>', h);
    expect(h.write).toHaveBeenCalledOnce();
  });

  it('says nothing about a file in a browser, which writes none', async () => {
    const h = host({ write: async () => undefined });
    expect(await openReportInFolder('<p></p>', h)).toBe(true);
    expect(h.log).not.toHaveBeenCalled();
  });
});

describe('the Preferences row', () => {
  it('names the folder in force once it has been read', async () => {
    await refreshReportsFolder(host());
    expect(reportsFolderHint()).toContain('Now: /home/me/Documents/tsmap.');
  });

  it('logs a folder that cannot be read and names none', async () => {
    const h = host({ get: async () => { throw new Error('no settings folder'); } });
    await refreshReportsFolder(h);
    expect(reportsFolderHint()).not.toContain('Now:');
    expect(h.log).toHaveBeenCalledWith('warn', 'The reports folder could not be read: no settings folder');
  });
});

describe('fileStamp', () => {
  it('is the local date and time with no character a file name refuses', () => {
    expect(fileStamp(new Date(2026, 0, 5, 9, 3, 7))).toBe('2026-01-05 09-03-07');
  });
});
