# tsmap

[![Test and deploy](https://github.com/wafertools/tsmap/actions/workflows/deploy.yml/badge.svg)](https://github.com/wafertools/tsmap/actions/workflows/deploy.yml)
[![Build](https://github.com/wafertools/tsmap/actions/workflows/build.yml/badge.svg)](https://github.com/wafertools/tsmap/actions/workflows/build.yml)
[![release](https://img.shields.io/github/v/release/wafertools/tsmap)](https://github.com/wafertools/tsmap/releases)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![sponsor on GitHub](https://img.shields.io/badge/sponsor-GitHub%20Sponsors-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/wafertools)
[![support on Ko-fi](https://img.shields.io/badge/support-Ko--fi-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/wafertools)

A desktop and web application for loading and visualising semiconductor wafer map data. Built with [Tauri v2](https://tauri.app/) (Rust backend), a WASM parser for the browser, and [wafermap](https://github.com/wafertools/wafermap) (canvas rendering).

**[Documentation & web app →](https://wafertools.github.io/tsmap/)**

New to wafer maps or to tsmap? **[Learn tsmap →](https://wafertools.github.io/tsmap/learn/)** is fourteen short lessons, each a set of slides with a lab in the web app.

Desktop builds for Linux, macOS and Windows are attached to every
[release](https://github.com/wafertools/tsmap/releases/latest), alongside
`tsmap-<version>-web.zip` — the browser version as a static bundle you can host on your own
intranet, for sites with no external internet access. See
[Hosting tsmap on your own server](https://wafertools.github.io/tsmap/web/#hosting-tsmap-on-your-own-server).

> **Building your own tool?** The wafer rendering and analysis engine is available on its
> own as **[wafermap](https://github.com/wafertools/wafermap)**
> (`@wafertools/wafermap` on npm) — the same maps, findings and charts you see here,
> embeddable in your application. Use tsmap if you want to *look at* wafer data; use
> wafermap if you need wafer maps *inside* something you are building.

## Community

Questions or ideas? Use [GitHub
Discussions](https://github.com/wafertools/.github/discussions).

## Features

- **Open** STDF, ATDF, CSV, JSON, and Parquet wafer map files, including `.gz`, `.bz2` and `.zip` containers
- **Scan a folder** — point tsmap at a directory of hundreds of files (or drop the folder on the window) and it scans only their header metadata (lot ID, part type, tester, wafer count, dates) into a sortable, filterable table, so you load just the handful you actually want. Subfolders are opt-in; mixed formats scan together; a filter can be saved and reloaded
- **Multi-wafer** — all formats support multiple wafers; renders as a gallery automatically
- **Stats & findings** — yield, bin breakdown, ring/quadrant analysis, and spatial findings
- **Coordinate-less dies** — X/Y position is optional; a wafer with no reported position shows a CSV-exportable die list instead of a fabricated map, and a partly-positioned wafer shows both
- **Charts & Insights** — yield by wafer, bin pareto, per-test box plots and histograms, and a cross-test correlation matrix
- **Your own charts** — Insights has a **Chart** tab, a chart builder (scatter, histogram, box, bar, line and response-curve sweeps over any test, die field or wafer attribute); the charts are kept between sessions and move between machines with **Export charts… / Import charts…**
- **Data tables** — the lot as sortable tables (statistics, every die, one row per wafer) with CSV export, from Insights' **Data** tab or **Data tables** in the **Reports** menu; right-click a selection, a card or a chart mark to chart or tabulate just those dies
- **Reticle and multi-project wafers** — **Setup ▾ → Reticle…** draws the stepper field grid and finds failures that repeat in every field; a multi-project wafer can be drawn on a **Compact layout**
- **Validity limits** — a long-format file or a test-definitions file can carry the range a real measurement lies in; **Setup ▾ → Exclude values outside limits…** keeps tester clamps and open-circuit readings out of the map, statistics and charts, and counts them
- **Wafer splits** — attach a process corner or experiment group to each wafer, load and save the assignment as CSV, and group every chart by it
- **Test selector** — for files with many tests, a two-pass flow lets you choose which tests to import before the full parse; **Setup ▾ → Tests…** re-opens the selector after load
- **Open from a URL** — `tsmap --url <url> --url-format <format>` on desktop, `?dataUrl=&dataFormat=` on the browser build, or a `tsmap://open?url=…` deep link from your own web page. `--url-headers <file>` covers data APIs that authenticate via a header. See [Integrations](https://wafertools.github.io/tsmap/integrating-data-selection/) and the [live demo](https://wafertools.github.io/tsmap/demos/open-from-link.html)
- **File associations** — **Preferences → File associations…** (desktop) registers tsmap as the default handler for `.stdf`/`.atdf`/`.parquet`, so double-clicking one in a file manager opens it here
- **PNG export** — save any wafer map from the toolbar
- **Cross-platform** — Linux (Wayland/X11), macOS, Windows 11; also runs in the browser via WASM

## Supported formats

| Format | Parsing | Notes |
| ------ | ------- | ----- |
| STDF | Rust | Binary V4; MIR (lot meta), SDR (site map), WIR/WRR (wafer), PIR/PRR (die — hbin, sbin, x, y), PTR/FTR (parametric/functional test values) |
| ATDF | Rust | ASCII V4; MIR (lot meta), WIR/WRR (wafer), PIR/PRR (die — hbin, sbin, x, y), PTR/FTR (parametric/functional test values) |
| CSV | Rust | Column mapping step before render; supports wide and long (pivot) formats |
| JSON | Rust | Flat array or nested `[{ wafer fields, results: [{die}] }]`; same mapping step as CSV |
| Parquet | Rust | Typed, columnar; same mapping step as CSV/JSON with a type-mismatch hint. `snappy`/`gzip`/`lz4`/`brotli` on desktop and web; `zstd` desktop-only |

## Installing past security warnings

tsmap is free and open source, but its installers are **not code-signed** — signing certificates cost money and grant no extra safety, only a vendor's stamp. As a result, your OS may warn that the app is from an "unknown publisher" or is "possibly dangerous." This is expected. The steps below let you install anyway. If you'd rather avoid installing at all, the [web version](https://wafertools.github.io/tsmap/) runs entirely in your browser with no download.

### Windows

Running `tsmap-<version>-windows-x64.msi` (or the `-setup.exe` installer) triggers a blue **"Windows protected your PC"** SmartScreen dialog:

1. Click **More info**.
2. Click **Run anyway**.

The warning appears because the installer has no signature and no download reputation yet; it will fade as more people install the app.

### macOS

macOS Gatekeeper blocks unsigned apps by default with **"tsmap can't be opened because it is from an unidentified developer."** To open it:

1. In Finder, locate **tsmap** in Applications.
2. **Right-click** (or Control-click) the app and choose **Open**.
3. Click **Open** in the dialog that appears.

You only need to do this once — macOS remembers the choice.

If macOS instead says the app is **"damaged and can't be opened"** (common on Apple Silicon for downloaded unsigned apps), clear the quarantine flag in Terminal:

```bash
xattr -dr com.apple.quarantine /Applications/tsmap.app
```

### Linux

`.AppImage`, `.deb`, and `.rpm` builds run normally; any warning is just a browser download nag. For `.AppImage`, mark it executable first:

```bash
chmod +x tsmap-*-linux-x86_64.AppImage
./tsmap-*-linux-x86_64.AppImage
```

To verify a download is intact, compare its checksum against the one published on the [releases page](https://github.com/wafertools/tsmap/releases).

## Development

```bash
npm install
npm run tauri dev       # full Tauri app (Rust + frontend)
npm run dev:web         # web version at http://localhost:5301 (uses WASM parser)
cargo check             # type-check Rust (run from src-tauri/)
npx tsc --noEmit        # type-check TypeScript
cargo test              # run parser tests (run from packages/parsers/)
```

### Generating test files

```bash
python3 scripts/generate_stdf.py        # synthetic STDF — 3 wafers, 4 tests
python3 scripts/generate_stdf_large.py  # large STDF — 25 wafers, 50 tests, ~10k dies/wafer (341 MB)
python3 scripts/generate_atdf.py        # synthetic ATDF — same structure
```

Files land in `~/.cache/wafertools/fixtures/` — override with `WAFERTOOLS_FIXTURES`, or pass a path as the first argument. Not `/tmp`: that is a RAM-backed tmpfs on systemd distros, and these files are large (the STDF one is 341 MB).

### Building and publishing the WASM parser package

The parsers compile to a shared crate (`packages/parsers`) that targets both native Tauri and WASM. The published npm package is [`@wafertools/testdata-parser`](https://www.npmjs.com/package/@wafertools/testdata-parser).

Prerequisites: `wasm-pack` (`cargo install wasm-pack`) and the `wasm32-unknown-unknown` target (`rustup target add wasm32-unknown-unknown`).

Bump the version in `packages/parsers/Cargo.toml`, then, from the repo root:

```bash
npm run parser:publish -- --otp=YOUR_6_DIGIT_CODE
```

**Do not build it with a bare `wasm-pack build`, and do not publish by hand from `pkg/`.**
`pkg/` is generated output whose `package.json` lists the files npm will ship; a bare build
regenerates that list and drops `llms.txt`, and the publish then succeeds without it.
`parser:publish` runs the optimised build, the sync, and a guard that refuses to publish an
incomplete `pkg/`. See [docs/development.md](docs/development.md) for the full reasoning.

After publishing a new version, update tsmap to use it:

```bash
# from repo root
npm install @wafertools/testdata-parser@^NEW_VERSION   # pin what you published
npx tsc --noEmit   # verify types still resolve
```

## Architecture

```text
src/
  main.ts             — app entry: file open, two-pass test selector, renderWafers, chart view
  platform.ts         — platform adapter: Tauri IPC (desktop) or WASM-in-a-Worker (browser)
  parserWorker.ts     — web-only module worker running the WASM parsers off the UI thread
  lib.ts              — pure, DOM-free helpers extracted from main.ts for testability
  columns.ts          — reads and edits a wafer's records as columns (bins, positions, test selection, unit scaling)
  types.ts            — shared types: ParsedFile, WaferData, TestDef, LotMeta
  guideExtension.ts   — GENERATED (scripts/build-user-guide.mjs): tsmap's own guide
                        content, folded into wmap's guide window via userGuideExtension

  mappingUI.ts        — CSV/JSON/Parquet column mapping overlay
  multiFileUI.ts      — multi-file rename and append confirmation
  testSelectorUI.ts   — test selector overlay for large STDF/ATDF files
  fileFilterUI.ts     — folder/batch scan: header-only metadata into a filter table
  filterTable.ts      — generic sortable/filterable table behind the file filter
  toggleGroup.ts      — shared segmented toggle (file-kind buttons, test-type filter)
  listSelection.ts    — shared multi-row range selection (shift-click, keyboard)
  fileAssociationsUI.ts — "File associations…" dialog (Tauri only)
  splits.ts / splitsUI.ts — wafer splits: a user-assigned grouping axis over metadata
  waferGeometry.ts / waferGeometryUI.ts — wmap's wafer diameter + edge-exclusion band (mm), global values
  reticle.ts / reticleUI.ts — the stepper field size (dies) behind the reticle grid and reticle-position findings
  valueFilter.ts / valueFilterUI.ts — which limit set a test value must lie inside to be used (validity limits by default); wmap applies it and counts what it excludes
  retestPolicy.ts / retestPolicyUI.ts — which result counts for a die probed more than once (the last by default); wmap applies it
  mapPrefs.ts         — remembered wafer-map preferences (every key wmap classes as one)
  plotPrefs.ts        — the saved charts behind Insights' My charts tab (as wmap's own plots file) and the filter and the saved filters
  reportConfigs.ts    — the report configurations (sections, charts, order, title) by name, the two standard ones always there
  reportDialogUI.ts   — Presentation…: choose a presentation's sections and charts, keep the choice by name, present it or save it as HTML or PowerPoint
  reportPptx.ts       — writes a report's slides (wmap's layout) as a PowerPoint file with pptxgenjs, loaded on first use
  reportsFolderUI.ts  — desktop only: opens reports into the reports folder, and the dialog that chooses it
  binDefs.ts          — hard/soft bin names + pass/fail flags, overriding HBR/SBR or supplying them for CSV/JSON/Parquet
  savedMappings.ts / settingsFile.ts / settingsFilesUI.ts — the saved column mappings and the other saved settings as files (export, import), with Preferences → Export or import settings…
  setupFile.ts / setupFileUI.ts — the setup file: diameter, edge exclusion, reticle, retest policy and value filter in one CSV, with its Setup ▾ dialog and --setup
  derivedEditor.ts / derivedEditorUI.ts — the Derived tests… table in the test selector: add, edit and delete derived tests, each expression checked by wmap
  testEditor.ts / testEditorUI.ts — the Edit limits… table in the test selector: the model (rows, what differs from the data, overrides) and its dialog
  binEditor.ts / binEditorUI.ts — the Bin definitions… editor: the model (rows, loaded file as edits, pass bins, yield) and its dialog
  definitionsTable.ts — the editable table the definitions dialogs share: edited markers, per-row revert, range selection
  limitNames.ts       — the one table of limit column names (test vs spec limits), shared by the definitions reader and the column mapping
  headerKey.ts        — the header normalisation every column-name alias table is keyed by
  definitionsTemplatesUI.ts — "Definitions file formats…": save example test/splits/bin-definitions files with nothing loaded
  metadata.ts         — faceting metadata: distinct wafer-provenance values to group by
  wcr.ts              — STDF wafer configuration record code tables, shared by geometry and display
  units.ts            — converts a test recorded in another SI prefix (mV vs V) to the lot's unit on load
  webLimits.ts        — the browser build's size limit (test values its WASM parser can hold)
  recentFiles.ts      — recently opened file sets on the empty state (desktop only)
  storageKeys.ts      — the registry of every persisted preference, + legacy-key migration
  session.ts          — the loaded lot (wafers, test/bin definitions, derived tests, scan state) as one object
  loadPipeline.ts     — the load flow (`runLoad`): archives, mapping, test scan + selector, parse, naming, append, render — dialogs and platform injected
  logBadge.ts         — the Log button's new-warning/new-error counts
  logContextMenu.ts   — the log panel's right-click menu: Select all, Copy all
  resetSettingsUI.ts  — Preferences ▸ Reset saved settings… — shows what is stored and forgets it
  shortcutsUI.ts      — Help ▸ Keyboard shortcuts… (and the ? key) — the keys for maps, windows and menus
  recentDefinitions.ts   — recently used definitions files (tests/bins/splits), both platforms
  pinnedTestsPrefs.ts    — the tests pinned to the top of the chart test pickers, saved across sessions
  columnGeometry.ts      — wafer geometry (diameter, die size, flat, centre, axis directions) read from a flat file's own columns, in STDF WCR form
  testSelectionMemory.ts — the test selection last confirmed for a set of tests, offered again for the same test program
  recentDefinitionsUI.ts — the shared "Load definitions ▾" split button those are offered behind

  anchoredMenu.ts     — shared popup menu shell for the Recent / Help / Lot toolbar menus
  menuSelect.ts       — themed replacement for a grouped native <select> (WebKitGTK)
  modal.ts            — shared app modal: backdrop, header chrome, Esc/F, focus management
  tooltip.ts          — shared themed hover tooltip for tsmap's own chrome
  theme.ts            — theme selection, persistence, and re-render notification
  themeUI.ts          — the Preferences → Colour theme… dialog
  pwa.ts              — web build only: offline service worker + the update prompt
  updateCheck.ts      — desktop only: the "newer release available" notice (startup check, Preferences switch)

packages/parsers/     — shared Rust crate (native + WASM targets), published as
                        @wafertools/testdata-parser
  src/error.rs        — ParseError: the one failure type, with a stable `code`
  src/types.rs        — DieResult, WaferData, ParsedStdf, LotMeta, TestDef, ParserWarning
  src/parse_stdf.rs   — STDF V4 binary parser; first-pass scan, filtered parse, file meta
  src/parse_atdf.rs   — ATDF ASCII parser; first-pass scan, filtered parse, file meta
  src/parse_csv.rs    — CSV/TSV parser with column mapping
  src/parse_json.rs   — JSON array parser with column mapping
  src/parse_parquet.rs — Parquet parser with column mapping; row-oriented, no arrow dep
  src/flat_wafers.rs  — the one place CSV/JSON/Parquet rows become wafers (lot + wafer ID)
  src/sample.rs       — the preview rows of a headers scan: the first five, then rows spread through the file
  src/test_identity.rs — stable test numbering derived from test name / source column
  src/read_file.rs    — read_bytes / read_text, plus maybe_decompress transparent .gz/.bz2 handling
  src/columnar.rs     — a parse as one columnar buffer (header + aligned typed columns); js/columnar.js decodes it
  src/bench_fixtures.rs — where the `bench`-feature benches look for generated fixtures;
                        mirrors scripts/fixture_paths.py, which must stay in step

src-tauri/src/
  lib.rs              — app setup: single-instance, tsmap:// scheme registration, and
                        --url resolution before the window opens
  temp_session.rs     — each running window's own temp folder, for downloads and unzipped files
  packaged.rs         — whether this is the Microsoft Store (MSIX) version
  cli_files.rs        — CLI parsing: positional paths, --list/--tests/--splits/--bins/--setup/--plots,
                        --url/--url-format/--url-headers, and the tsmap:// link form
  migrate.rs          — one-time move of app data from an older bundle identifier
                        or last_dir's old hardcoded path, run before the window opens
  commands/           — thin Tauri async wrappers over packages/parsers
    parse_{stdf,atdf,csv,json,parquet}.rs   — per-format parse + header commands
    parse_{stdf,atdf}_filtered.rs           — filtered parse for a chosen test subset
    {stdf,atdf}_test_names.rs               — first-pass test name scan
    {stdf,atdf}_file_meta.rs                — header-only metadata scan for the file filter
    check_update.rs     — check_latest_release(): newest tsmap release from GitHub, for the update notice
    fetch_url.rs        — fetch --url / tsmap:// data to a temp file before the window opens
    file_associations.rs — register/unregister default handler (Windows registry, xdg-mime)
    bundled_resource.rs — bundled_resource(name)
    extract_archive.rs  — extract_archive(path)
    read_file.rs        — re-exports the shared crate's read_bytes / read_text
    read_text_file.rs   — plain text file read for the frontend
    missing_paths.rs    — which of a set of paths no longer name a file (recent files, load start)
    last_dir.rs         — remembers the last directory used, per dialog purpose
    list_dir_files.rs   — lists the data files in a folder, for "Scan a folder…"
    get_startup_files.rs — files passed on the command line at launch
    respawn_new_instance.rs — relaunch for the single-instance handler
    reports.rs          — the reports folder; writes and opens HTML reports

src-tauri/windows-store/ — the Microsoft Store package manifest

scripts/
  package-msix.mjs    — stages the contents of the Store package
  generate_*.py       — synthetic STDF/ATDF/CSV/JSON/Parquet fixtures and benchmarks
  fixture_paths.py    — one resolver for where those fixtures land (XDG cache, not /tmp,
                        which is a RAM-backed tmpfs); WAFERTOOLS_FIXTURES overrides
  capture-screenshots.mjs — drives the web build to regenerate the docs screenshots
  run-scenario.mjs    — deterministic, assertion-checked replay of a scripted investigation
  check-*.js/.mjs     — release guards: version sync, wmap/parser published, config drift
```

## Dependencies

Seven npm runtime dependencies, and no bundled UI framework or third-party charting library.

**Frontend (npm)**

- [`@wafertools/wafermap`](https://www.npmjs.com/package/@wafertools/wafermap) — wafer map rendering and analysis
- [`@wafertools/testdata-parser`](https://www.npmjs.com/package/@wafertools/testdata-parser) — the WASM build of `packages/parsers`, used by the browser build
- [`@tauri-apps/api`](https://www.npmjs.com/package/@tauri-apps/api) — Tauri IPC
- [`@tauri-apps/plugin-dialog`](https://www.npmjs.com/package/@tauri-apps/plugin-dialog) · [`plugin-fs`](https://www.npmjs.com/package/@tauri-apps/plugin-fs) · [`plugin-opener`](https://www.npmjs.com/package/@tauri-apps/plugin-opener) — JS bindings for the plugins below
- [`fflate`](https://www.npmjs.com/package/fflate) — zip extraction in the browser build

**Rust — shared parser crate** (`packages/parsers`, published to npm as `@wafertools/testdata-parser`; builds for both native and `wasm32`)

- [`parquet`](https://crates.io/crates/parquet) — Parquet reader, used through its row-oriented `record` API (no `arrow` dependency, which keeps the wasm bundle small). `zstd` is enabled on native only, since its C library needs a cross-compiler toolchain the wasm build can't assume
- [`csv`](https://crates.io/crates/csv) — CSV/TSV reader
- [`flate2`](https://crates.io/crates/flate2) — transparent `.gz` decompression (pure-Rust backend, so it builds for wasm)
- [`bzip2`](https://crates.io/crates/bzip2) — transparent `.bz2` decompression (pure-Rust `libbz2-rs-sys` backend, so it builds for wasm)
- [`serde`](https://crates.io/crates/serde) · [`serde_json`](https://crates.io/crates/serde_json) · [`indexmap`](https://crates.io/crates/indexmap) — data model and JSON parsing
- [`wasm-bindgen`](https://crates.io/crates/wasm-bindgen) · [`serde-wasm-bindgen`](https://crates.io/crates/serde-wasm-bindgen) — the browser build's bridge

The STDF and ATDF parsers are written in this crate, not taken from a library — `rust-stdf` was the original STDF dependency but its ATDF support proved unusable, so both formats are now parsed here.

**Rust — desktop shell** (`src-tauri`)

- [`tauri`](https://crates.io/crates/tauri) v2 — application shell
- [`tauri-plugin-dialog`](https://crates.io/crates/tauri-plugin-dialog) — native file open/save dialogs (all platforms). On Linux its `rfd` backend uses the XDG desktop portal, falling back to `zenity` if present
- [`tauri-plugin-fs`](https://crates.io/crates/tauri-plugin-fs) · [`tauri-plugin-opener`](https://crates.io/crates/tauri-plugin-opener) — filesystem access and opening files/URLs in the OS default handler
- [`tauri-plugin-single-instance`](https://crates.io/crates/tauri-plugin-single-instance) — forwards a second launch (file double-click, deep link) into the running window
- [`tauri-plugin-window-state`](https://crates.io/crates/tauri-plugin-window-state) — remembers the main window's size, position and maximised state between launches (Rust side only; restored by hand in `lib.rs`'s setup so a first run keeps the 80%-of-screen default)
- [`tauri-plugin-deep-link`](https://crates.io/crates/tauri-plugin-deep-link) — the `tsmap://open?url=…` URL scheme
- [`reqwest`](https://crates.io/crates/reqwest) — fetches `--url` data (rustls, no OpenSSL system dependency). Deliberately used instead of `tauri-plugin-http`, whose scope system needs a pre-configured allow-list and can't express "fetch whatever URL the caller supplies"
- [`zip`](https://crates.io/crates/zip) — `.zip` archive extraction
- [`winreg`](https://crates.io/crates/winreg) (Windows only) — file-association registration under `HKEY_CURRENT_USER\Software\Classes`

## Support

tsmap is free, open-source and MIT-licensed, and will stay that way. If it saves you time,
you can support it on [Ko-fi](https://ko-fi.com/wafertools). If your company relies on it,
please consider sponsoring it monthly: [how to support wafertools](https://wafertools.github.io/support/).
Bug reports and sample files help just as much.

## Licence

[MIT](LICENSE) — © 2026 Paul Robins. The shared parser crate published as
[`@wafertools/testdata-parser`](https://www.npmjs.com/package/@wafertools/testdata-parser)
is covered by the same licence.
