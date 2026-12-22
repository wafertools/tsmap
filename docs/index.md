---
title: "Wafer map viewer for STDF, CSV and Parquet"
description: "tsmap is a free desktop and browser wafer map viewer. Open STDF, ATDF, CSV, JSON and Parquet lots for yield maps, bin paretos, distributions and correlation."
hide:
  - navigation
  - toc
---

# tsmap

A desktop and browser application for loading and visualising semiconductor wafer map data.
Open STDF, ATDF, CSV, JSON, and Parquet lot files and get interactive yield maps, parametric
heat maps, bin pareto charts, per-test boxplots and histograms, and a cross-test correlation
matrix — all without uploading your data anywhere. Wafer rendering and analysis are built
on [wafermap](https://wafertools.github.io/wafermap/), our own purpose-built wafer-map engine.

> **Building your own tool?** The rendering and analysis engine is available separately as
> **[wafermap](https://wafertools.github.io/wafermap/)** (`@wafertools/wafermap` on npm) —
> the same maps, findings and charts, embeddable in your own application. Use tsmap to
> *look at* wafer data; use wafermap when you need wafer maps *inside* something you are
> building.

## Why tsmap

- **Fast.** The parser is native Rust on both platforms — a 341 MB / 266,000-die STDF lot
  parses in about 1.4 seconds (~250 MB/s) on a Lenovo ThinkPad T14s laptop.
- **One engine, two platforms.** The desktop app and the browser build share the same Rust
  parsing core (compiled to WebAssembly for the browser) and the same rendering — what you
  see in one, you see in the other.
- **Nothing leaves your machine.** Parsing happens entirely locally, on both desktop and
  browser. There is no upload step.
- **Lean.** Eight runtime dependencies, total. No bundled UI framework, no third-party
  charting library.

## Try it in the browser

**[Open tsmap →](app/index.html)**

No install required. Files are parsed locally in your browser using a WebAssembly build of
the same Rust parser used in the desktop app. Nothing is uploaded.

No wafer files of your own? [Download a sample lot](web.md#try-it-with-sample-data) and open
it straight away.

New to tsmap? [Learn tsmap](learn/README.md) is fourteen short lessons, from what a wafer map shows to
opening data from a link. Each is a set of slides to work through at your own pace, with a lab in
the web app.

## Download the desktop app

The desktop version adds native file dialogs, drag-and-drop from the OS, file associations,
and works without a browser at all. Builds for Linux, macOS, and Windows are attached to each
[GitHub release](https://github.com/wafertools/tsmap/releases).

If there is no build for your distribution, the browser version can be installed as an app
instead — see [Installing tsmap as an app](web.md#installing-tsmap-as-an-app).

## Host it yourself

Can't reach the public internet, or not allowed to open lot data on an external site? The
browser version is also published as a static bundle — `tsmap-<version>-web.zip` on the same
[release page](https://github.com/wafertools/tsmap/releases/latest). Unpack it into any web
server and browse to it: no installer, no server-side component, and no internet access
needed at any point. Files are still parsed in the browser, so nothing reaches your server
either.

See [Hosting tsmap on your own server](web.md#hosting-tsmap-on-your-own-server).

## See it in action

<div style="display:flex; gap:16px; flex-wrap:wrap;">
<a href="features.md#interactive-wafer-maps" style="flex:1; min-width:200px;">
<img src="images/wafer-map-testvalue.png" alt="Wafer map in test-value mode" style="width:100%; border:1px solid var(--md-default-fg-color--lightest); border-radius:4px;"><br>
Interactive wafer maps
</a>
<a href="features.md#wafer-splits-compare-process-corners" style="flex:1; min-width:200px;">
<img src="images/gallery-splits.png" alt="Gallery with wafer splits shown on each card" style="width:100%; border:1px solid var(--md-default-fg-color--lightest); border-radius:4px;"><br>
Compare process corners with splits
</a>
<a href="features.md#charts-insights" style="flex:1; min-width:200px;">
<img src="images/chart-yield.png" alt="Yield by wafer chart" style="width:100%; border:1px solid var(--md-default-fg-color--lightest); border-radius:4px;"><br>
Charts &amp; Insights
</a>
</div>

See the full [Features](features.md) tour, or read through a few [Use cases](use-cases.md).

Have a data-selection app of your own? Try the **[live demo of opening tsmap from a
link](demos/open-from-link.html)** — pick a sample dataset and launch it into the browser
build or the desktop app with a single URL.

## Supported formats

| Format | Notes |
|--------|-------|
| STDF (`.stdf`, `.std`) | Binary V4 — multi-wafer lots, PTR and FTR tests; test selector for large files |
| ATDF (`.atdf`, `.atd`) | ASCII equivalent of STDF |
| CSV (`.csv`, `.txt`, `.dat`) | Column mapping step; wide and long (pivot) formats |
| JSON (`.json`) | Flat array or nested `[{ wafer, results: [{die}] }]` |
| Parquet (`.parquet`) | Columnar, typed; same column mapping step as CSV/JSON, with a type-mismatch hint. `snappy`/`gzip`/`lz4`/`brotli` on both platforms; `zstd` on desktop only |
| Gzip (`.gz`), Bzip2 (`.bz2`) | Transparent decompression — e.g. `lot.stdf.gz` |
| Zip (`.zip`) | All contained files extracted and loaded as a batch |

## Community

Questions or ideas? Use [GitHub Discussions](https://github.com/wafertools/.github/discussions).

## Links

- [Web app](app/index.html)
- [Demo: open tsmap from a link](demos/open-from-link.html)
- [Features](features.md)
- [Use cases](use-cases.md)
- [Tutorial: analyse your first wafer lot](tutorial.md)
- [User guide](user-guide.md)
- [Troubleshooting](troubleshooting.md)
- [GitHub](https://github.com/wafertools/tsmap)
- [Releases](https://github.com/wafertools/tsmap/releases)
- [wafermap library](https://wafertools.github.io/wafermap/)
