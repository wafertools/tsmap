---
marp: true
theme: tsmap
paginate: true
title: "03 · Findings"
description: The Summary panel read top to bottom on the sample lot, Worth a look, its tables and the reports.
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

- Read the Summary panel from the top: the yield, where the dies go, the failing tests and the test sites
- Read **Worth a look**, the list of what tsmap found, and each item's **importance**
- Show any row on the map, and open an item's chart
- Use the tables behind the headings, and the reports

---

<!-- _class: divider -->

# The lot at a glance

---

<!-- _class: split -->
<!-- covers: wmap guide › Summary panel -->

# The Summary panel

This is the best place to start. The panel docks beside the maps and describes the whole lot you are looking at, so you can see what stands out before you open a single wafer. Applying a **Filter…** narrows it to the dies that are kept.

![The Summary panel for the sample lot](images/03/summary-panel.png)

---

<!-- _class: split -->

# Open and close it

<span class="badge" role="img" aria-label="callout 1">1</span> **Summary** opens and closes the panel. The panel has no close button of its own.

![The Summary button in the row above the maps](images/03/summary-button.png)

---

<!-- _class: split -->

# Top to bottom

The panel reads in the order you would check a lot. First the yield and the wafers, then where the dies go, the failing tests and the test sites. **Worth a look** comes next, and **Lot details** ends the panel.

![The top of the panel, from the title to the test sites](images/03/panel-top.png)

---

<!-- _class: split -->
<!-- covers: Wafer below the mean; All wafers ▸ -->

# The yield and the wafers

Under the yield is a strip with a bar for each wafer's yield. The wafers more than a point under the mean are named under it, the lowest first; click a name to outline that wafer's card. **All wafers ▸** opens the table of every wafer.

![The strip of wafers, with All wafers outlined](images/03/wafer-strip.png)

---

# Which yield?

The panel's **Yield 66.2%** counts every die once: the passing dies over the tested dies of all 25 wafers. A mean of the wafers' own yields counts each wafer once instead, so the two differ when wafers have different numbers of dies. The line under the figure gives the lowest and highest wafer's yield. Check which yield you have before you compare it with a figure from somewhere else.

---

<!-- _class: split -->
<!-- covers: Where the dies go: the full table; Failing tests: the full table; Summary › bin row; Summary › test row; More tests -->

# Where the dies go, and why

<span class="badge" role="img" aria-label="callout 1">1</span> **Where the dies go** lists the fail bins, the largest first. <span class="badge" role="img" aria-label="callout 2">2</span> **Failing tests** lists the five tests that fail the most dies. Click a bin or a test to show its dies on the map. Click a heading to open its full table.

![Where the dies go and Failing tests, their headings numbered](images/03/glance-bins-tests.png)

---

<!-- _class: split -->
<!-- covers: Summary › site row -->

# Test sites

When the lot was tested on several sites, **Test sites** gives each site's yield. A site that tsmap found to fail more is marked, with one sentence on what it fails.

![The test sites of the sample lot, site 3 marked](images/03/test-sites.png)

---

<!-- _class: divider -->

# Worth a look

---

<!-- _class: split -->
<!-- covers: all in Insights ▸ -->

# What tsmap found

**Worth a look** lists what tsmap found that costs dies or forms a shape on the wafer. The item that costs the most is first. **all in Insights ▸** opens the same items in Insights, next to their charts.

![The first rows of Worth a look for the sample lot](images/03/worth.png)

---

<!-- _class: split -->

# Reading a row

Each row starts with its importance, as a dot and a word. <span class="badge" role="img" aria-label="callout 1">1</span> Then come a few words and what the item costs: about how many dies, or for a shape, the shape. <span class="badge" role="img" aria-label="callout 2">2</span> **Chart** opens the item's chart.

![One row of Worth a look, numbered](images/03/worth-row.png)

---

# Importance

Importance is how much of the lot an item affects. It is **High**, **Medium** or **Low**.

- An item that costs dies is Medium from 1.5% of all the dies, and High from 4%.
- A small area that causes most of a good lot's loss is High too.
- One wafer far below the others is at least Medium: its yield is 10 points or more under the middle wafer's, and that is more than chance gives.
- An item that moves test values, but costs no dies, is judged by how many dies it moves and by how far.

---

<!-- covers: ▸ * more, all Low -->

# Rows of Low importance

The rows of Low importance are folded under one line, such as **▸ 3 more, all Low**. Click it to open them. The rows above it are the ones to read first.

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

<!-- _class: split -->
<!-- covers: Finding chart link; wmap guide › Charting dies and wafers -->

# The chart of an item

To see the numbers behind an item, click **Chart**. A window opens over the map with the item's sentence, its cost and strength, and its chart. **Show on map** shows the item on the map. **Open in Insights** opens the same chart there. *(Lessons 05 and 06 cover Insights.)*

![The chart window for Split TT: yield higher](images/03/chart-view.png)

---

<!-- _class: split -->
<!-- covers: Tests under an item -->

# Tests that differ between groups

An item such as **Split: 20 tests differ** has a line under it, **▸ 20 tests**. Open it to see each test with the group it differs on. Click a test to show its values on the map, with that group's wafers outlined.

![The Split item with its line of tests outlined](images/03/tests-more.png)

---

# Losses and signals

Each item is one of two kinds, and they call for different questions.

- A **loss** costs dies: a weak region, a low wafer, a test site that fails more. Ask where the dies went.
- A **signal** moves values or compares groups, such as a split shift. A shift in a test will not show in yield, but it may still matter.

Counts of dies outside a test's limits are not listed here. They are in the **Failing tests** table and in the report.

---

<!-- covers: Lot details -->

# Lot details

**Lot details** ends the panel. It lists the fields that every wafer shares, such as the program and the tester. Under **What was compared** it lists every comparison tsmap made, including the ones that found nothing, so you know what it looked at.

---

# The report

**Summary report**, in the **Reports** menu of the top row, opens the report. It follows the panel: the summary, Worth a look, then the tables. Its **Findings** table lists every finding tsmap made.

The wafers of the sample lot form two groups that were tested differently, so its report has one section for each. Each section holds only that group's wafers.

![The Summary report](images/03/full-report.png)

---

<!-- _class: split -->
# A lot with little to report

A lot with little to report is a result too. When nothing costs about a yield point, the panel says so, and **Lot details** lists what it compared, so you know it looked. This is [`HY-LOT-04`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-hy-lot.zip&dataFormat=zip).

![The Summary panel for HY-LOT-04](images/03/nothing-stands-out.png)

---

<!-- covers: tsmap guide › Test-value findings -->

# Bigger lots

Checks on test values, such as a region reading high, take longer, so they run on their own only for small loads. On a larger one the panel says so in **Worth a look**, and **Analyse** adds them for every wafer.

More in the [user guide](../user-guide.md#test-value-findings)

---

<!-- _class: divider -->

# Findings and patterns

---

# What a finding is

A **finding** is one result of tsmap's checks: for example, ring 4 has a lower pass rate than the rest of the wafer. Most items rest on several findings. The item says what they add up to; the findings are the evidence.

---
<!-- covers: wmap guide › Findings; wmap guide › Finding types -->

# What tsmap looks for

tsmap compares each part of the lot with the rest, and checks the failing dies for shapes it recognises.

- **Regions**: rings, quadrants, finer sectors, and test sites that yield or read differently
- **Clusters** of failing dies, and **edge arcs** at the rim
- **Spatial patterns** such as a donut, scratch or centre spot
- **Reticle positions**, once a reticle is set (lesson 11)

---

<!-- _class: split -->

# An edge ring

In [`EDGE-LOT-01`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-edge-ring-lot.zip&dataFormat=zip) the outer ring loses dies on every wafer. The first row of **Worth a look** names the ring and the dies it costs.

![Worth a look for EDGE-LOT-01](images/03/edge-top-item.png)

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

Every finding of strength High or Medium is in the list, as an item or under one. A shape on the wafer can still matter when it is small, so tsmap lists it whatever it costs.

The report's **Findings** table lists every finding, the weak ones too.

---

<!-- _class: split -->

# A cluster at the centre

In `CLUST-LOT-03` (in the repository's `sample_data` folder) a small group of dies fails near the centre of every wafer, in a different place on each. **Worth a look** holds it as one item: the centre ring's pass rate.

![Worth a look for CLUST-LOT-03](images/03/cluster-top-item.png)

---

<!-- _class: split -->

# A defect on one wafer

A defect on only one wafer is not a lot finding, because a lot finding needs at least two wafers. tsmap lists it in **Worth a look** by its wafer. In `CLUST-LOT-03`, open **▸ 3 more** to see **W08: Cluster at (-4, 0)**. Click it to open that wafer.

![The rows under 3 more, with the cluster on W08](images/03/one-wafer-defect.png)

---

<!-- _class: split -->

# A shift with no defect

Not every problem is a pattern of failing dies. In [`PARAM-LOT-02`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-dense-lot.zip&dataFormat=zip) many dies cross the high limit of `Iddq`: it leads **Failing tests**, and **Worth a look** holds the loss as one item, the edge ring's pass rate, with its findings behind it.

![Failing tests and Worth a look for PARAM-LOT-02](images/03/param-top-item.png)

---

<!-- _class: divider -->

# The tables

---

<!-- _class: side -->

# All wafers

**All wafers ▸** lists every wafer with its yield, lowest first, so the weakest come first. Click a column heading to sort by it, and again to reverse. **‹ Back to summary** returns to the panel. Click a wafer to outline its card on the map. **Open** opens the wafer.

![The All wafers table](images/03/wafer-yield.png)

---

<!-- _class: split -->

# Where the dies go: the table

The heading **Where the dies go ▸** opens every bin. Each bar is a share of all the dies, in the bin's own colour: pass bins first, then failing bins from the most dies to the fewest. Hard bins and soft bins each have a table.

![The bin tables](images/03/bin-breakdown.png)

---

<!-- _class: split -->

# Failing tests: the table

The heading **Failing tests ▸** opens every test that fails dies, parametric and functional together. Each row gives the failing dies, as a bar and a count, and the test's yield. A test's mean, spread and limits are in **Data tables**.

![The Failing tests table](images/03/test-values.png)

---

<!-- covers: On the wafer: the full table; Summary › ring row -->

# On a single wafer

When you open one wafer, its panel adds **On the wafer**: the yield of each ring, from the centre out. Its table also gives each quadrant. Edge roll-off is the most common pattern on real wafers, so look at the last ring first.

---

<!-- covers: Reports; Reports › Summary report; Full report, with every finding ▸ -->

# Summary report

**Reports ▾** holds what you can take away from the whole lot. <span class="badge" role="img" aria-label="callout 1">1</span> **Summary report** opens a printable report: Worth a look, the bins, the regions and the full per-test table. Save it as a PDF from the print dialog.

![The Reports menu, with Summary report and Data tables outlined](images/03/report-buttons.png)

---

<!-- covers: Reports › Data tables -->

# Data tables

<span class="badge" role="img" aria-label="callout 2">2</span> **Data tables**, in the same menu, opens the same tables as the **Data** tab in Insights (lesson 06): statistics, every die, and one row per wafer, each with **Copy** and **Export CSV**. Insights does not need to be on.

![The Data tables dialog](images/03/data-tables.png)

---

<!-- _class: lab -->

# Try it yourself

1. In the [web app](https://wafertools.github.io/tsmap/app/), **Load sample data ▾ → Process corner lot**
2. Read the first row of **Worth a look**: which split yields most, and by how many points?
3. Click that row: how many cards are outlined?
4. Find the **Near-full pattern** row: on how many wafers is it seen?
5. Click **All wafers ▸**: which wafer is lowest?
6. Open **Data tables** and look at the **Wafers** table

---

<!-- _class: answers -->

# Check your results

2. **TT**: its wafers yield 33.8 points more than the other wafers.
3. **10** cards, the TT wafers. The other 15 are dimmed.
4. **3 of 25** wafers: the row says so, and clicking it outlines those wafers and marks the dies.
5. **W10 · FF** is lowest, at 23.5% yield. W11 · SS is next, at 33.5%.

---

# Recap

- The Summary panel reads top to bottom: the yield, where the dies go, the failing tests, the test sites.
- **Worth a look** lists what tsmap found, the costliest first, each row with its importance.
- **Chart** opens an item's chart; **▸ N findings** opens the findings it holds. Every row shows on the map.
- The tables and reports carry the numbers behind it.

In a new lot, read the yield and the High rows of Worth a look first.

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#6-summary-panel)

---

<!-- _class: next -->
<!-- _paginate: false -->

# Next lesson

[04 · The lot view →](04-the-lot-view.md)

Stack a lot into one map, select the same dies on every wafer, name splits, and name and judge bins.
