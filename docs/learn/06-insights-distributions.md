---
marp: true
theme: tsmap
paginate: true
title: "06 · Insights: distributions and data"
description: "Distributions and capability, comparing groups of wafers, the wafer-to-wafer trend and the data tables behind every chart."
teaser: "How values spread, how groups compare, and the tables behind every chart."
footer: "Learn tsmap · 06 Insights: distributions and data"
---

<!-- _class: title -->
<!-- _paginate: false -->

# Insights: distributions and data

## Lesson 06

Learn tsmap

---

# In this lesson

Yield tells you how many dies passed. The measurements behind it tell you how close to their limits the dies were. This lesson shows how test values spread, how groups of wafers compare, and where to find the numbers behind every chart.

- Read how values spread, and where tests sit against their limits
- Compare groups of wafers and see where on the wafer they differ
- Export the numbers behind every chart

---

<!-- _class: divider -->

# Distributions

---

<!-- covers: Distributions; Capability, Ppk and the goal plot; chart › Test value distribution; chart › Value histogram; Test by test; All tests -->

# The Distributions tab

This tab is about how values spread. It answers "are my tests healthy, or close to failing?" It is in two parts, with a button for each in the row with the tabs. **Test by test** comes first and shows one test in several charts. **All tests** follows, with every test on one chart.

![The Distributions tab](images/06/distributions.png)

---

# Which test it opens on

When you open Distributions, **Test by test** shows the test the analysis points at: the test of the costliest item in Worth a look, or else the test with the lowest Ppk. In the sample lot that is **Fmax @ 0.65V**. You can pick any other test from the **Test** menu.

---

<!-- _class: split -->
<!-- covers: chart › Tests by wafer; Heatmaps and the difference map; Rescaling values; wmap guide › Heatmaps and the difference map; wmap guide › Rescaling values -->

# Tests by wafer

Which wafers behave differently from the rest? Under **All tests**, **Tests by wafer** picks the tests whose wafers differ most and draws them as a grid. Each row is a test and each column is a wafer.

![The Tests by wafer grid, twelve tests by twenty-five wafers](images/06/tests-by-wafer.png)

---

# Reading the colours of the grid

The colour of a cell shows how far that wafer's mean is from the mean of all the wafers: pink is below, green is above, and a pale cell is close to average. Another choice in **Colours** draws them in other colours; the scale above the grid shows which is which.

---

# Reading the grid in z-scores

Each cell needs a common scale, so that millivolts and megahertz can sit side by side.

- Each test is rescaled on its own, so tests in different units share one colour scale
- The value of a cell is a [**z-score**](https://wafertools.github.io/tsmap/learn/glossary/#z-score): how many standard deviations the wafer's mean is from the mean of all wafers
- A column that is dark in several rows is a wafer that moved several tests together

---

<!-- _class: split -->
<!-- covers: chart › Process capability; glossary › Process capability (Cp / Cpk / Pp / Ppk) -->

# Process capability

How much room does each test have before it fails? Each test is rescaled against its own limits: the low limit becomes 0 and the high limit becomes 1. That puts tests in different units on one scale, so you can compare their margins directly.

![The Process capability card](images/06/capability.png)

---

<!-- covers: wmap guide › Capability, Ppk and the goal plot -->

# Reading the colours

Each test is a box showing where its values sit between the limits.

- A box centred between 0 and 1, whiskers inside, has room; one against 0 or 1 does not
- Lowest [**Ppk**](https://wafertools.github.io/tsmap/learn/glossary/#ppk) first: 1.33 or more is capable, under 1.0 poor
- Ppk is the gap from the mean to the nearest limit, in units of 3σ

---

<!-- _class: split -->

# Tests with no limits

A test with no limits still appears, drawn muted and dashed on its own range, with no Ppk. A test with only one limit has a Ppk, measured to that limit. Tests with no limits come last, in test number order, because with no limit to be near, no test ranks above another.

![SWEEP-LOT-06 capability chart: tests without limits drawn muted and dashed](images/06/no-limits.png)

---

<!-- _class: split -->
<!-- covers: Test; Test menu › (one per test) -->

# One test for every card

Under the heading **Test by test** there is one **Test** menu. Changing it changes the box plot, the histogram, the trend and the scatter together, so every card is about the same test and you can read them as one story.

![The Test menu in the Test by test row, listing every test](images/06/test-menu.png)

---

<!-- _class: split -->

# Pin the tests you use

A lot can have hundreds of tests. Click the **☆** at the end of a row in any test menu, or press **P** on the focused row, to pin that test. Pinned tests are listed first, under **Pinned**, in every test menu in Insights, and tsmap remembers them for the next lot.

![The Test menu with ioff_nA pinned at the top, under Pinned](images/06/test-menu-pinned.png)

---

# Other ways to change the test

Clicking a test in the capability chart does the same. A card shows a Test menu of its own only while you have expanded it.

---

<!-- covers: Axis includes limits; Clip outliers; Log scale -->

# Axis controls

<span class="badge" role="img" aria-label="callout 1">1</span> **Axis includes limits** widens the axis to the limits. <span class="badge" role="img" aria-label="callout 2">2</span> **Clip outliers** narrows it to the bulk of the data. <span class="badge" role="img" aria-label="callout 3">3</span> **Log scale**, on the box plot only, uses a log axis once every value is positive.

![The box plot's three axis controls, outlined](images/06/box-controls.png)

---

# Clipping changes only the axis

Clipping does not remove data. The chart states how many values fall outside the axis, and every statistic still includes them.

![The box plot with Clip outliers on](images/06/box-clipped.png)

---

<!-- _class: split -->

# Which limits are drawn

When a test has both kinds, a **Limits** choice appears on the box plot, histogram, trend and scatter: **Test + spec** (the default), **Test limits**, **Spec limits** or **None**. A limit off the edge of the axis is marked with an arrow.

![The box plot with its Limits choice outlined](images/06/limits-choice.png)

---

<!-- _class: split -->
<!-- _class: split -->
<!-- covers: chart › Test value by site -->

# Test value by site

When the dies were tested on two sites or more, **Test value by site** draws a box for each site, for the same test. A site whose box sits apart from the others points at that site's hardware, not at the wafers.

![Test value by site: a box per test site](images/06/by-site.png)

---

<!-- _class: split -->
<!-- covers: chart › Probability plot of a test; wmap guide › The cumulative probability plot; Site chip -->

# Probability plot of a test

**Probability plot of a test** draws each die at the share of dies at or below its value, on a scale where a normal distribution falls on a straight line. There is a line for each site, or for each group with Group by on. A bend or a step in a line shows a second population.

![The probability plot, one line per site](images/06/probability-plot.png)

---

<!-- covers: Wafer; Wafer menu › (one per wafer) -->

# One wafer or all

The histogram has a **Wafer** menu: all wafers together, or one wafer. Type to filter the list.

![The Wafer menu on the value histogram](images/06/wafer-menu.png)

---

<!-- covers: Bands on a line; chart › Test value by wafer order; wmap guide › Bands on a line -->

# Test value by wafer order

Is the process drifting from wafer to wafer? **Test value by wafer order** shows each wafer's mean in wafer order, with a band of ±1 standard deviation. Its axis names the wafers. There is no sort, because a drift only shows in sequence.

![Test value by wafer order for ioff_nA](images/06/trend.png)

---

<!-- _class: split -->
<!-- covers: Trend; Control chart; wmap guide › Control charts -->

# Trend or control chart

**Control chart** shows the same wafers against control limits, with the points that break a rule marked.

![The control chart view of Test value by wafer order](images/06/trend-control.png)

---

# Which view to use

The two views answer different questions. The trend shows how the dies within each wafer spread. The control chart shows whether a wafer's mean stands out from the others, and it needs at least three wafers.

---

<!-- _class: split -->

# The histogram when grouped

With Group by on, each group's bars are a share of its own dies, so groups of different sizes compare by shape rather than by size. **Counts** shows the number of dies instead.

![The value histogram with one series per split, as shares](images/06/histogram-share.png)

---

<!-- _class: split -->

# The probability plot when grouped

With Group by on, **Probability plot of a test** draws one line for each split. A split whose line is further right has higher values, and a steeper line is a tighter spread.

![The probability plot, one line per split](images/06/histogram-cumulative.png)

---

<!-- _class: split -->

# The box plot when grouped

With Group by on, the box plot also offers **Split, then wafer**: each split's wafers sit inside it, coloured by split, so you see the spread between splits and within each.

![The box plot with each split's wafers inside it](images/06/box-nested.png)

---

<!-- _class: split -->
<!-- covers: By wafer; By radius -->

# By wafer or by radius

The box plot can show one box for each wafer (**By wafer**) or one for each ring, from the centre of the wafer out to the edge (**By radius**). By radius is the one to use when you suspect a value changes with distance from the centre: the boxes then step up or down from Ring 1 to Ring 4.

![The box plot drawn by radius, with By radius outlined](images/06/box-by-radius.png)



---

<!-- covers: wmap guide › Why wafers are counted, not dies; wmap guide › The statistics, explained -->

# Why each wafer counts once

Comparing groups raises a fair question: why not use every die? Because the dies are not independent.

- Dies on one wafer went through the same processing, so they are not independent
- Counted die by die, thousands of dies make a tiny difference between two wafers look certain
- So a comparison of groups takes each wafer's mean as one value: n is wafers

---

<!-- covers: wmap guide › Comparing groups of wafers; chart › Comparison by group; glossary › Welch test, Kruskal–Wallis and q-value -->

# Comparing groups

With Group by on, the cards that compare the groups follow under a heading of their own. Their table gives you three things to read.

- [**Welch p**](https://wafertools.github.io/tsmap/learn/glossary/#welch-p), [**Rank p**](https://wafertools.github.io/tsmap/learn/glossary/#rank-p): how likely a difference this large is by chance
- [**q**](https://wafertools.github.io/tsmap/learn/glossary/#q) corrects p for many tests: read q
- **Largest shift** is the size; **Control** compares each group with one

![The Comparison by split table](images/06/comparing-groups.png)

---

<!-- _class: split -->

# Tests by group

With Group by on, **Tests by wafer** becomes **Tests by split**: one column for each group instead of each wafer, in z-scores again. A group that is strongly coloured across several rows differs on several tests at once, which suggests one cause.

![Tests by split, six tests by five splits](images/06/tests-by-split.png)

---

<!-- _class: split -->

# Group by temperature

Grouped by **Temperature**, the card compares the six wafers tested at 85 °C with the nineteen at 25 °C. At 85 °C leakage (`ioff_nA`) is high, while the thresholds and both `idsat_n_uA` and `fmax_MHz` are lower.

![Tests by temperature: the 85 group against the 25 group](images/06/tests-by-temperature.png)

---

# Other fields

Tester, program revision and burn-in time each pick out a different set of wafers. Group by each in turn to see which tests it moves.

---

<!-- covers: chart › Difference map -->

# Where on the wafer

Once you know two groups differ, the next question is where. The difference map shows where on the wafer two groups differ, not whether the difference is significant. Use the comparison table for that.

![The difference map: FF minus FS on ioff_nA](images/06/difference-map.png)

---

<!-- _class: divider -->

# The numbers behind it

---

<!-- covers: Data tab; wmap guide › Data tables; tsmap guide › Tables and exports -->

# The Data tab

Every chart is drawn from numbers, and you can have them. **Data**, the tab after Correlation, holds every number behind the charts as tables. The foot of the Overview links to it too.

![The link to the Data tab at the foot of the Overview, outlined](images/06/data-tab-link.png)

---

<!-- covers: Data; Statistics; chart › Statistics table -->

# Statistics

The **Data** tab holds the same numbers as tables, in three sub-tabs: Statistics, Wafers and Dies. Statistics has two tables, test values and functional tests. <span class="badge" role="img" aria-label="callout 1">1</span> **Export CSV** and **Copy** ask which table you want. **Below lo** and **Above hi** count the dies outside each limit.

![The Statistics table with Export CSV outlined](images/06/data-statistics.png)

---

<!-- _class: split -->
<!-- covers: By; By › Lot; By › Wafer; By › Site; Data › By › (a wafer field) -->

# Statistics by group

**By** compares the statistics across groups. Choose **Wafer**, **Site** or any wafer field, such as the split. You get one table with a row for each test and group, so a site or a split that reads differently is easy to see.

![The By menu on the Statistics table](images/06/data-by.png)

---

# Statistics by site

Here the statistics are **By** site: each test has a row for each of the four test sites. Compare the rows of one test to see whether a site reads high or low.

![The Statistics table by site](images/06/data-by-site.png)

---

<!-- covers: Wafers; chart › Wafers table; * fields are the same on every wafer ▸ -->

# Wafers

The Wafers table has one row per wafer: its fields, die counts, yield, a column for each bin, and the mean of each test. The fields that are the same on every wafer, such as the lot, are not repeated down a column: the link above the table lists them.

![The Wafers table](images/06/data-wafers.png)

---

<!-- covers: Dies; chart › Dies table; Copy; Export CSV; Wide; Long -->

# Dies

The Dies table has one row per die: its wafer and the wafer's fields that put wafers into groups (split, temperature, tester and others), then position, ring, quadrant, site, bins, every test and the PAT verdict. **Copy** puts it on the clipboard and **Export CSV** saves a file; **Wide** has a column per test, **Long** a row per die and test.

![The Dies table](images/06/data-dies.png)

---

<!-- covers: Column filter -->

# Filter a column

Every column heading of the Wafers and Dies tables has a small filter button. A number column opens a **From** and **To** range; either can stay empty. Any other column opens a list of its values, with how often each occurs and a search box. Choose **Apply** to filter, or **Clear** to remove that column's filter.

![The filter for the Site column, with two sites ticked](images/06/data-filter.png)

---

# Filters add up

Filters on different columns all apply, so the table keeps only the rows that meet every one. A filtered column's heading is tinted, and the note above the table says how many rows are left ("412 of 5,000 dies shown") and which filters are on. **Clear filters** removes them all.

A column filter only narrows the table. The maps, the charts and **Filter…** in the toolbar do not change. The **Data tables** window from the Summary panel has the same filters; **Plot columns** is on this **Data** tab only.

---

# Export what you see

While a filter is on, **Rows: Filtered | All** appears beside **Copy** and **Export CSV**. **Filtered** is the default: the file holds only the rows that pass the filters, in the order shown, and its name ends in `-filtered`. **All** saves every row of the table. The note above the table says which you will get.

---

<!-- covers: Plot columns; Plot; Plot tick (one per column) -->

# Plot columns

**Plot columns** draws a chart from the columns of a table. Press it, and a tick box appears under each heading that can be plotted. Tick one or more columns, then press **Plot**.

![Two columns ticked in the Dies table, and the Plot button](images/06/data-plot-columns.png)

---

# Which chart you get

The columns you tick suggest a chart. The plot builder opens on it, so you can change it before you keep it.

- One number: a histogram
- One category, such as a site: a bar of counts
- A number and a category: a box plot, or in the Wafers table a bar of each group's mean
- Two numbers: a scatter plot
- Three or more tests: one box for each test

If the columns do not make a chart, the note says what to change.

---

# The chart keeps your filters

The chart is drawn from the rows left after the column filters. A range on a number, or a list of categories, is saved inside the chart's own filter, so the chart still has it when you keep it. A filter a chart cannot say, such as blank cells kept, is not saved, and the chart's note says "not saved with the chart".

---

<!-- _class: lab -->

# Try it yourself

1. In the [web app](https://wafertools.github.io/tsmap/app/), **Load sample data ▾ → Process corner lot**, then switch to **Insights**
2. On **Distributions**, pick **ioff_nA** and turn on **Clip outliers**
3. On **Data → Dies**, export the table

---

# Recap

- **Distributions** shows how values spread and where tests sit against their limits
- With **Group by** on, the same tab compares groups of wafers
- **Data** holds every number as a table you can export

You can now say how a test behaves and whether groups differ. Next: which tests move together.

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#8-insights-tab)

---

<!-- _class: next -->
<!-- _paginate: false -->

# Next lesson

[07 · Correlation →](07-correlation.md)

Which tests move together.
