---
marp: true
theme: tsmap
paginate: true
title: "10 · Your own charts and sweeps"
description: "The chart editor: build charts, keep them, reuse them on the next lot, and read a run of tests as a sweep curve."
teaser: "Build, keep and reuse your own charts, and read a run of tests as a curve."
footer: Learn tsmap · 10 Your own charts and sweeps
---

<!-- _class: title -->
<!-- _paginate: false -->

# Your own charts and sweeps

## Lesson 10

Learn tsmap

---

# In this lesson

The charts in Insights answer the common questions. When yours is different, you can build the chart yourself. This lesson shows how to make a chart, keep it, and use it again on the next lot.

- Build your own charts in the chart editor
- Keep them, export them and reuse them on the next lot
- Read a run of tests as a sweep curve

---

<!-- _class: divider -->

# Charts

---

<!-- covers: My charts; Examples; + New chart; wmap guide › Example charts; tsmap guide › Your own charts; wmap guide › Charts -->

# Examples

The quickest way to start is to look at examples. On the sample lot, the **My charts | Examples** switch shows one or the other, never both. **Examples** draws one chart of each chart type the lot can show, chosen from the lot's own data. Each is marked **Example**, because it is not yet yours. **+ New chart** opens a scatter already set to the lot's first two tests.

![The Examples view: each chart marked Example, with Add to my charts](images/10/examples-view.png)

---

<!-- covers: Add all; Add to my charts; Fit lines, R² and y = x; The cumulative probability plot; Ranges, panels and what-if limits -->

# Keeping examples

**Add to my charts** on one example keeps just that one, and its button then says **In your charts**. **Add all** keeps every example you do not have yet and takes you to **My charts**, with an **Undo** that removes only what it added. Under each chart, the **how to read this** link opens the guide section for that kind of chart.

![My charts after Add all: a scatter with fit lines and a histogram by split](images/10/examples.png)

---

<!-- covers: Edit; Duplicate; Delete -->

# Edit, Duplicate, Delete

Each card has three buttons: **Edit** changes the chart, **Duplicate** copies it so you can try a variation, and **Delete** removes it. Delete can be undone straight afterwards. Changes in the editor are drawn at once and kept as you make them, so there is no save button to forget.

---

<!-- _class: split -->
<!-- covers: Setup; Reset; Cancel; Maximize (F); Close (Esc) -->

# The chart editor

The editor has two pages. **Setup** chooses what the chart shows, and **Customise** how it looks. To go back, **Reset** undoes this visit's changes; **Cancel** undoes and closes; ✕ keeps them.

![The chart editor on a new scatter plot](images/10/plot-editor.png)

---

<!-- covers: Scatter; Histogram; Box; Bar; Line; Probability; Control; Heatmap; Goal; Sweep -->

# Chart types

Pick the type that matches your question. There are ten, and each takes different fields: a histogram takes one set of values, a box or bar takes categories. **Sweep** reads a run of tests as a response curve: choosing it swaps the fields for a series form (see Sweeps, at the end of this lesson), and choosing another type brings the chart's own fields back.

![The Chart type buttons, with the histogram chosen](images/10/chart-types.png)

---

<!-- covers: chart › Scatter plot; chart › Histogram; chart › Box plot; chart › Bar chart; chart › Line chart -->

<!-- _class: plain-table -->

# The everyday five

| Type | Shows |
| --- | --- |
| Scatter | one field against another, a point per die or wafer |
| Histogram | how often each value occurs |
| Box | the spread in each category: middle half, median, extremes |
| Bar | one value or count per category |
| Line | a value in order, such as across wafers |

---

<!-- covers: chart › Probability plot; chart › Control chart; chart › Heatmap; chart › Capability goal plot; glossary › Probability plot; glossary › Western Electric rules; wmap guide › The cumulative probability plot; wmap guide › Control charts; wmap guide › Heatmaps and the difference map -->

<!-- _class: plain-table -->

# Four for closer reading

| Type | Shows |
| --- | --- |
| Probability | each group's values on a scale where a normal spread is a straight line |
| Control | one value per wafer in order, with rule breaks marked |
| Heatmap | a colour for every pair of two categories, such as tests by wafer |
| Goal | each test placed by how off-centre and how wide it sits in its limits |

---

<!-- _class: split -->
<!-- covers: X axis; Y axis; Colour; X axis menu entry; Y axis menu entry; Colour menu entry; Chart editor wafer row -->

# X, Y and Colour

These three choose the data. The Setup page keeps them in order: **Data** (X and Y), then **Split and colour**. Each opens a list of fields. Colour separates the data into groups, each with its own button above the chart.

![The Colour list on a scatter plot](images/10/colour-menu.png)

---

# The fields you can choose

The lists hold every field the data has:

- any test
- a die's position, ring, bin, pass or fail, or site
- a wafer's yield, its passing or failing dies, or a wafer field such as split

**Passing dies** and **Failing dies** are counted by each wafer's own pass bins, and a bar adds its wafers up. So a bar of failing dies by split, largest first, can take a cumulative line.

---

<!-- _class: split -->

# Colour by Split

Colouring by Split gives one colour per split. **Follow Group by** is the default: the colours follow the Group by control above the charts, so changing it once recolours every chart that is set to **Follow Group by**.

![The scatter coloured by Split](images/10/colour-split.png)

---

<!-- covers: glossary › Compare by; glossary › Die region; glossary › Verdict -->

# Group by or Compare by

There are two ways to split the data, and they work at different levels.

- **Group by** groups whole wafers by a wafer field, for every chart
- A chart's **Split and colour by** and **Categories (X axis)** can also split dies: by ring, bin, site or a pass/fail test
- A ring is never a Group by choice: every wafer has dies in every ring

---

<!-- covers: + Add a condition; Panels; None; Least squares; Orthogonal; y = x line -->

<!-- covers: wmap guide › Fit lines, R² and y = x -->

# More settings
The editor has more settings than you will need at first. The everyday ones are in groups: **Data**, **Split and colour**, **Filter** and **Layout**. These are the ones people reach for.

- **Filter**: keep only the dies that meet conditions
- **Split into charts by**: one small chart per value of a field; a **Columns** control above them, or the keys **1** to **5** while the pointer is over the chart, sets how many sit side by side
- **Fit line**: least squares, or orthogonal for two measures of one thing

---

<!-- covers: ▸ Advanced -->

# Advanced settings

**▸ Advanced** holds the less common settings. It stays closed until you open it, and its button names anything set inside, so a closed section hides nothing.

- **One mark per**: a point per die or per wafer
- **Combine values by**: how a wafer's dies become one value
- **What-if limits**: proposed limits drawn on a histogram

---

<!-- covers: wmap guide › Rescaling values; chart › Nested categories; chart › Panels (small multiples) -->

# Many tests, many groups

For bigger questions, the editor can combine several tests or nest groups.

- **Several tests…** puts a list or range of tests in one chart; **Rescale values** puts them on one scale (to limits, or as z-scores)
- **In ranges** cuts a number into bands, such as Idsat deciles
- **+ Add a level** nests categories, such as wafers inside each split

---

<!-- covers: wmap guide › Ranges, panels and what-if limits; chart › Stacked bars and shares; chart › Pareto -->

# Reading against limits and totals

A few settings help you judge data against a target.

- **What-if limits** draw proposed limits on a histogram and say how many dies would change
- **Colours**: stacked, 100%, or each colour's share, to compare groups of different sizes
- **Cumulative line** turns a bar sorted largest first into a pareto

---

# A chart's filter and the page filter

You can filter in two places, and they combine.

- **Filter…** in the toolbar narrows every view, and is not saved with a chart
- A chart's own **Filter** is saved with it and narrows that chart only
- A chart shows the dies that pass both; neither changes the other

---

<!-- covers: wmap guide › Zooming and scrolling a chart; chart › Zooming and scrolling a chart; tsmap guide › Zooming a chart -->

# Zoom a chart

A scatter, line, control, histogram or probability chart can zoom in to look closer. Hold **Ctrl** (**Cmd** on a Mac) and turn the wheel, or pinch on a trackpad, to zoom at the pointer. Hold **Shift** and drag to zoom to a box.

---

# Move and reset

Once zoomed, swipe or turn the wheel sideways to move along the chart. **Reset zoom**, at the top right of the chart, a double click or **Esc** goes back to the whole chart. With the keys, give the chart focus, then **+** and **−** zoom, the arrow keys move and **0** resets.

A bar or box chart with many categories shows a window of them, with a scroll bar below and a note such as "21–40 of 120".

---

<!-- _class: split -->
<!-- covers: Customise; Linear; Reverse direction; Test + spec; Spec -->

# Customise

Customise changes how the chart looks, not what it says. Set titles, each axis's minimum and maximum, its **Linear** or **Log** scale and **Reverse direction**, and which limits are drawn (**Test + spec**, **Test**, **Spec** or **None**).

![The Customise page of the chart editor](images/10/customise.png)

---

<!-- _class: split -->
<!-- covers: JSON -->

# The JSON tab

Beside Setup and Customise, **JSON** shows the same chart as text. This is how you share a chart: copy it, or paste one someone sent you. You can also edit it directly.

![The editor's JSON tab, with the chart written out as text](images/10/plot-json.png)

---

# Suggestions in the JSON

You do not have to remember the keys.

- Suggestions open as you type, after a comma or a brace, or with **Ctrl+Space**
- They offer the keys, the lot's tests and fields, and the values a field takes
- A change is drawn at once, and **Ctrl+Z** undoes the last one

---

<!-- _class: split -->
<!-- covers: Add line; Add band; Add median; Add mean -->

# Reference lines

Reference lines mark a target or guard band on a value axis. In **Customise**, under an axis, press **Add line**, **Add band**, **Add median** or **Add mean**. Give a line or band a value and an optional name, such as `320 Target`.

![Customise with three reference lines under the horizontal axis: a target, a shaded band and the median](images/10/reference-lines.png)

---

<!-- _class: split -->

# Your charts are kept

You build a chart once. A chart is a recipe, not a picture, so tsmap keeps your charts and draws them again on the next lot. One that needs a test the new lot lacks stays, dimmed, with the reason, instead of silently disappearing.

![The same charts on SWEEP-LOT-06: each stays, dimmed, with the tests or fields it needs and this lot lacks](images/10/plots-next-lot.png)

---

<!-- covers: Export charts…; Delete all charts… -->

# Export, import, delete all

**Export charts…** writes every chart to a file and **Import charts…** adds the charts of such a file, so a set can move to a colleague or another machine. **Delete all charts…** asks first.

![Delete all charts confirmation: how many, and to Export charts first](images/10/delete-all.png)

---

# Undo

Right after deleting, **Undo** brings the whole list back.

![My charts after deleting, with Undo outlined](images/10/plots-deleted.png)

---

# From the right-click menu

You can also chart a selection with your own charts. Every saved chart is a row in the menu on a selection, drawn over just those dies. A saved chart whose tests are all from another test program is listed greyed, with the reason as its hint.

---

<!-- _class: side -->
<!-- covers: Charts and tables for this wafer (or right-click) › New chart… -->

# A new chart on a selection

**New chart…** at the end of the menu's Charts section starts a draft on the selected dies; choose **Sweep** as its chart type for a sweep.

![The right-click menu with New chart… outlined](images/10/menu-new-plot.png)

---

<!-- _class: split -->

# A draft

A draft is a trial. It is kept only if you press **Add to my charts**, and **Cancel** discards it.

![A draft chart over one die selected on W02](images/10/draft-plot.png)

---

<!-- _class: divider -->

# Sweeps

---

<!-- covers: tsmap guide › Sweeps; chart › Sweep -->

# A run of tests as a curve

Some test programs measure the same thing at a series of levels, such as a current at a run of voltages, with one test for each level. Read one test at a time, and the run is dozens of numbers. Read as a curve, it is one shape. The **Sweep** chart type draws that run of tests as one curve.

These slides use `SWEEP-LOT-06` and its definitions file from [lesson 09](09-derived-tests.md). Its [charts file](https://wafertools.github.io/tsmap/samples/tsmap-sweep-plots.json) is on the [sample files page](https://wafertools.github.io/tsmap/web/#try-it-with-sample-data).

---

<!-- covers: Import charts… -->

# Import charts…

**Import charts…** reads a charts file and adds its charts, which is a quick way to start from someone else's setup. `SWEEP-LOT-06`'s charts file brings two sweeps. Each line is the median across the dies, with a shaded band from the 10th to the 90th percentile.

![Two sweep cards: up/down switching, and endurance](images/10/sweep-cards.png)

---

<!-- covers: wmap guide › Sweep cards -->

<!-- _class: split -->

# What the card measures
- A sweep card reports two results for its first two curves
- **Crossing** is where they meet
- **Width** is how far apart they are at the sweep's set levels (dashed lines)
- On a log axis the width is a ratio, such as ×2.93

![The Endurance sweep card, with its Crossing and Width readouts under the chart](images/10/sweep-measures.png)

---

<!-- _class: split -->
<!-- covers: Test order; Values; From test name; + Add series; Linear; Log -->

# The sweep editor

To build or change a sweep, press **Edit**. It opens the sweep beside a live copy of its curve, so you see the effect of each change. For each series, type its tests in sweep order, then say where each test's X comes from.

![The sweep editor for the up/down switching sweep](images/10/sweep-editor.png)

---

<!-- _class: split -->

# From test name

Each test's X comes from its **Test order**, typed **Values**, or **From test name**: here the cycle count in "High-state I after 1e2 cycles". **+ Add series** adds a curve.

![The endurance sweep reading cycles from the test names](images/10/sweep-editor-name.png)

---

# A sweep remembers its tests' names

A sweep is saved with the names of its tests. If a later lot uses the same test numbers for other measurements, the sweep does not draw them and says so on its card, instead of drawing another quantity as the same curve.

---

<!-- _class: lab -->

# Try it yourself

1. In the [web app](https://wafertools.github.io/tsmap/app/), **Load sample data ▾ → Process corner lot**, then **Insights → My charts → Examples → Add all**
2. **Edit** the first chart and set **Chart type** to **Box**
3. Set **X axis** to **Split**: which split differs most?
4. Open **Customise** and put a reference line on the value axis
5. **Export charts…**, then **Delete all charts…** and **Undo**
6. Open [`SWEEP-LOT-06`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-sweep-lot.zip&dataFormat=zip), load its definitions as in lesson 09, then **My charts → Import charts…** and choose `tsmap-sweep-plots.json`. **Edit** the **Endurance** chart and read where its X values come from

---

<!-- _class: answers -->

# Check your results

3. **FF** and **SS** sit furthest apart, at opposite ends, with TT between them. FS and SF fall between, depending on the test.
6. The X values come from **From test name**: each test's name carries its cycle count, as in "High-state I after 1e2 cycles".

---

# Recap

- **My charts** are recipes, redrawn on the next lot
- The editor offers ten chart types, Sweep among them; X, Y and Colour take tests, die fields or wafer fields
- **Export charts…** keeps a copy; **Undo** brings back a delete for ten seconds
- A **sweep** reads a run of tests as a curve and measures where two curves cross

Next, the wafers that do not look like the usual ones.

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#plots)

---

<!-- _class: next -->
<!-- _paginate: false -->

# Next lesson

[11 · Unusual wafers →](11-unusual-wafers.md)

Multi-project wafers, no positions, retests and multi-site testing.
