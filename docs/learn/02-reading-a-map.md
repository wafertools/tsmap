---
marp: true
theme: tsmap
paginate: true
title: "02 · Reading a map and the toolbar"
description: Plot modes, data colours, the View menu (overlays, orientation, legend, columns), and one wafer close up.
teaser: "Plot modes, colours, the View menu and the gallery layout."
footer: Learn tsmap · 02 Reading a map
---

<!-- _class: title -->
<!-- _paginate: false -->

# Reading a map and the toolbar

## Lesson 02

Learn tsmap

---

# In this lesson

A map only helps if you know what its colours mean and can change them to answer your question. This lesson covers what the toolbar changes and how to look closely at a single wafer.

- Open one wafer, then a whole lot
- Change what the maps show: bins or a test's values
- Use the View menu to add overlays and turn the wafer, then zoom in and read a single die

---

<!-- _class: divider -->

# One wafer on its own

A file that holds a single wafer

---

# One map

A file with one wafer opens as one full-size map, with the Summary panel open beside it. This is [`EDGE-LOT-01`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-single-wafer.stdf&dataFormat=stdf)'s first wafer.

![One wafer: the map, its legend and the Summary panel](images/02/one-wafer.png)

---

<!-- covers: Map; Expand (E) -->

# One toolbar

The top row has four parts, and each does one job. A gallery's row has the same parts in the same order.

- <span class="badge" role="img" aria-label="callout 1">1</span> Save, zoom, pan, select and chart this map
- <span class="badge" role="img" aria-label="callout 2">2</span> **Plot mode**, **Colours** and **View**: what the map shows and how it is drawn
- <span class="badge" role="img" aria-label="callout 3">3</span> **Summary**, **Map | Insights** and **Filter…**: the panel, the view and the filter
- <span class="badge" role="img" aria-label="callout 4">4</span> **Reports**, then **Expand (E)** at the right edge: **F** maximises, **Esc** closes

![The one-wafer top row, its four parts numbered](images/02/one-wafer-toolbar.png)

**Map | Insights** and **Filter…** are in the same place in both views: switching to Insights only takes away the controls to their left. When the window is narrow the row drops words before it drops controls: the details after the name go first, then the words on the buttons. Every button keeps its icon and a tooltip.

---

# Insights for one wafer

Insights on a single wafer has the same tabs, over this wafer's dies. There is no **Group by**: one wafer has nothing to group.

![Insights on one wafer: the tabs with no Group by](images/02/one-wafer-insights.png)

---

# What needs several wafers

One wafer has nothing to stack, group or compare, so these appear only for a lot:

- the stacked plot modes, the **Columns** choice in **View** and **Select the same dies** (lesson 04)
- the Summary panel's strip of wafer yields and **All wafers ▸** (lesson 03)
- in Insights, **Group by**, What divides yield and the comparisons (lessons 05 and 06)

---

<!-- _class: divider -->

# What the map shows

---

<!-- covers: Reports › Gallery image; wmap guide › Gallery; wmap guide › Toolbar controls -->

# The gallery's top row

Several wafers open as a gallery, one card per wafer. Every control in this row acts on all of them at once, so the wafers stay comparable. **Reports ▾ → Gallery image** saves the whole gallery as one PNG.

![The gallery's top row](images/02/gallery-toolbar.png)

---

<!-- _class: side -->
<!-- covers: Plot mode; Plot mode › Test Value ▶; Plot mode › Hard Bin; Plot mode › Soft Bin; wmap guide › Plot modes -->

# Plot mode

This is the button you will use most. It decides what the colours mean: each die's hard bin, its soft bin, or one test's value. The stacked modes come in lesson 04, PAT verdict in lesson 05.

![The Plot mode menu](images/02/plot-mode-menu.png)

---

# Soft bin

Soft bin colours each die by the test program's failure category, with its own legend. Use it when a hard bin is too coarse to tell you why dies failed.

![The sample lot in Soft bin mode](images/02/soft-bin.png)

---

<!-- covers: chart › Test value map -->

# Test value

Test value colours each die by its reading, so you see how a measurement varies across the wafer. ▽ and △ mark dies below and above the test limits.

![W04 · SS coloured by fmax_MHz](images/02/test-value-card.png)

---

<!-- covers: Toggle log scale; Colour bar range: test limits (click for data range); wmap guide › Test Value mode — colour bar range and test limits -->

# Two more buttons for values

In Test value mode two more buttons appear: <span class="badge" role="img" aria-label="callout 1">1</span> Log scale. <span class="badge" role="img" aria-label="callout 2">2</span> Colour bar range: the test limits, the same on every wafer, or the data's own range.

![The gallery in Test value mode, with its two extra buttons outlined](images/02/test-value.png)

---

<!-- covers: glossary › Test limit; glossary › Spec limit -->

# Two kinds of limit

A test can have two sets of limits, and they answer different questions.

- **Test limits** are what the tester judged each die by: they decide pass or fail
- **Spec limits** are the process specification: capability is measured against them when a test has both
- Charts draw test limits with short dashes and spec limits with long ones

---

<!-- _class: side -->
<!-- covers: chart › Limit pass/fail map; chart › Test pass/fail map; glossary › Pass/fail display -->

# Pass or fail, two ways

Sometimes you want to see which dies passed a test rather than its raw reading. In Test value mode **View** adds <span class="badge" role="img" aria-label="callout 1">1</span> **Limit pass/fail**, judged by the test limits, and <span class="badge" role="img" aria-label="callout 2">2</span> **Test pass/fail**, the verdict the tester recorded.

![The View menu in Test value mode](images/02/passfail-menu.png)

---

<!-- _class: split -->

# Limit pass/fail

Limit pass/fail shows dies inside the limits in green, below the low limit in blue and above the high limit in red, each with its count.

![W04 · SS in Limit pass/fail](images/02/limit-passfail.png)

---

<!-- _class: split -->

# Test pass/fail

Test pass/fail shows the tester's own verdict. It can differ from the limits, and guard bands are one reason, so it is worth a look when the two maps disagree. A functional test always shows this way.

![W04 · SS in Test pass/fail](images/02/test-passfail.png)

---

<!-- covers: Edit limits…; tsmap guide › Editing limits, units and type -->

# Setting limits yourself

Some test programs ship without limits, or with limits that are not the ones you want to judge by. In the test selector (**Setup ▾ → Tests…**), **Edit limits…** opens a table of every test: its name, test limits, spec limits, validity limits, units and type.

Validity limits mark a reading as a tester clamp rather than a measurement. [Lesson 11](11-unusual-wafers.md) uses them.

![The Edit tests table for the sample lot: test limits and units, and no spec limits yet](images/02/limits-editor.png)

---

<!-- _class: split -->

# Change a limit

Type into a cell to change it. <span class="badge" role="img" aria-label="callout 1">1</span> The **Data** column then reads *changed* and the row gets a **Revert** button. <span class="badge" role="img" aria-label="callout 2">2</span> **Apply** counts the edited rows.

![The first row with a new high limit, marked changed, and Apply (1 edited)](images/02/limits-changed.png)

---

# The rules of the table

- A **blank cell** means the data's own value: an edit can change a limit but cannot remove one the data states
- **Use the data's values** discards the changes on the rows you have ticked, and **Revert all** discards every change
- Units that differ only by an SI prefix, such as mV for V, convert the limits you give to the data's unit
- Functional tests are pass/fail only, so their limits are ignored

---

<!-- _class: split -->

# A limit that cannot be right

A low limit above its high limit is refused when you press **Apply**, with the test named.

Nothing changes in the lot until you press **Apply to N tests →** in the selector and the tests are imported. **Save definitions** then keeps your limits in a file for the next lot of the same program.

![The table refusing a low limit of 2000 above a high limit of 1000](images/02/limits-refused.png)

---

<!-- covers: Data colours; Data colours › ✓Classic; Data colours › ✓Okabe-Ito; Data colours › ✓Calm; Data colours › ✓Vivid; Data colours › ✓Night; wmap guide › Data colours -->

# Data colours

**Colours ▾**, beside Maps | Insights, chooses the colours that stand for data. One choice sets the bin colours, the colours of test values and every other data colour, on every map, chart and table.

![The Colours menu](images/02/data-colours-menu.png)

---

# Five sets of colours

- **Classic** is the first set
- **Okabe-Ito** is made for colour-blind readers
- **Calm** is soft, for a quiet screen
- **Vivid** is strong, for a bright room
- **Night** is made for dark themes

In every set the passing bins have their own colours, apart from the failing ones.

---

# Reverse gradient and Greyscale

In Test value mode, two more choices appear in the Colours menu. **Reverse gradient** flips the value colours, so high values take the colour that low values had. **Greyscale** draws the values in greys, dark for low and light for high, so the map still reads in a black-and-white print. Neither changes yields, counts, differences or bin colours, because their colours have a fixed meaning.

---

# Highlight a bin

To follow one bin across the whole lot, click it in the legend. The others grey out, so you see at once whether it sits at the edge, in a corner or everywhere. **Ctrl** or **Cmd** + click adds more bins. Click the bin again to clear it.

![Bin 2 highlighted across the lot](images/02/highlight-bin.png)

---

<!-- _class: divider -->

# The View menu

---

<!-- covers: View; View › ✓Ring boundaries; View › ✓Quadrant lines; View › ✓Die labels; View › ✓XY indicator; View › ✓Axis labels; View › ✓Mark failing dies; View › ✓Compact layout; View › Clear overlays; wmap guide › The View menu -->

# How the maps are drawn

**View** holds how every map is drawn, apart from its colours, in sections: **Overlays**, **Legend**, **Orientation** and, for a lot, **Columns** and **Selection**.

---

<!-- _class: side -->

# The View button

The **View** button shows as pressed while anything in it differs from the map as it was built. The menu scrolls inside itself in a short window.

![The View menu](images/02/view-menu.png)

---

# Overlays

Overlays are layers drawn over every map, to help you read position. **Clear overlays** turns them all off, and is greyed when none are on. **Mark failing dies** adds a hatch to failing dies, so pass and fail stay clear without colour.

---

# Rings and quadrants

Ring boundaries match the zones the findings use, so you can see what a finding such as "outer ring" refers to. Quadrant lines split the wafer into NE, NW, SE and SW.

![W01 with ring boundaries and quadrant lines](images/02/overlays-on.png)

---

<!-- covers: View › Rotate 90° clockwise; View › Flip horizontal; View › Flip vertical; View › Reset orientation; wmap guide › Wafer orientation; glossary › Notch / flat -->

# Orientation

Four small buttons rotate or flip how the wafer is drawn, to match the way you are used to seeing it, such as with the notch at the bottom. <span class="badge" role="img" aria-label="callout 1">1</span> Rotate 90° clockwise. <span class="badge" role="img" aria-label="callout 2">2</span> Flip horizontally or vertically. <span class="badge" role="img" aria-label="callout 3">3</span> Reset. Die coordinates never change, so a die keeps its address however the wafer is turned.

![The Orientation buttons in the View menu](images/02/orientation-menu.png)

---

# Turned to your convention

Once the wafer is turned, the XY indicator is shown too. **Reset orientation** goes back to the start.

![W01 rotated 90° clockwise, with the XY indicator](images/02/rotated-card.png)

---

<!-- covers: View › ✓Legend on each map; View › Legend position: Default (right); View › Legend position: Compact (right); View › Legend position: Left; View › Legend position: Top; View › Legend position: Bottom; View › Legend position: Floating -->

# Legend

<span class="badge" role="img" aria-label="callout 1">1</span> **Legend on each map** adds a legend to every card, then <span class="badge" role="img" aria-label="callout 2">2</span> lets you choose where it sits: Right, Compact, Left, Top, Bottom or Floating. The choices are greyed until the first is on.

![The Legend section of the View menu](images/02/legend-style-menu.png)

---

<!-- covers: View › Columns: Auto; View › 1 column; View › 2 columns; View › 3 columns; View › 4 columns; View › 5 columns; Columns; Columns › * -->

# Columns

**Auto** fits as many cards as keep each die at least 6 pixels across, so a dense wafer gets a wider card. A number divides the width between that many cards. With the pointer over the gallery, the keys **1** to **5** set the columns and **0** returns to Auto.

Insights has its own **Columns** choice for its charts, with the same keys. Try it on [`PARAM-LOT-02`](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-dense-lot.zip&dataFormat=zip), twelve wafers of 2,709 dies each: with few columns the dies are big enough to aim at; with five they are not.

![The Columns choices in the View menu](images/02/columns-menu.png)

---

<!-- _class: divider -->

# One wafer close up

---

<!-- _class: split -->
<!-- covers: wmap guide › Zoom and pan; Download PNG; Zoom (drag to zoom region); Zoom in; Zoom out; Reset zoom (double-click); Pan (drag to move); Select (drag to select dies) -->

# Each wafer's toolbar

- <span class="badge" role="img" aria-label="callout 1">1</span> Save this map as a PNG
- <span class="badge" role="img" aria-label="callout 2">2</span> Zoom to a region, in, out, reset
- <span class="badge" role="img" aria-label="callout 3">3</span> Pan &nbsp;<span class="badge" role="img" aria-label="callout 4">4</span> Select dies (lesson 08)

![A wafer card's toolbar](images/02/card-toolbar.png)

---

<!-- covers: wmap guide › Keyboard shortcuts; tsmap guide › Zooming the interface -->

# Zoom in

The wheel zooms at the cursor; hold **Space** and drag to pan. Click a map first and **Ctrl + / − / 0** zoom it; anywhere else they scale the whole window.

![W01 zoomed in two steps](images/02/zoomed-card.png)

---

<!-- covers: wmap guide › Hover; wmap guide › Die grid and coordinates; glossary › Prober step coordinates -->

# Read one die

Hover a die for its coordinates, bins, site and part ID. Coordinates are the prober's grid steps, the same however the wafer is turned.

![The tooltip for one die on W01](images/02/die-tooltip.png)

---

# The wafer's details

The **▾** beside a wafer's name lists everything the file says about that wafer.

![W01's details, expanded](images/02/wafer-info.png)

---

<!-- covers: wmap guide › Die appearance; wmap guide › Legend and colour bar -->

# Reading the colours

Not every unusual colour means a failure.

- **Grey** is no result for that die: not a fail
- **Dimmed** at the rim is the edge exclusion; **faded** is a die a filter drops (lessons 08 and 11)
- The legend lists pass bins first, then failing bins from the most dies down

---

<!-- covers: wmap guide › Single map -->

# When the map warns you

tsmap tells you when something about a map needs care. A **⚠** or **⛔** button appears in the toolbar only when there is something to report. ⛔ means dies may not sit where they appear, usually because the wafer size was guessed. ⚠ means something was skipped, but what is drawn is right. Click it to read why.

---

<!-- _class: lab -->

# Try it yourself

1. Open the [single wafer](https://wafertools.github.io/tsmap/app/?dataUrl=https%3A%2F%2Fwafertools.github.io%2Ftsmap%2Fsamples%2Ftsmap-single-wafer.stdf&dataFormat=stdf) and find the top row's four parts
2. **Clear files**, then **Load sample data ▾ → Process corner lot**
3. **Plot mode → Test value → fmax_MHz**: which split reads lowest?
4. **View → Ring boundaries**, then back to **Hard bin**
5. Zoom into W04 · SS and hover a failing die

---

<!-- _class: answers -->

# Check your results

3. **SS** reads lowest: its mean `fmax_MHz` is about 1630 MHz, against about 1800 for TT and 1970 for FF. SS is the slow corner.

---

# Recap

- **Plot mode** picks bins or a test; the legend highlights one bin
- **View** changes how every map is drawn: overlays, orientation, legend and columns
- Each card zooms, pans and saves on its own

You can now ask the map a question by choosing what it colours, and read the answer die by die. Next, see what tsmap finds without being asked.

More in the [wafer map guide](https://wafertools.github.io/wafermap/user-guide/#3-toolbar-controls)

---

<!-- _class: next -->
<!-- _paginate: false -->

# Next lesson

[03 · Findings →](03-findings.md)

What tsmap noticed in the lot, and how to read it.
