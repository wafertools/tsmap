---
description: "Analyse your first wafer lot in about ten minutes in the browser: load a bundled multi-wafer sample, find its worst wafer and discover why."
---

# Analyse your first wafer lot

**For:** anyone new to tsmap. No wafer files, no installation, and no prior knowledge of the
app needed.
**Goal:** load a real multi-wafer lot, find its worst wafer, and discover *why* it is the
worst.
**You will need:** a browser. Nothing else.
**Time:** about 10 minutes.

At the end you will have found a genuine process-corner effect in a 25-wafer lot, and you will
know which parts of the interface to reach for when you do it with your own data.

This is a guided walk-through with a known answer — follow it in order. For the full reference
on any screen it touches, see the [user guide](user-guide.md). If you would rather learn from
slides, one idea at a time, try [Learn tsmap](learn/README.md).

---

## 1. Open tsmap

Go to **[wafertools.github.io/tsmap/app/](https://wafertools.github.io/tsmap/app/)**.

The browser version needs no download and parses files entirely on your own machine — nothing
is uploaded. Everything below works identically in the
[desktop app](index.md) if you have it installed.

You should see the start screen: the app's icon, "Open wafer test data", and two buttons,
**Open files ▾** and **Load sample data ▾**.

## 2. Load the sample lot

Click **Load sample data ▾**, then **Process corner lot**.

This loads `PVT-LOT-05`, a synthetic 25-wafer lot generated for demonstration — no real device
data. It is a *process-corner* lot: each wafer was run at a deliberately different corner of
the process window, and tsmap labels each one automatically.

## 3. Import the tests

The sample lot has 14 tests (six parametric, eight functional). A small lot like this imports
every test straight away, and the log reports "14 tests imported". A large lot instead opens a
**test selector** before parsing, starting empty, so that "import everything" can never be the
accidental default. See [Memory advisory](user-guide.md#memory-advisory) for where that line falls.

To choose tests after the load, open **Setup ▾ → Tests…**:

![Test selector for the sample lot — 14 tests, all ticked](images/tutorial-test-selector.png)

**You should now see** a grid of 25 wafer maps, each card titled like `W01 · TT`, with a
**Summary** panel down the right-hand side, headed *Lot PVT-LOT-05 · 25 wafers* — every wafer
comes from that one lot, so the panel names it. The `· TT` suffix is the process corner —
those were applied automatically along with the sample.

## 4. Read the lot summary

Before looking at any single wafer, read the panel on the right, from the top. It reports:

- **Yield 66.2 %**, the passing dies over the tested dies of all 25 wafers, with a strip of a bar per
  wafer. The three lowest wafers are named under it.
- **Where the dies go**, the largest bins, and **Failing tests**, the tests that fail the most dies.
- **Test sites**, the yield of each of the four test sites.
- **Worth a look**, the list of what tsmap found, costliest first. Each row has its importance (High,
  Medium or Low), a few words and what it costs.

Read the first rows of **Worth a look**: **Split TT: yield higher**, then **Near-full pattern** on
3 of the 25 wafers, and further down **Site 3 fails io_loopback and bist_mem more often**. tsmap
found those on its own: nothing was configured to look for them. Click **Chart** on a row to see
the chart behind it.

> **Which yield is this?** The lot's yield counts every die once: passing dies over tested
> dies, across all the wafers. A mean of the wafers' own yields counts each wafer once instead,
> so the two differ when wafers have different numbers of dies. Check which one a figure is
> before you compare it with a number from somewhere else.

## 5. Find the worst wafer

Click **All wafers ▸**, under the strip of wafers. The panel shows every wafer with its yield,
lowest first. Click a column heading to sort by it; **Back to summary** returns to the panel.

![Lot gallery with the Wafer yield table, lowest wafers first](images/tutorial-yield-sorted.png)

The order is now:

| Wafer | Yield |
|-------|-------|
| W10 · FF | 23.5 % |
| W11 · SS | 33.5 % |
| W18 · SS | 38.9 % |
| W08 · SF | 40.3 % |
| … | … |
| W03 · TT | 91.0 % |
| W01 · TT | 91.4 % |

**This is the moment the lot explains itself.** The worst wafers are all skew corners (**FF**, **SS**, **SF**). The best
are all **TT**. Yield is tracking the process corner, not the slot number.

## 6. Look at the worst wafer

Click the **⤢** expand icon on the `W10 · FF` card to open it on its own.

Use the **Plot mode** button in the toolbar to switch between **Hard bin** and **Soft bin**.
Hard bin tells you *whether* a die failed; soft bin tells you *how* — the same failures,
resolved into finer categories. Hover any die for its coordinates, bin, and test values.

Close the expanded view when you are done.

## 7. Compare the corners

Click **Insights** (the switch at the far right of the toolbar row, beside **Maps**). You get five tabs:
**Overview**, **Distributions**, **Correlation**, **Data** and **My charts**.

On **Overview**, find the **Group by:** picker and choose **Split**.

![Insights Overview grouped by split, showing yield and bin pareto per corner](images/charts-grouped-by-split.png)

Every panel now reports per corner instead of per wafer. Yield by Split ranks the corners
directly, and the bin pareto shows *which* bins each corner is losing dies to — SS failing
differently from FF is a different problem from SS simply failing more.

Click a bar in **Yield by Split** to drill into that corner's individual wafers, then **← Back**
to return.

## 8. Export one result

Any of these work from the lot view:

- **Summary report** (under the yield in the Summary panel) — a self-contained HTML report of the
  whole lot.
- **Data tables** (beside the report button) — the underlying numbers as tables of statistics, dies and wafers, each
  with **Export CSV** and **Copy**. A filter button on each column heading narrows a table first, and **Rows: Filtered | All**
  chooses which rows a file holds.
- **Download gallery PNG** (camera icon in the toolbar) — the wafer grid as an image.

## What you have done

- Loaded a 25-wafer lot and imported its tests.
- Read a lot-level summary and let tsmap find the split difference and a pattern on the wafers
  unprompted.
- Re-sorted by yield and found that the worst wafers sit in the skew process corners.
- Switched between hard and soft bin to separate *whether* from *how*.
- Grouped the whole analysis by split to compare corners rather than wafers.
- Exported a result.

## Where to go next

- **Your own data** — [Supported file formats](user-guide.md#supported-file-formats) and, for
  CSV/JSON/Parquet, [Column mapping](user-guide.md#column-mapping-csv-json-and-parquet).
- **Splits on your own lots** — the sample's corners were pre-assigned; assign your own in
  [Wafer splits](user-guide.md#wafer-splits).
- **Other things to try** — the repository's `sample_data/` folder has lots for retests, a multi-project wafer, validity
  limits and more; the [sample files table](user-guide.md#sample-files) says what each shows.
- **Something not working** — [Troubleshooting](troubleshooting.md).
- **The rest of the interface** — the [user guide](user-guide.md).
