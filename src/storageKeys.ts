// The one place every persisted preference is named.
//
// These accumulated one feature at a time and drifted into three separators —
// `tsmap-theme`, `tsmap.fileFilter.lastCriteria`, `tsmap:csv-mappings` — with no
// list of them anywhere. That is not only untidy: with nothing enumerating the
// set, there was no way to offer "reset my settings", no way to tell a user what
// tsmap remembers about them, and no way to grep the whole surface before
// changing it. A user stuck with a bad saved mapping had devtools as the only
// route out.
//
// So: one registry, one naming scheme (`tsmap:<name>`), and enough description
// per item for the reset dialog to say what it is about to delete. Renaming the
// three odd ones would have silently discarded live user data, so each keeps its
// old name in `legacyKeys` and is migrated on startup instead.
//
// Everything here is localStorage, which the Tauri WebView provides just as a
// browser does — so the same store serves both builds. The one preference NOT
// here is the desktop's last-used directory, which the Rust side keeps in its
// own state file (`src-tauri/src/commands/last_dir.rs`) because the file dialog
// is native and never reaches JavaScript.
//
// Layering: built-in defaults → user's saved preferences (this registry) → CLI
// flags → in-session UI change. A layer writes only to its own level. A CLI flag
// applies for the session and never touches storage; a change made in the UI
// writes the saved preference.

export type StorageScope = 'both' | 'desktop';

export interface StoredItem {
  /** Current localStorage key. */
  key: string;
  /** Earlier names, migrated to `key` on startup and then removed. */
  legacyKeys?: string[];
  /** Shown in the reset dialog. */
  label: string;
  /** What is lost by clearing it, in the user's terms — not the code's. */
  description: string;
  scope: StorageScope;
}

export const STORED_ITEMS: readonly StoredItem[] = [
  {
    key: 'tsmap:theme',
    legacyKeys: ['tsmap-theme'],
    label: 'Colour theme',
    description: 'The theme you picked, or Auto to follow your system.',
    scope: 'both',
  },
  {
    key: 'tsmap:recent-files',
    legacyKeys: ['tsmap-recent-files'],
    label: 'Recently opened files',
    description: 'The file sets listed under Recent and on the start screen.',
    scope: 'desktop',
  },
  {
    key: 'tsmap:recent-definitions',
    label: 'Recently used definitions files',
    description: 'The test, bin and splits definitions files offered behind "Load definitions ▾".',
    scope: 'both',
  },
  {
    key: 'tsmap:pinned-tests',
    label: 'Pinned tests',
    description: 'The tests you pinned to the top of the test pickers in the charts.',
    scope: 'both',
  },
  {
    key: 'tsmap:test-selections',
    label: 'Test selections',
    description: 'Which tests you chose to import, remembered for each set of tests, so the same test program starts from your last choice.',
    scope: 'both',
  },
  {
    key: 'tsmap:csv-mappings',
    label: 'Saved column mappings',
    description: 'Which CSV/JSON/Parquet column means what, remembered per column layout.',
    scope: 'both',
  },
  {
    key: 'tsmap:wafer-splits',
    label: 'Wafer split assignments',
    description: 'Split labels you assigned to wafers, remembered per lot.',
    scope: 'both',
  },
  {
    key: 'tsmap:wafer-diameter-mm',
    label: 'Wafer diameter',
    description: 'The diameter override set in Diameter & edge exclusion.',
    scope: 'both',
  },
  {
    key: 'tsmap:edge-exclusion-mm',
    label: 'Edge exclusion',
    description: 'The edge-exclusion band set in Diameter & edge exclusion.',
    scope: 'both',
  },
  {
    key: 'tsmap:reticle',
    label: 'Reticle',
    description: 'The stepper field size (and corner die) set in Reticle.',
    scope: 'both',
  },
  {
    key: 'tsmap:value-filter',
    label: 'Value filter',
    description: 'Which limit set a test value must lie inside to be used, set in Exclude values outside limits.',
    scope: 'both',
  },
  {
    key: 'tsmap:retest-policy',
    label: 'Retests',
    description: 'Which result counts when a die was probed more than once, set in Retests.',
    scope: 'both',
  },
  {
    key: 'tsmap:map-colors',
    label: 'Wafer map preferences',
    description: 'How you like to see wafer maps: colour schemes, overlays, legend position, number format and the Insights charts\' axis settings. Not rotation, the compact layout or log scale, which belong to the data on screen.',
    scope: 'both',
  },
  {
    key: 'tsmap:plots',
    label: 'Saved charts',
    description: 'The charts you built on the Insights My charts tab (which fields, which chart type, titles and axis limits), kept for the next lot.',
    scope: 'both',
  },
  {
    key: 'tsmap:insights-filter',
    label: 'Insights filter',
    description: 'The conditions set with Filter… in the map, the gallery and Insights (a split, a ring, a range of a test), on or off, applied to the next lot.',
    scope: 'both',
  },
  {
    key: 'tsmap:report-configs',
    label: 'Report configurations',
    description: 'The contents of your reports (which sections and charts, in which order, and their titles), by name, for every lot.',
    scope: 'both',
  },
  {
    key: 'tsmap:saved-filters',
    label: 'Saved filters',
    description: 'Filters saved by name in the Filter window, kept for every lot and restart; Export… writes them as a file.',
    scope: 'both',
  },
  {
    key: 'tsmap:file-filter',
    legacyKeys: ['tsmap.fileFilter.lastCriteria'],
    label: 'Last file filter',
    description: 'The filter criteria reapplied when you next scan a folder.',
    scope: 'both',
  },
  {
    key: 'tsmap:update-check',
    label: 'Update check at startup',
    description: 'Whether tsmap looks for a newer release when it starts (Preferences → Check for updates at startup). Back to on if cleared.',
    scope: 'desktop',
  },
  {
    key: 'tsmap:update-skipped',
    label: 'Skipped update',
    description: 'The newest version you chose "Skip this version" for, so the startup notice does not repeat it.',
    scope: 'desktop',
  },
  {
    key: 'tsmap:log-timings',
    label: 'Load timings (troubleshooting)',
    description: 'The troubleshooting switch (Preferences → Record load timings): whether a timing line for each stage of a load is written to the log panel.',
    scope: 'both',
  },
];

/**
 * Look up an item's current key — a typo-proof accessor for modules that would
 * otherwise repeat the string literal, and the trigger for legacy migration.
 *
 * Migration has to happen before the first *read*, and every consumer reads by
 * resolving its key through here — at module-init time, since they all do
 * `const KEY = storageKey(...)`. Running it lazily on first resolve therefore
 * guarantees the ordering without main.ts having to remember to call it early,
 * and without this module taking a side effect merely on import.
 */
export function storageKey(key: string): string {
  const item = STORED_ITEMS.find(i => i.key === key);
  if (!item) throw new Error(`storageKey: '${key}' is not in STORED_ITEMS`);
  ensureMigrated();
  return item.key;
}

let migrated = false;

function ensureMigrated(): void {
  if (migrated) return;
  migrated = true;
  migrateLegacyStorageKeys();
}

/** Test seam: forget that migration has run, so a suite can drive it again. */
export function resetMigrationForTests(): void {
  migrated = false;
}

/**
 * Move any value still stored under an old key to its current one.
 *
 * Called once at startup, before anything reads a preference. Renaming a key
 * without this would look exactly like the user's settings being wiped: the new
 * key reads empty, the old value sits there unreachable, and nothing reports it.
 *
 * Only fills an *absent* destination — if both exist, the current key wins,
 * since it was written by a newer build than the legacy one.
 */
export function migrateLegacyStorageKeys(): void {
  for (const item of STORED_ITEMS) {
    for (const old of item.legacyKeys ?? []) {
      try {
        const value = localStorage.getItem(old);
        if (value === null) continue;
        if (localStorage.getItem(item.key) === null) localStorage.setItem(item.key, value);
        localStorage.removeItem(old);
      } catch {
        // Unavailable or full — nothing to migrate into, and failing here would
        // take the whole startup with it.
      }
    }
  }
}

/** Whether anything is stored for an item — so the reset dialog can show what
 *  actually exists rather than a list of everything tsmap could remember. */
export function hasStoredValue(item: StoredItem): boolean {
  try {
    return localStorage.getItem(item.key) !== null;
  } catch {
    return false;
  }
}

/** Clear the given items. Returns how many actually held a value. */
export function clearStoredItems(items: readonly StoredItem[]): number {
  let cleared = 0;
  for (const item of items) {
    try {
      if (localStorage.getItem(item.key) !== null) cleared++;
      localStorage.removeItem(item.key);
      for (const old of item.legacyKeys ?? []) localStorage.removeItem(old);
    } catch {
      // Nothing to do — an unavailable store has nothing to clear either.
    }
  }
  return cleared;
}

/**
 * A setting that is one of a fixed list of names, stored under `key` (already resolved with `storageKey`) and absent
 * while it holds `fallback`. `normalize` is the one gate: anything not in `values` reads as `fallback`. Storage that
 * throws (denied, private mode) reads as `fallback` and quietly forgets a write — a session just does not remember it.
 */
export function storedChoice<T extends string>(key: string, values: readonly T[], fallback: T) {
  const normalize = (raw: unknown): T => (values.includes(raw as T) ? (raw as T) : fallback);
  return {
    normalize,
    /** The persisted value, or `fallback` when unset or unreadable. */
    get(): T {
      try { return normalize(localStorage.getItem(key)); } catch { return fallback; }
    },
    /** Persists `value` (`fallback` clears the stored value). Returns what was kept. */
    set(value: T): T {
      const kept = normalize(value);
      try {
        if (kept === fallback) localStorage.removeItem(key);
        else localStorage.setItem(key, kept);
      } catch { /* not remembered this session */ }
      return kept;
    },
  };
}
