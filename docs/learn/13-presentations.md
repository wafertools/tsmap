---
marp: true
theme: tsmap
paginate: true
title: "13 · Presentations"
description: Make a slide presentation from a lot or a wafer, choose what it holds, and save it as HTML or PowerPoint.
teaser: "Turn what you found into slides."
footer: Learn tsmap · 13 Presentations
---

<!-- _class: title -->
<!-- _paginate: false -->

# Presentations

## Lesson 13

Learn tsmap

---

# In this lesson

When you have found something in a lot, you often need to show it to other people. **Presentation…** turns what tsmap shows into a slide presentation, so you do not have to copy charts one by one.

- Open the **Presentation…** dialog and choose a ready-made presentation
- Choose which sections and charts it holds
- Present it, or save it as an HTML file or a PowerPoint file
- Keep your own choice under your own name

---

<!-- _class: divider -->

# Make a presentation

---

<!-- covers: Reports › Presentation…; tsmap guide › Presentations -->

# Reports ▾ → Presentation…

**Reports ▾** is in the row above the maps. It holds everything tsmap can make from what it shows. Choose **Presentation…** to open the dialog where you choose what the presentation holds.

![The Reports menu, with Presentation… outlined](images/13/report-button.png)

---

<!-- covers: Presentation… › Presentation: What stands out; Presentation… › Close -->

# The Presentation… dialog

At the top, **Presentation** names the ready-made presentation in use. **Title** is the title of the first slide: it already holds the name of the presentation and the lot. Below is the list of sections and their charts.

The dialog stays open when you make a presentation, so you can present it and save it without choosing again. **Close** shuts it.

![The Presentation dialog](images/13/report-dialog.png)

---

<!-- _class: split -->

# Ready-made presentations

Click **Presentation** to see the list. **What stands out** is the first choice: the lot at a glance, then one slide for each item in **Worth a look**.

**Yield**, **Bins**, **Tests**, **Where** and **Why** hold the charts of the Insights Overview. **Test report** is about tests you choose. **Full report** holds everything.

![The list of ready-made presentations](images/13/report-picker.png)

---

<!-- _class: split -->

# Combine presentations

Tick more than one and the sections are joined. Here **What stands out** and **Yield** are ticked together, so the title reads "What stands out and Yield". **Full report** is only used alone.

Type over **Title** to use your own words. **Subtitle** adds a second line to the title page.

![What stands out and Yield ticked together](images/13/report-yield.png)

---

<!-- _class: divider -->

# Choose what is in it

---

<!-- covers: Report section or chart; Presentation… › Select all; Presentation… › Select none; Presentation… › Move up; Presentation… › Move down -->

# Sections and charts

Each section has a tick box. Under a section are its charts. A chart is in the presentation when its own box and its section's box are both ticked.

<span class="badge" role="img" aria-label="callout 1">1</span> **Select all** ticks every section and chart. <span class="badge" role="img" aria-label="callout 2">2</span> **Select none** unticks them all. **Move up** and **Move down** change the order of the selected section, or of a chart inside its section.

![Sections and charts, with Select all and Select none outlined](images/13/report-sections.png)

---

<!-- covers: Presentation… › Choose tests… -->

# Choose tests

A presentation about tests can get long. **Choose tests…** lets you pick up to 6 tests. The tables of tests, the maps of test values and the comparison of groups then hold only those tests.

The line next to **Tests** says which tests are chosen. It reads **All tests** until you choose.

---

<!-- _class: divider -->

# Make it

---

<!-- covers: Presentation… › Present; Presentation… › Save as HTML…; Presentation… › Save as PowerPoint… -->

# Present, or save

Three buttons make the same presentation in three ways.

- <span class="badge" role="img" aria-label="callout 1">1</span> **Present** opens it in the browser: arrow keys move between slides, **F** is full screen
- <span class="badge" role="img" aria-label="callout 2">2</span> **Save as HTML…** keeps it as one file that opens in any browser
- <span class="badge" role="img" aria-label="callout 3">3</span> **Save as PowerPoint…** writes a `.pptx` file with tables you can edit

![The three buttons at the foot of the dialog](images/13/report-outputs.png)

---

# A PDF

To make a PDF, click **Present**. In the browser, use **Print** and choose **Save as PDF**. Choose **Landscape** as the page shape. Each slide is one page.

---

<!-- covers: Presentation… › Save as…; Presentation… › Rename…; Presentation… › Restore -->

# Your own presentation

Your changes are saved as you make them. To keep a choice under a name, click **Save as…** and type the name. It then appears in the list under **Your configurations**.

**Rename…** changes the name of one of your own. Each row under **Your configurations** also has ✎ to rename it and × to delete it, so you need not choose it first. A ready-made presentation keeps its name, and **Restore** puts it back as it was supplied.

![The name field after clicking Save as…](images/13/report-save-as.png)

---

<!-- _class: split -->
<!-- covers: Chart actions › Add to report -->

# Add a chart from Insights

You can also add a chart while you read it. In Insights, open the **⋯** menu of a chart and choose **Add to report**. The chart is added to the presentation in use, and its section is ticked.

![A chart's menu with Add to report](images/13/add-to-report.png)

---

<!-- _class: lab -->

# Try it yourself

1. In the [web app](https://wafertools.github.io/tsmap/app/), **Load sample data ▾ → Process corner lot**, then choose **Reports ▾ → Presentation…**
2. Read the **Title** field: what does it say?
3. Click **Presentation** and tick **Yield**: how does the title change?
4. Click **Select none**: what does the dialog say under the list?
5. Tick **The lot at a glance**, then click **Present** and move through the slides with the arrow keys

---

<!-- _class: answers -->

# Check your results

2. **What stands out — Lot PVT-LOT-05**: the name of the presentation, then the lot.
3. **What stands out and Yield — Lot PVT-LOT-05**: both are ticked, so both names are in the title.
4. **0 sections and 0 charts.** It adds that the title page, the contents and the data details are always included.

---

# Recap

- **Presentation…** makes a slide presentation of what tsmap shows
- A ready-made presentation is a good start; tick sections and charts to change it
- **Present**, **Save as HTML…** and **Save as PowerPoint…** make the same slides in three ways
- **Save as…** keeps your own choice, and **Add to report** adds a chart you are reading

More in the [user guide](../user-guide.md#presentations)

---

<!-- _class: next -->
<!-- _paginate: false -->

# That is every lesson

Back to [the start](00-welcome.md), or open the app and try your own data.

wafermap is the library tsmap is built on. To use it in your own application, see the [wafermap documentation](https://wafertools.github.io/wafermap/), [quickstart](https://wafertools.github.io/wafermap/quickstart/) and [developer guide](https://wafertools.github.io/wafermap/guide/).
