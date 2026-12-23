---
marp: true
theme: tsmap
paginate: true
title: "05 · Insights: where yield is lost"
description: "The Overview's sections: yield and bins by wafer, the bin pareto, pass rates, regions, what divides yield, part average testing, and Group by."
teaser: "Which wafers, bins and tests lose yield, and what divides it."
footer: "Learn tsmap · 05 Insights: where yield is lost"
---

<!-- _class: title -->
<!-- _paginate: false -->

# Insights: where yield is lost

## Lesson 05

Learn tsmap

---

# In this lesson

Maps show you where on a wafer dies fail. Charts show you which wafers, bins and tests are responsible. This lesson walks through the charts that answer "where is the yield going?"

- Find which wafers, bins and tests lose yield
- Use the buttons and menus every chart shares
- Compare groups of wafers, such as process splits

---

<!-- _class: divider -->

# Where yield is lost

---

<!-- covers: Insights; Overview; wmap guide › Insights tab -->

# From maps to charts

The **Maps | Insights** switch <span class="badge" role="img" aria-label="callout 1">1</span> swaps the wafer view for charts of the same dies. **Overview** <span class="badge" role="img" aria-label="callout 2">2</span> is the first tab. Its tiles state the population, so you know which dies the charts describe.

![The Maps | Insights switch and the Overview tab, outlined](images/05/switch-and-tabs.png)

---

<!-- covers: Yield; Bins; Tests; Where; Why -->

# The Overview

The Overview is in five sections: **Yield**, **Bins**, **Tests**, **Where** and **Why**. The buttons in the row with the tabs go to each one, and they stay on screen while you scroll. In a narrow window they are on a line of their own. Scroll down: every card is a chart you can click.

![Insights Overview on the sample lot](images/05/insights-overview.png)

---

<!-- _class: split -->

# One sentence first

Each section opens with one sentence. When **Worth a look** (lesson 03) holds an item for the section, the sentence is that item, with its importance. Otherwise it gives the plain figures, such as how much of the loss the largest bin holds.

![The Where section's sentence, outlined](images/05/section-sentence.png)

---

# From the panel to the charts

The Summary panel and the Overview tell the same story. In the panel, **Chart** on a row and **all in Insights ▸** open the Overview at the section that holds the item, so you go straight from a row to its charts.

---

<!-- _class: split -->
<!-- covers: Sort: yield; Sort: wafer; chart › Yield by wafer -->

# Yield by wafer

Start here to see which wafers are weak. Each wafer is one bar, with the median as a line. **Sort: yield** <span class="badge" role="img" aria-label="callout 1">1</span> orders the bars from highest to lowest yield. Click a bar to open that wafer.

![Yield by wafer in wafer order, with Sort: yield outlined](images/05/yield-by-wafer.png)

---

<!-- _class: split -->

# Sorted by yield

With **Sort: yield** on, the bars run from highest yield to lowest, so the weakest wafers are at the right: W10 (FF), then W11 and W18 (both SS). (**All wafers ▸** in the Summary panel, lesson 03, lists them the other way, lowest first.)

![Yield by wafer sorted by yield](images/05/yield-sorted.png)

---

<!-- _class: split -->
<!-- covers: chart › Bins by wafer -->

# Bins by wafer

The Yield section also has **Bins by wafer**. Each wafer is one bar, divided into its bins as a share of its dies, in the bins' own colours. A wafer with a tall band of one fail bin shows which failure made it low.

![Bins by wafer: each wafer's dies by bin](images/05/bins-by-wafer.png)

---

<!-- _class: split -->
<!-- covers: Hard bins; Soft bins; chart › Bin pareto -->

# Bin pareto

The bin pareto, in the Bins section, shows where the lost dies went. A pareto chart is one bar per bin, largest first, with the running share of all dies as a line. The biggest bars are the ones to chase first. **Hard bins** or **Soft bins** switches the bin type. Click a bar to chart or tabulate its dies.

![The hard bin pareto, with Soft bins outlined](images/05/bin-pareto.png)

---

<!-- _class: split -->

# Soft bins

Soft bins (lesson 00) are numbered separately from hard bins, so the two charts can differ; in the sample lot they happen to match.

![The soft bin pareto](images/05/bin-pareto-soft.png)

---

# Tests behind each bin

Beside the pareto, **Tests behind each bin** is a table of the fail bins against the tests. Each cell counts the dies in that bin that fail that test, so you can see which test puts dies in which bin. A die that fails several tests counts under each. Click a count for its dies.

A lot with no limits or pass/fail results has no failing tests to count. Its **Tests** section compares the test values of each fail bin with those of the passing dies instead.

---

<!-- _class: split -->
<!-- covers: Test limits; Tester flag; Functional; chart › Pass rate by test -->

# Pass rate by test

In the Tests section, this chart shows the share of judged dies that pass each test, lowest first, so the tests that cost you most are at the top. The three buttons choose how a die is judged. Above it, **Parametric tests outside limits** counts each test's dies below and above its limits.

![The pass rate card with its three judging buttons outlined](images/05/pass-rate.png)

---

<!-- _class: split -->

# Tester flag

**Test limits** judges the measured value against the limits. **Tester flag** uses the pass or fail the tester recorded. When the two disagree the card counts the dies judged differently: 215 in the sample lot. A large count is worth raising with whoever owns the test program.

![Pass rate by tester flag](images/05/pass-rate-flag.png)

---

<!-- _class: split -->

# Functional tests

**Functional** covers tests that only pass or fail, such as a scan chain.

![Pass rate of the functional tests](images/05/pass-rate-functional.png)

---

<!-- _class: split -->
<!-- covers: chart › Ring yield by wafer; wmap guide › Heatmaps and the difference map; Heatmap -->

# Ring yield by wafer

Is the loss at the edge on every wafer, or on a few? In the Where section, this grid has a row for each ring and a column for each wafer, coloured by yield. Ring 1 is the centre. **Heatmap | Diagram** <span class="badge" role="img" aria-label="callout 1">1</span> in the card's header chooses how the rings are drawn.

![Ring yield by wafer: rings down the side, wafers across, each cell coloured by yield, with Diagram outlined](images/05/ring-yield-by-wafer.png)

---

# Reading the ring grid

Low yield is drawn in dark red and orange and high yield in pale blue, from 0% to 100%. Look for the shape of the dark red and orange cells.

- A dark red or orange row across every column is a process pattern: that ring loses yield on every wafer
- A dark red or orange cell in one column is one wafer
- Click a cell for the dies in that ring on that wafer

---

<!-- _class: split -->
<!-- covers: Diagram; chart › Ring yield -->

# Ring yield as a diagram

**Diagram** draws the same rings as a wafer, counting every wafer, with each ring labelled with its yield. Use it to see the pattern across the wafer at a glance; use the heatmap to see which wafers it comes from. Click a region for its dies.

![The Ring yield diagram: four rings, each labelled with its yield](images/05/ring-yield.png)

---

<!-- covers: ▸ More charts * -->

# More charts

The other region charts are folded under **▸ More charts**, at the end of the Where section. When an item in the section is about one of them, such as a low quadrant, that chart is shown first instead, so it matches the section's sentence.

---

<!-- _class: split -->
<!-- covers: chart › Quadrant yield by wafer -->

# Quadrant yield by wafer

Quadrant yield by wafer is the same grid as Ring yield by wafer, for the four quadrants. A quadrant that is low on every wafer points at something one-sided in the process; one that is low on a single wafer points at that wafer.

![Quadrant yield by wafer: quadrants down the side, wafers across, each cell coloured by yield](images/05/quadrant-yield-by-wafer.png)

---

<!-- _class: split -->
<!-- covers: chart › Quadrant yield -->

# Quadrant yield as a diagram

With **Diagram** chosen, each quadrant is labelled with its yield, counting every wafer. A quadrant well below the rest shows a one-sided loss. Click a region for its dies.

![The Quadrant yield diagram](images/05/quadrant-yield.png)

---

<!-- _class: split -->
<!-- covers: chart › Yield by site -->

# Yield by site

Many testers probe several dies at once, each through its own numbered **site**. When a lot's dies come from two or more sites, this card shows the yield of each site over every wafer, so you can tell a weak probe site from a weak wafer.

![Yield by site: four sites, each with its yield](images/05/yield-by-site.png)

---

# Reading yield by site

- With three or more sites, the median is drawn as a line to compare each site against
- A site that is low on every wafer points at that site's probe card, not at the wafers

---

<!-- _class: divider -->

# Every chart's buttons

---

<!-- covers: Chart actions; Chart actions › Save as PNG; Chart actions › Save data as CSV; Chart actions › Copy data; Chart actions › Edit as chart; Chart actions › ✓About this chart; wmap guide › A chart's buttons -->

# The ⋯ menu

Every chart has the same ⋯ menu, so once you know it you know them all. **Save as PNG** saves the picture. **Save data as CSV** saves the numbers behind it, and **Copy data** puts them on the clipboard as tab-separated text to paste into a spreadsheet. **Edit as chart** opens the chart as a chart of your own (lesson 10), and **About this chart** adds a line saying what it shows.

![A chart's ⋯ menu: Save as PNG, Save data as CSV, Copy data, Edit as chart and About this chart](images/05/chart-actions.png)

---

# About this chart

When you meet a chart you do not know, turn on **About this chart** in its ⋯ menu. A line then explains what the chart shows and how to read it.

![Yield by wafer with the About this chart line shown](images/05/about-chart.png)

---

<!-- covers: Expand; wmap guide › Exporting a chart; wmap guide › Names of saved files -->

# Expand

The **Expand** button, to the left of the ⋯ button, opens a chart in its own large window. **Save as PNG** there gives a full-size image, headed with its settings and named for the lot and chart.

![Yield by wafer expanded into its own window](images/05/expanded-chart.png)

---

<!-- covers: wmap guide › What a click does -->

# Every mark opens something

Charts are not dead ends. Click a mark to go deeper.

- A wafer's bar, box or point opens that wafer's map
- A bin, a histogram bar or a ring opens the menu of charts and tables for those dies (lesson 08)
- A capability box or a correlation cell moves the other charts to that test

---

<!-- _class: divider -->

# Finding causes

---

<!-- covers: What divides yield; * other measures; +* other measure* differ*; Group by; chart › What divides yield; wmap guide › What divides yield -->

# What divides yield

Yield differs between wafers. The **Why** section checks whether it differs along a line you know about: each wafer field, such as the split or the tester, is compared for yield and the top fail bins (four or more wafers). Each field is one row, for the measure (yield or a fail bin) that differs most clearly: two bars, the worst and the best group's mean, and a sentence giving the gap in points.

![The What divides yield card](images/05/what-divides-yield.png)

---

# Confidence

Each row of What divides yield has a **Confidence** of **High**, **Medium** or **Low**. High means a low [**q**](https://wafertools.github.io/tsmap/learn/glossary/#q): the groups differ by more than noise, so it is where to look, not why. A button under a field opens its other measures.

Fields that change together, such as the tester, node and probe card here, divide the wafers identically. The card shows them as one row, because the wafers cannot tell them apart.

---

# Allowing for another field

Wafers differ in several fields at once, and a strong one can hide another. So each field is read after taking out the strongest other field. A row that says **allowing for Split** shows what is left once the split's effect is removed. Its bars and the gap in points are still the plain difference between the groups.

A field can also rank because it goes with a group that has an effect of its own. In this lot the operator follows the sessions, so its row shows what the sessions did, not what the operator did. Read a row as where to look, not as a cause.

---

<!-- covers: ▸ Part average testing; chart › Part average testing (PAT); glossary › Part average testing (PAT) -->

# Part average testing

Some dies pass every limit and still look wrong, because they sit far from the rest of their wafer. Part average testing (PAT) finds them. At the foot of the Overview, click **▸ Part average testing** to open its card. The card counts these dies per wafer.

![The Part average testing card, left part](images/05/pat-card.png)

---

<!-- covers: Plot mode › PAT verdict; chart › PAT verdict map -->

# Map the verdicts

**Map the verdicts** returns to the maps coloured by PAT verdict: within the limits, outlier or fails its bin or limits. You can also choose **PAT verdict** in the **Plot mode** menu on the map toolbar.

![Wafer maps coloured by PAT verdict: within limits, outlier, fails](images/05/pat-map.png)

---

<!-- covers: wmap guide › Part average testing (PAT); glossary › Robust sigma -->

# How PAT limits are set

- Per wafer and test: the passing dies' median ± 6 [robust sigma](https://wafertools.github.io/tsmap/learn/glossary/#robust-sigma), never wider than the limits
- A wafer needs 30 passing values on a test
- It shows what PAT would flag; screening belongs in the test program

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#1012-part-average-testing-pat)

---

<!-- covers: Group by › None; Group by › Split; Group by › Temperature (2); Group by › Operator (2); Group by › Tester (2); Group by › Node (2); Group by › Probe card (2); Group by › Burn-in time (2); Group by › Program rev (2); glossary › Group by; glossary › Wafer attribute; tsmap guide › Grouping data in the Insights tab -->

# Group by

Group by lets you compare groups of wafers instead of single wafers. When a wafer field varies across the lot, **Group by** offers it. **None** shows each wafer; a field such as **Split (5)** puts the wafers into groups. The number is how many groups the field makes. One wafer has nothing to group, so it has no Group by.

---

<!-- _class: split -->

# Fields to group by

The sample lot was tested in five sessions, so the menu also offers **Temperature**, **Tester**, **Node**, **Probe card**, **Burn-in time**, **Program rev** and **Operator**.

![The Group by menu, offering Split, Temperature, Operator, Tester, Node, Probe card, Burn-in time and Program rev](images/05/group-by-fields.png)

---

# Grouped by Split

Every card now reports per split instead of per wafer. SS is lowest at 43.6%, TT highest at 86.5%, so the process corners account for the differences in yield. Click a split's bar to see its wafers; **Back** returns.

![The Overview grouped by Split](images/05/grouped-overview.png)

---

<!-- _class: split -->

# Wafers inside each split

With Group by on, **Yield by Split** also offers **Split, then wafer**. Every split's wafers sit inside it, so you see the spread between splits and the spread within each at once.

![Yield by Split, each split with its wafers inside it](images/05/yield-nested.png)

---

<!-- _class: split -->

# Bin mix

The bin pareto offers **Bin mix** when grouped: one bar per split, divided into its bins as a share of that split's dies. It shows what each split's loss is made of.

![Bin mix: a bar per split divided into its bins](images/05/bin-mix.png)

---

<!-- _class: split -->

# Pass rate as a grid

When grouped, **Pass rate by test** offers **Grid**: the worst 25 tests down the side and the splits across, each cell coloured by pass rate. A test that fails in one split stands out as one dark red or orange cell. With more than 25 tests the bar view also shows the worst 25; **All tests** shows the rest.

![Pass rate by test as a grid of test by split](images/05/pass-rate-grid.png)

---

# Columns of cards

Beside **Group by** and **Show**, **Columns** sets how many columns of cards every section of Insights uses. **Auto** fits as many as the width holds; a number divides the width that many ways. The keys **1** to **5** do the same, and **0** returns to Auto, as in the gallery (lesson 02). The choice stays while you move between the tabs. The Data tab holds tables, so it has no Columns.

---

<!-- _class: lab -->

# Try it yourself

1. In the [web app](https://wafertools.github.io/tsmap/app/), **Load sample data ▾ → Process corner lot**, then switch to **Insights**
2. **Sort: yield**, then open **Pass rate by test**: which test passes least often?
3. **Group by → Split**: which split has the lowest yield?

---

<!-- _class: answers -->

# Check your results

2. **`ioff_nA`** passes least often, at 91.8%. `vth_p_mV` is close behind at 91.9%.
3. **SS** has the lowest yield, at 43.6%. TT is highest, at 86.5%.

---

# Recap

- **Overview** shows where yield is lost in five sections: Yield, Bins, Tests, Where and Why
- Every chart has a **⋯** menu, and every mark opens something
- **What divides yield** and **Part average testing** point at causes; **Group by** compares groups

You now know where the yield is going. The next lesson looks at how test values behave, and at the tables behind every chart.

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#8-insights-tab)

---

<!-- _class: next -->
<!-- _paginate: false -->

# Next lesson

[06 · Insights: distributions and data →](06-insights-distributions.md)

How values spread, how groups compare, and the tables behind every chart.
