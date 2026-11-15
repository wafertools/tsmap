---
marp: true
theme: tsmap
paginate: true
title: "03 · Findings"
description: What stands out, the one list of what tsmap found, and the Summary panel's tables, read on the sample lot.
teaser: "What tsmap noticed in the lot, and how to read it."
footer: Learn tsmap · 03 Findings
---

<!-- _class: title -->
<!-- _paginate: false -->

# Findings

## Lesson 03

Learn tsmap

---

# In this lesson

You have loaded a lot and want to know what is wrong with it. tsmap has already looked, and this lesson shows you how to read what it found.

- Read **What stands out**, the one list of what tsmap found
- Read a category's **importance**, and an item's **impact** and **strength**
- Show any row on the map
- Use the Summary panel's tables and reports

---

<!-- _class: divider -->

# The list of what was found

---

<!-- _class: split -->
<!-- covers: wmap guide › Summary panel -->

# The Summary panel
This is the best place to start. The panel docks beside the maps and describes the whole lot you are looking at, so you can see what stands out before you open a single wafer. Applying a **Filter…** narrows it to the dies that are kept.

![The Summary panel for the sample lot](images/03/summary-panel.png)

---

<!-- _class: split -->

# Open and close it

<span class="badge" role="img" aria-label="callout 1">1</span> **Summary** opens and closes the panel. The **▸** at the end of the panel's title closes it too.

![The Summary button in the row above the maps](images/03/summary-button.png)

---

<!-- _class: split -->
<!-- covers: wmap guide › Findings; Table row -->

# What stands out

What stands out is the one list of what tsmap found in the lot. It opens with the yield. Below the yield are the **categories** that hold something, one row each. Under them are the tables: wafers, regions, bins and tests.

![The yield, the categories and the first table rows](images/03/what-stands-out.png)

---

<!-- covers: Finding category -->

# Five categories

The categories are always in the same order. An empty category is not shown.

- **Groups of wafers**: a split, a tester or another field whose groups differ
- **Tests outside limits**: tests with dies outside their limits
- **Patterns on the wafer**: a shape, a cluster, a ring or a quadrant
- **Test sites**: a site that reads differently from the others
- **Wafers**: a low wafer, a trend, or a defect on one wafer

---

# Opening a category

Every category starts closed, so the whole list fits on one screen. Click a category to open it, and click it again to close it.

A category that you opened stays open while you work in the lot.

---

<!-- _class: split -->

# Importance

Each category says how much it matters. <span class="badge" role="img" aria-label="callout 1">1</span> **Importance: High** has a coloured stripe and a tint. **Importance: Medium** has the stripe only. A category with neither is plain.

![Groups of wafers, open, with its importance and an item's levels numbered](images/03/category-open.png)

---

# Impact and strength

Inside a category each item is a few words, then a line with its size and its levels <span class="badge" role="img" aria-label="callout 2">2</span>.

- **Impact** is how much of the lot the item affects: High, Medium or Low. Items are listed by impact, High first.
- **Strength** is how clear and how large the difference is. It is written only when it is Medium or Low, because that is when you should be careful.

An item that only counts dies outside a test's limits has no strength, because it is a count, not a test of a difference.

---

# An item about groups of wafers

An item can compare groups of wafers, not just look at dies. **Split TT: yield higher, 33.8 points** says that wafers with split TT yield 33.8 points more than the other wafers. Each wafer counts as one value, so the figure is about wafers, not dies.

---

# Fields that move together

The lot's other fields are compared the same way. When two fields give the same groups, such as a tester and its probe card, tsmap names them together. It does not pick one for you; you choose which to follow.

---

<!-- covers: Finding row -->

# Every row shows on the map

Click a row and the map shows what it is about. Here the row is about the TT wafers, so their cards are outlined and the other cards are dimmed. A row about dies marks those dies on each wafer. Click the row again to clear it.

![The gallery after clicking Split TT: yield higher](images/03/row-on-map.png)

---

<!-- covers: Tests under an item -->

# Tests that differ between groups

An item such as **Split: 6 tests differ** has a line under it, **▸ 6 tests**. Open it to see each test with the group it differs on. Click a test to show its values on the map, with that group's wafers outlined.

---

<!-- _class: split -->
<!-- covers: Finding chart link -->

# Chart

When you want the numbers behind an item, click **Chart** at the end of its second line.

![The Chart link on the first item, outlined](images/03/chart-link.png)

---

<!-- _class: split -->

# The chart, beside the map

The chart takes the panel's place, so the map stays in view. **‹ Back to summary** returns to the list. **Open in Insights ▸** goes to the same chart in Insights. *(Insights is covered in lessons 05 and 06.)*

![The chart of yield by split, in the panel](images/03/chart-view.png)

---

<!-- _class: split -->
<!-- covers: More tests -->

# Tests outside limits

This category lists the three tests that lose the most dies. **▸ 9 more tests** opens the rest. Click a test to show its values on the map, with the dies outside its limits marked.

![Tests outside limits, with the line that opens the rest outlined](images/03/tests-more.png)

---

# Losses and signals

Each item is one of two kinds, and they call for different questions.

- A **loss** costs dies: a weak region, a low wafer, a failing test. Ask where the dies went.
- A **signal** moves values or compares groups, such as a split shift. A shift in a test will not show in yield, but it may still matter.

Impact is measured the same way for both kinds. A loss is judged by the dies it costs. A signal is judged by the dies it moves and by how far, so a small shift across half the lot is not marked High.

---

# The report

**Summary report**, under the yield at the top of the panel, opens the report. It lists the same categories, and its **Findings** table lists every finding tsmap made.

The wafers of the sample lot form two groups that were tested differently, so its report has one section for each. Each section holds only that group's wafers.

![The Summary report](images/03/full-report.png)

---

<!-- _class: split -->
# A lot with little to report

A lot with little to report is a result too. When no region, bin or wafer costs about a yield point, the panel says so and lists what it compared, so you know it looked. Here one small item remains: a shift on one wafer. This is [`HY-LOT-04`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-hy-lot.zip&dataFormat=zip).

![The Summary panel for HY-LOT-04](images/03/nothing-stands-out.png)

---

<!-- covers: tsmap guide › Test-value findings -->

# Bigger lots
Checks on test values, such as a region reading high, take longer, so they run on their own only for small loads. On a larger one the panel says so under the yield, and **Analyse** adds them for every wafer.

More in the [user guide](../user-guide.md#test-value-findings)

---

<!-- _class: divider -->

# Findings and patterns

---

# What a finding is

A **finding** is one result of tsmap's checks: for example, ring 4 has a lower pass rate than the rest of the wafer. Most items rest on several findings. The item says what they add up to; the findings are the evidence.

---
<!-- covers: wmap guide › Finding types -->

# What tsmap looks for

tsmap compares each part of the lot with the rest, and checks the failing dies for shapes it recognises.

- **Regions**: rings, quadrants, finer sectors, and test sites that yield or read differently
- **Clusters** of failing dies, and **edge arcs** at the rim
- **Spatial patterns** such as a donut, scratch or centre spot
- **Reticle positions**, once a reticle is set (lesson 11)

---

<!-- _class: split -->

# An edge ring

In [`EDGE-LOT-01`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-edge-ring-lot.zip&dataFormat=zip) the outer ring loses dies on every wafer. **Patterns on the wafer** is the High category. Open it: its item names the ring and the dies it costs.

![The Summary panel for EDGE-LOT-01](images/03/edge-top-item.png)

---

<!-- _class: split -->
<!-- covers: Findings under an item -->

# The findings under an item

An item that rests on findings has a line under it, such as **▸ 11 findings**. Click it to see them.

![The edge-ring item with its findings closed](images/03/evidence-closed.png)

---

<!-- _class: split -->
# One problem, many findings

The opened list shows each finding with its strength. Here the edge ring is seen by the ring, by the sectors and by each bin. You read one item instead of a dozen separate findings. Click a finding to show its dies on the map.

![The same item with its findings open](images/03/evidence-open.png)

---

<!-- _class: split -->
<!-- covers: wmap guide › Why some findings name two bins -->

# One group, two bins

"Hard bin and soft bin 3 (same dies)" is one group of dies counted in both bin types. It is one problem, not two. A finding about the pass bin is folded into the yield finding for the same reason.

![A finding that names hard bin 3 and soft bin 30 over the same dies](images/03/same-dies.png)

---

# Nothing strong is hidden

Every finding of strength High or Medium is in the list, as an item or under one. A small defect can still matter, so tsmap lists it even when it costs less than one yield point.

Findings of low strength that belong to no item are counted in a last row, **Low strength**. Click it to open them. The full report lists them too.

---

<!-- _class: split -->

# A cluster at the centre

In `CLUST-LOT-03` (in the repository's `sample_data` folder) a small group of dies fails near the centre of every wafer, in a different place on each. **Patterns on the wafer** holds it as one item: the centre ring's pass rate.

![The Summary panel for CLUST-LOT-03](images/03/cluster-top-item.png)

---

# A defect on one wafer

In a lot, a defect on only one wafer is not a lot finding, because a lot finding needs two wafers. tsmap lists it under **Wafers**, named by its wafer, such as **W08: Cluster at (-4, 0)** in the picture before this slide. Click it to open that wafer.

---

<!-- _class: split -->

# A shift with no defect

Not every item is a pattern of failing dies. In [`PARAM-LOT-02`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-dense-lot.zip&dataFormat=zip) the first item in **Tests outside limits** is a test: many dies cross the high limit of `Iddq`, and the findings under it show that it is higher toward the edge.

![The Summary panel for PARAM-LOT-02](images/03/param-top-item.png)

---

<!-- _class: divider -->

# The tables

---

<!-- _class: split -->

# Six table rows

Under the categories, each table is one row with the figure worth seeing first: the two lowest wafers, the lowest ring, the largest fail bins. Click a row and its table takes the panel's place. **‹ Back to summary** returns to the list.

![The table rows under the categories](images/03/reference-rows.png)

---

<!-- _class: side -->

# Wafer yield

Wafer yield lists every wafer with its yield, lowest first, so the weakest come first. Click a column heading to sort by it, and again to reverse. Click a wafer to outline its card on the map. **Open** opens the wafer.

![The Wafer yield table](images/03/wafer-yield.png)

---

# Which yield?

The panel's **Yield 66.2%** is the mean of the 25 wafers' own yields, each wafer counting once. A pooled yield counts every die once, so big wafers weigh more. The line under the figure says which. Check it before you compare the figure with one from somewhere else.

---

<!-- _class: split -->

# Bins

Bins shows where the lost dies went. Each bar is a share of all the dies, in the bin's own colour: pass bins first, then failing bins from the most dies to the fewest. Hard bins and soft bins each have a table. Click a bin to show its dies on the map.

![The Bins tables](images/03/bin-breakdown.png)

---

<!-- _class: split -->

# Regions

Regions shows the yield of each ring, from the centre out, and of each quadrant. Edge roll-off is the most common pattern on real wafers, so look at the last ring first. Click a ring or a quadrant to show its dies on the map.

![The Regions tables for the sample lot](images/03/ring-yield.png)

---

<!-- _class: split -->

# Parametric tests

Parametric tests has one row per measured test: **Dies outside limits**, as a bar and a count, and its yield against them. **Full table ▸** opens **Data tables**, which holds each test's mean, spread and limits.

![The Parametric tests table](images/03/test-values.png)

---

<!-- _class: split -->

# Functional tests

Functional tests gives the failing dies and the pass rate for each pass or fail test. Click a test to show the dies that fail it.

![The Functional tests table](images/03/functional-tests.png)

---

<!-- covers: Summary report -->

# Summary report

**Summary report** <span class="badge" role="img" aria-label="callout 1">1</span> opens a printable report: the categories, bins, regions and the full per-test table. Save it as a PDF from the print dialog.

![The Summary report and Data tables buttons, outlined](images/03/report-buttons.png)

---

<!-- covers: Data tables -->

# Data tables

**Data tables** <span class="badge" role="img" aria-label="callout 2">2</span>, beside it, opens the same tables as the **Data** tab in Insights (lesson 06): statistics, every die, and one row per wafer, each with **Copy** and **Export CSV**. Insights does not need to be on.

![The Data tables dialog](images/03/data-tables.png)

---

<!-- _class: lab -->

# Try it yourself

1. In the [web app](https://wafertools.github.io/tsmap/app/), **Load sample data**
2. Read the first item in **Groups of wafers**: which split yields most, and by how many points?
3. Click that row: how many cards are outlined?
4. Open **Patterns on the wafer**: on how many wafers is the **Edge-local pattern** seen?
5. Click **Wafer yield**: which wafer is lowest?
6. Open **Data tables** and look at the **Wafers** table

---

<!-- _class: answers -->

# Check your results

2. **TT**: its wafers yield 33.8 points more than the other wafers.
3. **10** cards, the TT wafers. The other 15 are dimmed.
4. **7 of 25** wafers: the row says so, and clicking it outlines those wafers and marks the dies.
5. **W10 · FF** is lowest, at 23.5% yield. W11 · SS is next, at 33.5%.

---

# Recap

- **What stands out** lists what tsmap found, in five categories.
- A category has an **Importance**. An item has an **Impact**, and a **Strength** when that is Medium or Low.
- **▸ N findings** opens the findings an item holds. Every row shows on the map.
- The tables and reports carry the numbers behind it.

In a new lot, read the yield and the High categories first.

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#6-summary-panel)

---

<!-- _class: next -->
<!-- _paginate: false -->

# Next lesson

[04 · The lot view →](04-the-lot-view.md)

Stack a lot into one map, select the same dies on every wafer, name splits, and name and judge bins.
