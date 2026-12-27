# Changelog

For a curated, plain-language summary of what's actually changed for users, see
[What's New](https://wafertools.github.io/whats-new/) instead — this file is the complete
technical record, including internal changes.

## [Unreleased]

## [0.4.0] — 2026-12-27

### Added

- **Analyse one group in Insights.** With **Group by** on and one group picked under **Show**, **Analyse** in the Where section looks for regions, patterns and test sites in that group's wafers alone (wafermap).
- **Arrange ▾**, in the row above the maps, sorts them by yield or name, groups them by an attribute such as split, or shows the whole lot as small maps. **S** switches between small maps and full cards (wafermap).

### Changed

- **A change of setting keeps the view.** After a new diameter, reticle, retest rule, value filter, bin definition, split or setup file, the plot mode, the open Insights tab, Group by, the order of the maps and the filter stay as they were.
- **Large lots are analysed in the background.** From 10,000 dies the analysis runs in a worker, so the window can be used while the bar moves.
- **Large lots open sooner.** A lot of 25 wafers, 266,000 dies and 51 tests is ready about 40% sooner on Linux, and the window is no longer held up while the Summary panel is prepared: the panel is drawn when it is opened (wafermap).
- **Findings allow for chance.** Fewer findings, outlier wafers and strong correlations are shown for a lot with nothing wrong, and a yield is coloured as low only when the drop is more than chance gives for its number of dies. The strength of some findings differs from before (wafermap).
- **A wafer 10 points or more below the lot's median yield,** by more than chance, is of Medium importance at least in **Worth a look** (wafermap).
- **In a narrow window the Summary panel sits below the maps** at full width, and beside them when there is room (wafermap).
- **Presentation…** is in the **Reports ▾** menu, with the Summary report, the data tables and the gallery image.
- **The recent files list no longer holds up the window.** Whether each file is still there is looked up beside the window, several files at a time, and the list is drawn at once. A file on a slow network drive that has not answered within two seconds is shown as it was, and opening files still checks every file before reading any of them.

### Fixed

- **The Presentation dialog lists What was compared** for every lot that has been analysed. With **Worth a look** included it is that section's closing line, and is not counted as a section.
- **A long horizontal bar chart** writes every bar's value whole when it scrolls (wafermap).
- **Insights, showing one group of a lot,** says when regions, patterns and test sites have not been analysed for that group (wafermap).

## [0.3.2] — 2026-12-17

Built on wafermap 0.41.3.

### Changed

- The die list, the Dies table and their CSV exports show each die’s **Part ID** when the file has one. A list with no die positions leaves the empty X and Y columns off the screen (wafermap).
- **A clearer app icon.** The icon is a flat drawing at every size, without grid lines or die outlines, with the die grid centred on the wafer.
- **The saved colour theme is applied before the first paint.** A short script in the page head sets it as soon as the page starts, so a reader whose theme differs from their system's no longer sees the system's colours for a moment first.
- **The STDF and ATDF parsers keep each die's results apart and report what does not add up.** Test results are taken only between a part's PIR and PRR, so a die with no PIR has no results rather than the previous die's. A PIR with no PRR, a PRR with no PIR and a result outside any part are counted in the new `parts-incomplete` warning. A wafer's PART_CNT in the WRR, and the summary PCR's PART_CNT, are compared with the dies read (`part-count-mismatch`).
- **Bytes in an STDF file that are not records are passed over.** The reader looks for the next run of defined record codes, continues from there, and reports the number of bytes passed over (`bytes-skipped`). The records after the bytes are read, in memory and when streamed from a file.
- **A file made of several files joined, and other repeats, are reported.** More than one FAR gives `far-repeated`. A wafer that appears again with the same ID and details gives `wafer-repeated`. Dies that share a position and are not marked as retests give `positions-repeated`.
- **Further advisories.** A part whose PART_FLG bit 2 says testing ended abnormally gives `part-ended-abnormally`. An ATDF time that is not `H:MM:SS D-MMM-YYYY` gives `time-invalid` and is shown as written. An ATDF result that is text rather than a number is counted in `result-unusable`.
- A view chosen while a Summary panel row is filtering is kept when the row is cleared (wafermap).
- Values written flat on bars keep a gap between neighbours, and turn to read upward when they would be closer than that (wafermap).

### Fixed

- An open menu, list or pop-up card closes when the control that opened it leaves the page, such as the test list when new files are loaded (wafermap).
- The test, wafer and field lists close on a click outside them and when the window loses focus (wafermap).
- A menu opened with the mouse no longer shows its first item’s tooltip over the others (wafermap).
- A button’s tooltip stays away after a click until the pointer leaves it, so it does not cover what the click opened (wafermap).

## [0.3.1] — 2026-12-03

Built on wafermap 0.41.2.

### Changed

- Tooltips on tsmap's own controls behave as the map's do: they show on keyboard focus as well as hover, can be moved onto when beside their control, and close with Escape. A control with a name keeps it, with a longer hint as its description.
- Dialog buttons whose effect their text does not say have tooltips, such as **Clear**, **Select all**, **Mark pass**, **Revert all**, **Load…** and the recent definitions menu.
- Toolbar, window and chart buttons on the maps and Insights have tooltips that say what they do (wafermap).
- A bin's row in the Summary panel works as its legend entry does: a click filters to the bin, and **Ctrl / Cmd + click** adds or removes further bins (wafermap).
- Dies outside a filter are faded towards the theme's text colour (wafermap).
- The gallery's header and the Insights tabs take the colour of the page behind them (wafermap).

### Fixed

- Tooltips show their text exactly as written, including any `<` and `>` in file, split and bin names.
- Tooltips in dialogs and menus are drawn above them.
- A bar chart or goal plot with a log axis is drawn (wafermap).
- In the chart editor, a low window draws the chart shorter so that its axis title shows, and a chart that cannot be drawn shows the reason (wafermap).
- A sweep takes its legend, units and axis names from the series it draws (wafermap).

## [0.3.0] — 2026-11-30

### Added

- **Presentation…** in the toolbar makes a presentation of what is shown as a slide deck: Present opens it in the browser (arrow keys, F for full screen; Print → Save as PDF makes a PDF), Save as HTML… keeps it as one file, and Save as PowerPoint… saves the same slides as a .pptx file with tables that can be edited. The dialog lists the report's sections with the Insights charts of each section under it, ticked and ordered in one list, and keeps the choice under a name. The ready-made presentations are **What stands out** (the default: the lot at a glance, then a slide for each thing Insights lists as worth a look, with its chart and maps), **Yield**, **Bins**, **Tests**, **Where** and **Why**, as the Insights Overview groups them, **Test report**, which asks for the tests it is about, and **Full report**. Several can be ticked together as one presentation ("Yield and Why"); Full report is only ever alone. All can be edited and restored. The list groups the sections under the Overview's headings; **Worth a look items** has settings for how many items get a slide, whether the Low ones are listed in one table or left out, and maps of each item's dies, and **Bin breakdown** for stacked maps of the 3 or 5 largest fail bins. **Tests** makes a presentation about up to six chosen tests: its test tables, test value maps and group comparison cover only those, and a chart of one test is drawn for each. Under Wafer maps, settings choose hard or soft bins, the maps per slide (as many as fit, or 12, 6 or 2, larger the fewer there are, or one wafer per slide, large), the order (as loaded, or the lowest yield first), a **Stacked fails** map first, and whether the wafers' own maps follow it; a **Test value maps** section shows each test's stacked map, or every wafer's. Present and the Save buttons leave the dialog open. A presentation other than Full report is named in its title ("Yield and Why — Lot PROD-LOT-12", "Test report — iddq_uA, Lot PROD-LOT-12"), and the Title field shows the title the report will have. Every Insights chart's ⋯ menu has **Add to report**. Each of your own configurations in the list has ✎ (rename) and × (delete, after asking) buttons. Configurations travel in the settings file. A presentation is laid out for slides (wafermap): short titles with a second line, larger text and charts that fill the slide, at most 8 table rows to a slide, an item's importance and strength as coloured labels, a group comparison of one chart per wafer field instead of tables, and a divider slide per part of a load split by temperature or lot. Each slide holds one section with one sentence; a long table shows its worst 8 rows and says what the rest hold. Save as PowerPoint… writes the same layout.
- **Data colours.** **Colours ▾**, beside Maps | Insights, chooses one of five sets of colours (Classic, Okabe-Ito, Calm, Vivid and Night) for every colour that stands for data: the bin colours, the value colours, yield and pass-rate colours, counts, differences, a split's colours and the tints and bars of the tables and reports. **Reverse gradient** flips the value colours in Test value mode, and **Use colours from bin definitions** switches the colours a definitions file gives. The choice is kept in the map preferences. A saved colour-blind safe bin palette reads as Okabe-Ito. Learn tsmap lesson 02 teaches it.
- **Change colour… on a bin.** Right-click a bin in a map's legend or its chip in a chart's key (or press the Menu key or Shift + F10), and **Change colour…** opens **Bin definitions…** filtered to that bin. **Clear colours** takes the colour off every ticked bin, and an **×** beside a bin's colour takes it off one; each goes back to its colour from the Colours menu.
- **Column filters, filtered exports and Plot columns on the Data tables.** Each column of the Dies, Wafers and Statistics-by-group tables has a filter button (a From/To range for a number, a checklist for anything else); the note names the filters and the rows left, and **Clear filters** removes them. While a filter is on, **Rows: Filtered | All** chooses what **Copy** and **Export CSV** hold, and a filtered file is named with `-filtered`. **Plot columns** ticks columns and opens the plot builder on the chart they suggest, over the filtered rows. Learn tsmap lesson 06 teaches it.
- **Charts zoom.** Scatter, line, control, histogram and probability charts zoom with Ctrl + wheel, a pinch, Shift + drag or the keys, and a bar or box chart with many categories shows a window of them under a scroll bar. Learn tsmap lesson 10 teaches it.

### Changed

- **The top row has fixed places.** From the left: the file or lot, Plot mode, **Colours**, **View**, **Summary**, **Maps | Insights**, **Filter…** and **Reports**, then Expand on a single map. **Maps | Insights** and **Filter…** stay at the same place from the right edge in both views. Button words shorten, then go, as the window narrows, and keep the same state when you switch between Maps and Insights.
- **View ▾** holds the overlays, the legend position, the orientation, the gallery columns and **Select the same dies on every wafer**; **Greyscale** joins **Reverse gradient** in **Colours**. **Reports ▾** holds the Summary report, Data tables and the gallery image. **Layout diagnostics** is listed only while Compact layout is on.
- **Small text is body size where you read or click it.** Links, headings, table column headings and descriptions in the Summary panel and Insights are 12 px; the 11 px size is for counts and short sub-labels. The selected item of tabs and segmented controls reads at 4.5:1 or more in every colour theme.
- **A gallery's fields fit the room.** The identity strip shows as many fields as the row has room for, and a wafer card in its own window keeps its fields apart.
- **Insights bar charts show their values.** Yield by wafer and the bin pareto label the bars; **Columns** on Insights sets the charts per row.
- **Clicking a figure opens exactly the dies it counts** (wafermap): a chart bar, point or cell, a legend entry, a table cell or a Summary panel row opens or shows the dies behind its figure, and the menu names what was clicked. The chart editor offers **Pass / fail**, **Passing dies** and **Failing dies**, and its other controls follow each choice at once.
- **A lot with no limits or pass/fail results has a Tests section in the Insights Overview** (wafermap): **Test shifts in each fail bin** compares the test values of each fail bin with those of the passing dies, beside **Tests by wafer**.
- Changing the colour theme keeps you on the same page, Insights tab and view, with the same selections; the maps and charts are repainted in place.

- **One yield scale in tsmap's charts, heatmaps and Summary strip, and one set of colours for splits.** Yields and pass rates run from dark red and orange to pale blue, in lightness that changes one way only, counts from the quiet card colour to dark red, and a split keeps the same colour in every chart and on the map (wafermap). A wafer is coloured only where colour is the only way to tell wafers apart.
- **The lot's yield is passing dies over tested dies across every wafer** (wafermap): the Summary panel, the Insights Overview and the reports show the same figure as **Bin definitions…**' "Yield for the lot".
- **Two sample lots.** **Load sample data ▾** on the start screen, and the **Sample data** rows in **Open files ▾**, offer **Process corner lot** (PVT-LOT-05, 25 wafers in process splits, with its split file) and **Production lot** (PROD-LOT-12, 25 wafers of 593 dies on four test sites, one STDF file per wafer). The production lot shows the effects a running line sees: an edge leak on three wafers, a scratch, a centre cluster, a reticle defect and a probe site that wears and is cleaned. The process corner lot gains two voltage sweeps with no limits, **Fmax @ 0.65V** to **0.95V** (MHz) and **Iddq @ 0.65V** to **0.95V** (µA), which the Examples draw as sweep charts.
- **The Summary panel and the Insights Overview follow wafermap's new layout**: the lot at a glance, then Worth a look, ranked by the dies each item costs; the Overview in sections Yield, Bins, Tests, Where and Why.
- **Clear files clears the toolbar's file name** along with the lot, so the start screen shows no file.
- **A dialog asks before it discards your changes.** When a dialog holds changes that are not applied yet, closing it with ×, Escape or a click outside asks "Discard your changes?" (**Keep editing** or **Discard**). This covers the test selector, Edit limits, Derived tests, Bin definitions, Splits, the Setup settings dialogs, Colour theme, Reset saved settings, Export or import settings, the column mapping and the wafer labels. **Cancel** still closes at once.
- **A recent file that is no longer there is greyed out.** Each time the recent files are listed (the start screen and **Open files**), an entry whose files were moved, renamed or deleted, or whose drive is not mounted, reads **Not found**, cannot be opened, and keeps its × to remove it. A load whose files are not all where they were stops before reading any of them and names the missing paths.
- **Splits… keeps its changes on Apply, as the other Setup dialogs do.** Assigning, clearing and loading splits, and the **Show split in wafer map labels** box, change nothing in the lot until **Apply**, which names how many wafers changed; **Cancel**, the close button and Escape leave the lot as it was. The log records the applied change.
- **A bin's colour has a swatch and a colour picker.** In **Bin definitions…**, each colour cell shows the colour the bin is drawn in now, as a swatch and in grey in the field when no colour is set; clicking the swatch opens the system colour picker.
- **Learn tsmap lesson 04 follows the Splits dialog's Apply and Cancel**, and lesson 05 gives **Show on map** a slide of its own.
- **Learn tsmap follows the Summary panel and Insights as they are now.** Lesson 03 reads the panel top to bottom (the lot at a glance, Worth a look and its Chart window, the tables behind the headings), lesson 05 the Overview's sections, lesson 06 Test by test, All tests and Statistics **By**, lesson 07 the correlation matrix's three readings, and lessons 00 and 01 the two sample lots, **Definitions file ▾** and **Preferences → Colour theme…**. The tutorial and the user guide describe the same screens, and the user guide has a section on **Presentation…**.
- **The start screen is a welcome.** The app's icon, "Open wafer test data", the formats it reads, **Open files ▾** (the toolbar's menu) beside **Load sample data**, then on the web the line that files are read in the browser and nothing is uploaded, and on the desktop the recent files.
- **tsmap uses the wafertools icon**, the family's one mark: a small wafer map on a blue ground, with green passing dies and one purple failing die. It is drawn pixel by pixel at 16, 24 and 32 px so the dies stay sharp. It is used for the desktop app icons, the web app's install icons and favicons, the toolbar, the start screen, the docs logo and testdata-parser's README. The web app's maskable install icon has a blue ground to match.
- **The test selector's file actions are one menu.** **Definitions file ▾** holds Load definitions… (with your recent files) and Save definitions…; Edit limits… and Derived tests… stay buttons beside it. The confirm button reads "Import 14 tests" on a first load and "Apply to 14 tests" when reopened, and button labels stay on one line.
- **The toolbar leads with the app and the open file.** The app icon sits beside the name, **Open files** is a filled button, and once a lot is open its file name is the toolbar's title, with what it holds beside it. While files are dragged over the window, the whole window shows that it will take them; the dashed frame round Open files and the toolbar's "or drop a file anywhere" hint are gone.
- **The colour theme is chosen in Preferences → Colour theme….** The themes are listed by group; a choice is shown at once, **Apply** keeps it, **Cancel** goes back, and **Clear** returns to Auto. The toolbar no longer has a theme picker.
- **Menu group labels are in sentence case** ("Tests & bins", "Updates", "Recent"), in one style everywhere they appear.
- **The definitions editors fit their tables.** Bin definitions, Edit limits and Derived tests are as tall as their rows, up to the height they had before, so a short table leaves no empty space.
- **The plot modes are named in sentence case** (Test value, Hard bin, Soft bin, Stacked test values, Stacked hard bins, Stacked soft bins), as wafermap names them.
- **Stacked fails plot mode** in the lot's Plot mode menu: one map of the lot, each die position coloured by the number of wafers on which it fails, whatever the fail bin.
- **Every theme's text and input borders meet WCAG AA contrast.** Each text colour reads at 4.5:1 or more on the toolbar, the page and dialogs, and the border of inputs, selects and dialogs at 3:1 or more, in all sixteen themes. The quiet text and borders in Light (and Auto on a light system), Solarized Light and Solarized Dark are noticeably darker or lighter; Dark, Light green, Tokyo Night, Catppuccin Latte and High contrast change slightly. `npm run check:docs` measures every text colour and the input border in every theme.
- **The toolbar menus work from the keyboard.** Setup, Open files, Add files, Help, Preferences and the recent definitions files menu are menus to assistive technology (`role="menu"`, their rows menu items, a toggle row a checkbox item). Focus starts on the first row; the arrow keys, Home and End move between rows, Enter and Space choose one, and Escape or Tab closes the menu with focus back on its button. A greyed row can still be reached, so its hint explains why it is unavailable. This uses wafermap's `wireMenuA11y`.
- **Saved charts are charts throughout the app.** The Insights tab is **My charts**, and its buttons (**New chart**, **Import charts…**, **Export charts…**, **Delete all charts…**), the drill-down menu's **Charts** section, the settings files, the report dialog and the messages about a charts file say chart (wafermap). The command line still takes `--plots`, and the saved file keeps its `wafermap-plots` format.

### Fixed

- **Saved map pictures name their colours** (wafermap): **Gallery image** has the lot's legend and yield above the grid, and a wafer card's **Save image** has a legend beside the wafer.

## [0.2.4] — 2026-11-07

### Changed

- **A lot tested in several sessions is one STDF file per session, in a zip.** An STDF file holds one data stream: one FAR, one MIR and one MRR. `PVT-LOT-05`, `SWEEP-LOT-06`, `EDGE-LOT-01`, `PARAM-LOT-02`, `CLUST-LOT-03` and `HY-LOT-04` ship as `<LOT>.zip` of their session files (`<LOT>_S1.stdf`, …), and so do the docs-site samples `tsmap-edge-ring-lot.zip`, `tsmap-dense-lot.zip`, `tsmap-hy-lot.zip` and `tsmap-sweep-lot.zip`. **Load sample data** opens `PVT-LOT-05.zip`. The generators write the zips through `scripts/lot_files.py`, and `scripts/validate_stdf_atdf.py` checks one data stream per file and every STDF and ATDF inside a zip; `check:fixtures` covers the zips.
- **Several files of one lot open as one load.** When every file names the same lot ID and no wafer ID repeats (a lot's session files, or a zip of them), the wafers keep their own IDs and no wafer labels step is shown. A load from one zip is named after it.
- **The sample lot is judged against one spec.** Program 1.1 (wafers W18 to W22) runs a longer SerDes PRBS pattern and a finer Fmax search, which reads Fmax about 1.5 % lower and costs those wafers about five yield points, under the same test limits as the rest of the lot, so capability, spec yield and limit lines cover every wafer.
- **The lessons, tutorial, user guide and screenshots follow the zipped lots and the sample lot's one spec.** Learn tsmap lesson 01 shows the wafer labels step with W01 of two lots, after loading the two files of one lot without it.
- **`@wafertools/testdata-parser` 0.16.4**, built with parquet 60; `Cargo.lock` matches it.

## [0.2.3] — 2026-11-06

### Changed

- **A wafer opens on what you clicked.** From any chart or table, a wafer opens on the test the chart or column is about, on its bins for a yield (a yield bar, the Yield % column, a row of the Summary panel's Wafer Yield list), and otherwise in the mode the maps are in. A wafer opened from a lot-stacked gallery shows the same kind of measure on its own, never a grey stack of one wafer. A row of the Dies table opens its wafer with the die ringed, on the test whose column you clicked.
- **Worth a look and What stands out list the same items, under a filter too**, so each Chart link in the Summary panel opens its card. A difference in yield between groups of wafers is shown once, in What divides yield, and What stands out, What divides yield and the example plots compare the same fields.
- **A lot-stacked gallery names only what its wafers share**, and says how it stacks in words ("occurrence count"). A filter that keeps nothing says so on the maps as well as in Insights.
- **wafermap 0.40.1.**
- **The documentation site describes each page for search engines**, and the web app's page has a description.
- **The two Mac installers are built on one macOS runner.** Apple silicon, then Intel, in one job, so a release needs one macOS runner and one re-run of that job brings back both installers. The release assets keep their names.
- **Dependabot leaves TypeScript on its current major** until typescript-eslint accepts the next one, since a newer major fails `npm ci` on its peer range.
- **Learn tsmap lesson 03** says where the top item's Chart link opens: What divides yield, for a difference in yield between splits.

## [0.2.2] — 2026-11-06

### Added

- **A new-version notice on the desktop.** A few seconds after start-up tsmap asks GitHub which release is newest and, if yours is older, offers a link to its release page, with **Not now** and **Skip this version**. Nothing is downloaded or installed, and nothing about your data is sent. **Preferences → Check for updates at startup** turns it off, and **Check for updates now** asks on demand.

### Changed

- **Right-click works wherever click does in Insights.** Every chart mark that counts dies opens the same menu on a click and a right-click, heatmap cells and Yield by site included, and What divides yield shows fields that group the wafers identically as one row.
- **What divides yield is easier to read.** One row per field, with the worst and best group's mean yield as two bars, a sentence giving the gap in points and a Clear, Possible or Not clear confidence in place of the three p-value columns; the other measures open under the field. Lesson 05 follows it.
- **The four story sample lots are probed in sessions.** `EDGE-LOT-01`, `HY-LOT-04`, `CLUST-LOT-03` and `PARAM-LOT-02` are written the way a tester writes them: one STDF and ATDF per probe session (`_S1`…), each with its own MIR and SDR, so tester, handler, probe card, operator and test date change between files and not within one. The lot's `.stdf` is those sessions written one after another (its `.atdf` is no longer written, as an ATDF file holds one MIR), `<LOT>.csv` is the same lot as one merged export, and `_splits.csv` carries the fab's split (`_sessions_splits.csv` for the keys a wafer takes when the session files are opened together). Group by now has fields that change the data (a recipe, a probe card, a tester, a process corner), decoys that do not, and, in `HY-LOT-04`, none that do. `PARAM-LOT-02` is 12 wafers, four of each corner; `CLUST-LOT-03` is 8.
- **The desktop app runs under a Content-Security-Policy.** Scripts load only from the app's own files (plus WebAssembly for the parsers), and the app makes no requests to remote hosts from its window; files are still parsed on your machine. The archive and Parquet libraries, and the Tauri crates, are updated to their latest compatible releases.
- **A fuller sample lot.** **Load sample data** is now a full lot of 25 wafers, tested in five sessions that differ in temperature, tester, program revision and burn-in time, so Group by offers eight fields and each one moves the data: the 85 wafers read lower Vth and Idsat and higher leakage, tester B reads Vth about 20 mV high, program 1.1 has tighter limits, and the burn-in wafers fail the memory BIST more. It carries eight functional tests (scan chain, memory BIST, I/O loopback, PLL lock, DDR PHY, SerDes PRBS, JTAG ID, power sequencing) and one probe site that yields lower than the others, so the functional pass-rate, Yield by site and What divides yield charts have something to compare. The lot's yield is 65.6%. The four story lots (EDGE-LOT-01, HY-LOT-04, CLUST-LOT-03, PARAM-LOT-02) are probed on four sites and carry five functional tests, with a weak spot each. The lessons, tutorial, sample-file listings and their screenshots follow the new lots, Learn tsmap gains a Group by any field slide, and the fixture validator checks each data stream of a lot tested in several sessions on its own.
- **The sweeps sample lot is `SWEEP-LOT-06`.** A two-state switching lot with an up and a down sweep over ±2 V, an endurance sweep, seven derived tests and four functional tests; its files are `tsmap-sweep-lot.stdf`, `tsmap-sweep-testdefs.csv` and `tsmap-sweep-plots.json`.
- **CI runs the Rust steps once per commit, with the dependencies unoptimised.** A release's tag build skips them, since the commit's push to `main` has run them; the standalone `cargo check` is gone, since `cargo test --workspace` builds the same crates; and CI's own cargo settings (`.github/cargo-ci.toml`) keep the dependencies at opt-level 0, where a local `tauri dev` builds them at 3. A step prints why cargo rebuilt a crate.

## [0.2.1] — 2026-11-01

### Added

- **More Insights charts.** **Tests by wafer** (or by group) at the top of Distributions, a grid of the tests whose wafers differ most in z-scores; **Yield by site**, when a lot was tested on more than one site; **Re-probed dies**, by ring and wafer, when a lot has re-probed dies. The box plot can be drawn **By radius**, the value histogram as a **Cumulative** curve, and the test scatter has **Log X** and **Log Y**.
- **Fails together and Within groups on the correlation matrix.** **Fails together** shows which tests fail on the same dies; with Group by on, **Within** takes each group's mean off first, so a difference between groups is not read as a link between tests.
- **Save data as CSV and Copy data in every chart's ⋯ menu.** The numbers behind a chart, as a file or as text to paste into a spreadsheet.
- **A My plots | Examples switch.** Examples shows one plot of each chart type the lot can show, marked as examples and not saved; **Add to my plots** keeps one, and **Add all** keeps the rest and shows My plots, with an Undo. It replaces **Add examples**.
- **An `llms.txt` for AI assistants.** A plain-text map of tsmap's documentation, lessons and glossary, with the points that decide how results are read (pass bins, pooled and mean yield, retest policy, edge exclusion), published with the docs.
- **A JSON view in the Filter window and the plot editor.** The filter, or a plot, written as text to edit, paste or copy, with suggestions for its keys, the lot's fields and tests, and the values a field takes. **Sweep** is a chart type of the plot editor.

### Changed

- **The support page offers GitHub Sponsors as well as Ko-fi.** **Help → Support tsmap…** opens the same page; companies can now sponsor monthly from their organisation's GitHub account, and individuals can use either.
- **Charts that read better.** Heatmaps have a line between cells, a frame and a tick for each row and column; a control chart's legend picks out the chosen wafers; the difference map fills its card and its expanded window; a name written in capitals, such as `TEMP`, is labelled as written.
- **Overview and Distributions are laid out in sections.** Worth a look comes first, then What divides yield, then the standing cards; Distributions has one **Test** menu, under Test by test, for every card below it. Ring yield and Quadrant yield are views of the "by wafer" cards, chosen with **Heatmap | Diagram**.
- **Learn tsmap covers all of these.** Lessons 05, 06, 07, 08, 10 and 11 gain slides for the new charts and views, and the screenshots follow the new layout.

## [0.2.0] — 2026-10-28

### Added

- **Right-click the log for Select all and Copy all.** The menu opens where you click in the log panel; **Copy all** puts every entry on the clipboard, one per line, ready to paste into a bug report.
- **Bin definitions are edited in a table.** **Setup ▾ → Bin definitions…** lists every hard and soft bin the lot has, with its die count, a name, a pass toggle for hard bins and a colour. Edited rows are marked and each has a **Revert** button; ticked rows can be marked pass or fail together. **Load…** reads a definitions file into the table as edits, so it can be checked before **Apply**. A changed pass flag shows the lot's yield now and with the new pass bins, asks for confirmation and is logged; the die counts and yield are the map's own (retests by your policy, partial and edge-excluded dies left out). It applies to every loaded file, including a file that stated its own pass bins, and a bin the files disagreed about reads **Mixed** until you choose Pass or Fail for it.
- **Saved settings can be exported and imported.** **Preferences → Export or import settings…** writes the saved column mappings to a JSON file and reads one back, merging layout by layout without a reload, and does the same for the theme, wafer-map preferences, pinned tests, saved plots and filters, remembered test selections and setup values. A settings import lists what the file holds and what each item replaces, takes only what is ticked, and reloads tsmap. Recent files, recent definitions, split assignments, the last folder scan and the timing switch are never exported, and a value tsmap cannot read is left out with a message. An edge exclusion is only imported with a wafer diameter to apply it to, and layouts saved for a file with an unnamed first column export and import like any other.
- **One setup file for the lot-independent settings.** **Setup ▾ → Setup file…** saves and loads the wafer diameter, edge exclusion, reticle, retest policy and value filter as a single `setting,value` CSV, with recently used files behind the ▾, and **Help → Definitions file formats…** saves an example. A load changes only the settings the file states and applies at once; `--setup <file>` applies one for a launch without remembering it, before the individual flags so a flag still wins, and works on its own against an open window.
- **Name the bins in the column mapping.** For CSV, JSON and Parquet, **Name bins…** next to the Pass bin(s) field opens the bin table over the bins found in the sample of rows the mapping window holds: names, colours and pass flags can be set before the file loads, a rare bin missing from the sample can be added by number, and the Pass bin(s) field follows the pass flags. Bins in the table keep their order when one is added or a file is loaded into it.
- **Edit limits, units and type in a table.** **Edit limits…** in the test selector opens every listed test with its name, test, spec and validity limits, units and type. The Data column marks a row that differs from the data file; a blank cell means the data's own value, and typing the data's value back removes the change. **Use the data's values** discards the changes on ticked rows. A low limit above its high limit is refused, and the changes take effect when the tests are imported.
- **Derived tests are written in the app.** **Derived tests…** in the test selector opens a table of them: add a test (it takes the next unused number from 910001), edit its name, expression, units, limits and type, or delete it. Each expression is checked as it is typed by the rules the map is built with (the new `checkDerivedExpression` in wmap), the **Check** column says what is wrong and where, **Reads** lists the tests it depends on, and Apply is refused while a test would be dropped, including one that reads a listed test that is not selected for import.
- **`--bins <file>`.** Lays a bin definitions file over the names, pass flags and colours the data file supplies, in the same way as Load then Apply.
- **Wafer geometry from a file's columns.** In a CSV, JSON or Parquet file, columns headed **Wafer diameter**, **Die width**, **Die height**, **Wafer flat**, **Centre die X/Y** and **X/Y increases** (the labels a die-list export writes, or the STDF names) now draw the map the way an STDF file's wafer configuration does. A size needs its unit (`300 mm`); wafers that disagree use the first wafer's value, and the log says what was read, skipped or in conflict.
- **Pinned tests are remembered.** The ☆ on a row of a chart's test picker pins the test to the top of every picker; the pins are kept between sessions and listed under **Help → Reset saved settings…** as "Pinned tests".
- **The test selection is remembered per test program.** Confirming the test selector keeps the choice for that set of tests; the next lot with the same tests opens the selector on it, and the log says so. A lot with a different set of tests (another program, or a revision that adds or drops one) starts empty, and a `--tests` list takes precedence. Listed under **Help → Reset saved settings…** as "Test selections".
- **Keyboard shortcuts.** **Help → Keyboard shortcuts…**, or the **?** key anywhere outside a text field or an open window, lists the keys for maps, windows and menus.
- **Support tsmap.** **Help → Support tsmap…** opens the project's [support page](https://wafertools.github.io/support/) (Ko-fi), which About tsmap also links to. The published `@wafertools/testdata-parser` package lists the same page as its `funding` link.

### Changed

- **A Preferences menu, and a clearer Help.** The gear beside Help is **Preferences**: Export or import settings…, Reset saved settings…, File associations… (desktop) and a Troubleshooting switch, all available with nothing loaded. Help keeps the User guide, Keyboard shortcuts…, Definitions file formats…, Support and About. **Setup ▾** is unchanged and now ends with **Setup file…**, the file of its own values.
- **"Log phase timings" is "Record load timings", under Troubleshooting.** The switch is described as for bug reports only: it adds a timing line to the Log panel at each stage of a load, to copy into a report about a slow load, and the log line when it is switched on says so. It is listed under that name in **Preferences → Reset saved settings…**.
- **The saved-settings file no longer carries the setup values.** The wafer diameter, edge exclusion, reticle, retest policy and value filter travel in the setup file only, so no value is in two files; a settings file that holds them is told to use the setup file.
- **The four sample lots come in different wafer and die sizes.** EDGE-LOT-01 is a 300 mm wafer with 10×8 mm dies (799 dies a wafer), HY-LOT-04 150 mm with 10 mm dies (145), CLUST-LOT-03 200 mm with 8×6 mm dies (581) and PARAM-LOT-02 300 mm with 5 mm dies (2,709), so the samples cover a sparse wafer and a dense one. Each file records its wafer diameter and die size in the WCR. Each lot keeps its failing share and pattern at its size: the edge ring is found on every wafer of EDGE-LOT-01, and the published edge-ring, high-yield and dense sample files are the regenerated lots.
- **Open files and Add files are menu buttons.** Each opens its choices straight away: *Choose files…*, *Scan a folder…* and, on the desktop, recent files. The ▾ no longer sits beside a button that skips the menu. The start screen says that a folder can be dropped onto the window on the desktop.
- **Learn tsmap is thirteen lessons and a glossary.** Insights and Your own plots are each split in two, so the lessons run 00 to 12. Each lab opens its lot by link and ends with a *Check your results* slide, sample files for every lot a lesson names are published, a glossary page explains the terms, and the index groups a core path from the rest. The index and lesson 00 open on the sample lot, screenshots are retaken at a larger, readable size, and full screen carries over from one lesson to the next.
- **Build and test tooling is current.** Vite 8, Vitest 5, TypeScript 6 and Tauri 2.12 (the Tauri crates and JavaScript packages on the same minor version), with vulnerable transitive packages in the slide tooling overridden. The deep-link plugin stays on 2.6.1 until a fixed 2.6 release is out.
- **Easier-to-read lesson slides.** In the Learn tsmap slides, each row of a two-column table has a rule under it, a bold left cell and an arrow into the right cell. A bullet that starts with a numbered badge uses the badge as its marker and wraps under its text, the badge no longer leaves a gap before a comma, and slides with no screenshot set their text larger.

## [0.1.49] — 2026-10-22

### Added

- **A choice of which result counts for a retested die.** **Setup ▾ → Retests…** sets whether a die position probed more than
  once is represented by its last result (the default), its first, its best (a pass over a fail, then the lower hard bin) or its
  worst. It applies to every wafer loaded, at once and without reloading, reaches the map, yield, findings, Summary panel,
  Insights, tables and exports, is remembered between sessions and is listed in **Help → Reset saved settings…**. `--retests
  <last|first|best|worst>` sets it for one launch; `--ret` is now ambiguous between `--reticle` and `--retests`.
  `sample_data/RETEST-LOT-07.csv` (and the web page's `tsmap-retest.csv`) also re-probe a few passing dies and give some
  recovered dies a third probe, so each choice gives its own yield.

- **Learn tsmap: short lessons with labs.** Eleven slide decks in `docs/learn/`, built with Marp and published under
  `/tsmap/learn/`, take a new user from what a wafer map shows through loading data, reading maps, findings, the lot view,
  Insights, correlation, drilling into dies, plots, unusual wafers and automation, each ending with a lab in the web app.
  The index gives each lesson's reading time, worked out from its text. Screenshots come from scripted runs against the
  web build (`npm run lessons:shots`), which stop at the named beat when a selector or check fails, with callouts drawn
  from the live layout by a new `callout` step. `npm run lessons:check` reports every control in the recorded interactive
  surfaces, and every section of the two user guides, the chart reference and the glossary, that no lesson covers or
  excludes.

- **Two more samples on the web page.** `tsmap-single-wafer.stdf` is one wafer, as many testers write them, and
  `tsmap-coordless.stdf` holds a positioned wafer, a mixed one and one with no positions at all.

- **The MIR's code fields are read.** Test station, test mode, retest code, protection code, burn-in time and command mode come
  in from STDF and ATDF files with the other MIR fields, shown as the file has them (a code means what a site says it means),
  and are Group by choices when they vary between wafers. A blank code, or a burn-in time of 65,535, is left out as not given.

- **The equipment a file's SDR names is read, for STDF and ATDF.** Handler or prober, probe card, load board, DIB, cable, contactor,
  laser and extra equipment (each a type and an ID) come in for the wafers of the SDR's probe head and site group, and are Group by
  choices when they vary. A wafer whose WIR names no site group gets what every SDR of its head agrees on. The probe head and
  site group of each wafer are attributes too, and the file filter shows the equipment every SDR in a file names alike.

### Fixed

- **A wafer added with Add files is labelled with its lot**, `EDGE-LOT-01 · W03` beside the `EDGE-LOT-01 · W01` already shown,
  as the wafer labels step would name it. A file with no lot ID keeps its own wafer IDs.
- **The toolbar counts every file a lot came from**, including files added later: three files read "3 files", not the count
  of the first load.
- **A scanned folder lists its files by name**, in the file filter and in the order a load takes them, rather than in the
  order the platform returned them.
- **The Help button says it opens a menu** to screen readers, and the four Save template… buttons in Definitions file
  formats… each name the file they save.

- **An ATDF site description is read as the specification lays it out.** The site numbers are the one comma-separated field
  (`SDR:2|4|5,6,7,8|…`), and the equipment fields after it are equipment, so an ID that happens to be a number is not a site.

### Changed

- **The bundled STDF and ATDF sample files follow the specifications.** Each carries what the specs require of a data stream (the
  part count and master results records), the equipment its SDR names, and, in the four sample lots, the wafer geometry and named
  bins. A PTR's reserved OPT_FLAG bit is set, an ATDF file's FAR names the ATDF version, and its MIR, WIR and WRR carry the required
  fields and times. The EDGE, HY, CLUST and PARAM lots are cut from the current wafermap example data (tests Iddq, Vref and Fmax,
  with one-sided limits). `scripts/validate_stdf_atdf.py`, written from the two specifications and sharing nothing with the parser,
  checks every generated file (`npm run check:fixtures`, part of `npm run verify`); the generators share one set of record builders
  (`scripts/stdf_spec.py`, `scripts/atdf_spec.py`).
- **Every wafer attribute is a Group by choice, except the wafer-configuration sizes and orientation.** Tester serial number,
  facility, floor, program revision, exec type and version, flow, spec, family, date code, process, design revision and the
  rest of the MIR appear in Group by, Compare by and "What divides yield" whenever they vary. The per-wafer start and finish
  times group by day, and every field has a plain label.

## [0.1.48] — 2026-10-20

### Added

- **The filter is remembered, and filters can be saved by name.** The Filter window's conditions, on or off, are kept on
  this machine and applied to the next lot and after a restart, beside the saved plots and never inside an exported plots
  file; the same filter now applies to the map and the gallery as well as Insights. Filters saved by name are kept the same
  way, and **Export…** / **Import…** in the Filter window move them as a `wafermap-filters` file through the native file
  dialogs. **Help → Reset saved settings…** lists both.

### Fixed

- **A compressed file whose name does not say so opens on the desktop.** A gzip or bzip2 file named `.stdf`, `.csv` or
  the like is recognised by its first bytes on the desktop's file path, as it already is in the web build, for the
  full parse, the filtered parse, the test-name scan, the file-filter scan and the CSV preview.
- **A damaged `.gz` file fails with `gzip-invalid`.** The size a gzip file states in its last bytes is used to reserve
  memory only up to 64 times the compressed size; beyond that the reader grows the buffer as it reads.
- **A tab- or `;`-separated CSV whose only commas are thousands separators reads its numbers with a decimal point.**
  A cell such as `1,234` or `12,500` reads as well as a thousands group, so it does not decide the decimal mark; a
  file is decimal-comma when its other cells (`0,25`, `12,5`) say so.
- **"Subdivide file by" is ignored only for a column that leaves about one die per subdivision.** A file with no wafer
  column can subdivide by the column that names its wafers, however many there are. A subdivision is dropped, with
  the `subdivide-ignored` warning, when it gives more than 25 per wafer and fewer than five dies each on average.

## [0.1.47] — 2026-10-13

### Added

- **Filter files shows "Reading name.zip…" while it expands an archive.** The load indicator names the archive until the file
  list is ready, since a large archive can take a few seconds before the dialog opens.
- **The phase-timing log covers the file filter.** With **Log phase timings** on, Filter files logs the time to expand archives,
  to scan the files (with each format's file count, summed time and slowest file) and to build the table.
- **A pass/fail column in a CSV, JSON or Parquet file is a functional test.** The mapping dialog has a **Pass/fail test** role, chosen
  automatically for a column of `PASS`/`FAIL` or `P`/`F`; each die records a verdict for it (a blank cell records nothing), and it is
  listed under Verdicts and Functional with the functional tests of an STDF file. A die-list export re-imports with its `Test 2001`
  column as a functional test, with the same pass and fail counts.
- **European-format CSV files read as numbers.** A `;`- or tab-separated file whose numbers are written with a decimal comma
  (`0,25`, `1.234,5`), as a European-locale export is, loads its test values and limits as numbers. The decimal mark and delimiter
  are detected once from the start of the file and used by both the mapping dialog and the parse, so the dialog recognises those
  columns as tests. The desktop and web builds read a CSV's delimiter (`,`, `;` or tab) the same way.
- **bzip2-compressed files open.** A `.stdf.bz2`, `.csv.bz2` or any other supported format compressed with bzip2 opens as a `.gz`
  does, from the file dialog, a folder scan, a `.zip` or the command line, on the desktop and the web build. The parser's
  bytes entry points, including the filtered STDF and ATDF parses, unwrap gzip and bzip2 alike; a damaged bzip2 stream fails
  with the error code `bzip-invalid`.
- **The desktop app parses STDF files from disk as it reads them.** The full parse, the filtered parse, the test-name scan and the
  file-filter metadata read a file's records in turn rather than loading the whole file first (through the gzip or bzip2 decoder for a
  compressed file), so a parse peaks at about half the memory: 0.65 GB rather than 1.3 GB for a 670 MB lot.
- **The web build holds less memory unpacking a compressed file.** A gzip file is unpacked into a buffer of its stated size rather than
  one grown by doubling, and the compressed copy is freed before the parse: a 185 MB `.stdf.gz` of a 670 MB lot peaks at the same
  1.5 GB as the plain file rather than 2.2 GB.
- **Test limits read as they were written.** An STDF file stores limits as 32-bit floats, so a limit of 1.6 arrived as
  1.600000023841858. The test selector and the limit-mismatch message show such a limit in its shortest exact form (`1.6`);
  pass/fail judgement and saved definitions keep the exact stored value.
- **A CSV test column that is not numbers is reported.** When cells in a column mapped as a test do not read as numbers, the load
  logs a `values-not-numeric` warning naming the column and how many cells were skipped, as a Parquet load does.

### Changed

- **Every wafer-map preference is remembered, not just the colours.** Overlays (rings, quadrants, die labels, reticle grid,
  XY indicator, axis labels), legend position, number format, failing-die hatching, colorbar range and the Insights charts'
  axis settings are kept across loads and restarts, alongside the colour schemes already kept. A rotation or mirror, the
  compact layout and log scale are not: they belong to the data on screen, so the next lot opens without them. The saved
  colour choices carry over. **Help → Reset saved settings…** lists them as "Wafer map preferences".
- **wmap decides when test-value findings run, and its Findings panel offers them.** tsmap no longer estimates the cost
  itself: wmap runs the regional test-value comparisons when the load is small enough to take about a second, and otherwise
  its Findings panel says they are not included, with the tests, dies and expected time and an **Analyse** button, which
  analyses every wafer of the lot at once. The **Setup ▾ → Show test-value findings** item is gone. Analysed findings stay
  for the rest of the load, and the log notes them. A lot is analysed through wmap's own lot analysis, which yields to the
  browser between wafers, after its wafer maps are built ("Building wafer maps", then "Analysing wafers").
- **Subdividing a file by a per-die column is ignored, with a warning.** If the chosen "Subdivide file by" columns would give more than
  25 wafers per wafer in the file (a measured value that differs on every die, say), the file loads without subdividing and a warning
  names the column. The mapping dialog's hint reads "differs on every sampled row" for a column whose sampled values are all distinct.

- **A test number written into a column header is used as the test number.** `Test 2001` is test 2001 and `test_07 (mV)` is test 7, as a
  header that is itself a number already was. It applies when every test column has exactly one number and no two are the same;
  bracketed text such as units is ignored, and a number that is part of a quantity (`Gain 3dB`, `Vdd 1.8`, `Vdd 2`) does not count:
  it names a test only when it stands alone or follows a test word (`Test 2001`, `test_07`, `T123`, `#5`). Otherwise
  the columns are numbered as before. A saved test list or override for a file whose columns are now numbered this way refers to the
  earlier numbers, so choose them again for that file.

- **The Summary panel opens from a labelled Summary button above the map**, in place of the toolbar icon, and closes from its own
  header. Every row in "What stands out" shows its dies on the map when clicked; the Findings section's Kind and Region dropdowns and
  Detail modal are replaced by its severity chips, and the reports link each item to its evidence.
- **Spatial patterns and findings come from wafermap 0.35.1's detection.** Scratches are recognised at any angle and donuts by their
  radial profile, a cluster is judged by its size against random placement, and a region is compared only with the regions that are
  not themselves deviant. Quadrants hold equal shares of the dies, which can move a quadrant yield by up to two points on a wafer of a
  few hundred dies. A map of data with soft bins only opens in soft-bin mode.
- **Reticle grid, status columns and limits read across rows.** The Reticle grid stays hidden once hidden from Overlays ▾ until a
  reticle is set again; Reticle… and Exclude values outside limits… can be set before a file is loaded; clearing the reticle needs
  every field blank, the corner die included. A `PASS`/`FAIL` column named for a status or grade stays Display info. A JSON float
  `1.0`/`0.0` and a CSV `1.0`/`0.0` are verdicts. A limit blank on a test's first row is taken from the first later row that has it, and
  `lo_valid`, `hi_valid` and similar spellings are recognised as validity limits.

## [0.1.46] — 2026-10-09

### Added

- **Validity limits, and Exclude values outside limits.** A long-format CSV, JSON or Parquet file, or a test-definitions file, can carry
  validity limits (`lvl`/`uvl`, saved as `loValid`/`hiValid`): the range a real measurement lies in, a third kind beside the test and
  spec limits. They can be mapped in the column mapping. **Setup ▾ → Exclude values outside limits…** chooses which limit set a value
  must lie inside to be used: validity limits (the default, which only affects tests that have them), spec limits, test limits, or off.
  An excluded value is treated as missing in the map, statistics and charts, and counted wherever a population is shown. Bins and the
  tester's recorded pass/fail are unchanged. An override's validity limits follow its units when they are converted.
- **A sample lot with validity limits.** `sample_data/VALID-LOT-09.csv` (written by `scripts/generate_validity_csv.py`) is a long-format file with test
  limits and validity limits in which a few readings per test are tester clamps, so **Exclude values outside limits…** has something to exclude. It and the
  retest and multi-project samples are also available to download from the web page, and the user guide has a table saying what each sample file shows.
- **Validity limits in a test-definitions file.** The `loValid` and `hiValid` columns (or `lvl` and `uvl`) are documented beside the test and spec limits, and
  the user guide and use cases explain Exclude values outside limits.
- **The limit set is listed in Help → Reset saved settings….** The choice made in Exclude values outside limits is remembered between sessions, like the reticle, and
  can be forgotten from the same dialog.

## [0.1.45] — 2026-10-06

### Changed

- **A wafer attribute has one name, and Group by offers only the worthwhile ones.** tsmap's table of known fields (names, which are
  worth grouping on, which are dates) now reaches Insights as wafermap's `attributes` option, so the header strip, Group by, the
  plot fields, the Wafers table and the file filter all call a field the same thing (**Part type**, **Program**, **Test date**…).
  Fields tsmap lists as reference material (program revision, tester details, the wafer-configuration sizes) are no longer offered as
  plot fields or Group by choices, though they still show on the strip and in the Wafers table. The duplicate facet table in
  `metadata.ts` that nothing used is removed.

### Added

- **Reticle…, in Setup ▾.** Give the stepper field's width and height in dies (and, if die (0, 0) is not at a field corner,
  the die that is) and every wafer draws the field grid, shows each die's position within its field in the tooltip, and is
  checked for failures that repeat at the same place in every field: reticle-position findings appear in the Summary panel.
  `--reticle 4x3` (or `4x3@1,0`, with die (1, 0) at a field's corner) sets it for one launch, and a launch with only `--reticle`
  applies it to the open lot. The grid is on once a reticle is set, and **Overlays ▾ → Reticle grid** hides it. The setting applies to every wafer, is
  remembered between sessions, and is listed in **Help → Reset saved settings…**. **Clear** removes it.
- **Sample files for retests, multi-project wafers and spec limits.** `sample_data/RETEST-LOT-07.csv` (dies probed twice; the
  log says how many positions were retested), `sample_data/MPW-LOT-08.csv` (a multi-project wafer, where **Overlays ▾ →
  Compact layout** is offered) and `sample_data/PVT-LOT-05_testdefs_spec.csv` (test limits and spec limits on the same tests,
  loaded from Setup ▾ → Tests…). `scripts/generate_retest_csv.py` and `scripts/generate_mpw_csv.py` write the first two.

## [0.1.44] — 2026-10-06

### Added

- **Delete all plots… on the Plot tab.** It removes every saved plot, sweeps included, after asking you to confirm (the question says
  how many, and that Export plots… first keeps a copy). Undo restores the whole list for ten seconds.
- **Your plots are kept.** Insights has a **Plot** tab, a chart builder (see wafermap's guide for how it works), and tsmap
  remembers the plots you build across loads and restarts, on this machine, and offers them in the right-click menu on a
  selection or a wafer. A plot is a recipe with no lot in it, so it draws again on the next lot; one whose test is not in
  the open lot stays in the list, dimmed, with the reason. **Export plots…** and **Import plots…** (the desktop app uses
  its native dialogs) move a set of plots between machines. They are listed in **Help → Reset saved settings…**.
- **The desktop window reopens where you left it.** Size, position and maximised state are remembered between launches,
  using `tauri-plugin-window-state`. A first launch is unchanged (centred, 80% of the screen), and a saved position on a
  monitor that is no longer connected is ignored. The state is a file in the app's configuration folder, not part of
  **Reset saved settings…**.

### Breaking

- **Sweeps are plots.** A sweep is a card on Insights' **Plot** tab (**+ New sweep**, with a sweep editor that draws the
  curve as you type), kept, exported and imported with your other plots, so it stays defined across loads and restarts.
  The **Sweeps** tab and **Setup ▾ → Sweeps…** (Save, Load, Clear) are gone; a sweeps file loads through **Import
  plots…** or `--plots`, and Help → Definitions file formats… saves a plots template with an example sweep.

### Changed

- **`@wafertools/testdata-parser` 0.15.0.** `parquet_distinct_count` takes a third argument, `blankIsAValue`, which every caller states
  (a wafer count skips empty rows; checking that a column is constant counts them, because a column that is "25" in some rows and empty in
  the rest is not constant). A Parquet preview takes the first row of up to twenty later row groups and never repeats a row the first five
  already read. Published before this release and pinned at `^0.15.0`.
- **The sweep sample's sweeps are a plots file.** `sample_data/SWEEP-LOT-06_plots.json` replaces `SWEEP-LOT-06_sweeps.json`
  (the generator writes it); import it from the Plot tab or open the sample with `--plots`.
- **`--plots <FILE>` adds a plots file's plots to the saved ones.** It takes what **Export plots…** writes, or a sweeps
  file, and replaces a saved plot with the same id so launching with the same file twice leaves one copy of each.
  `--sweeps` is the same flag, and `--s` is still ambiguous between `--splits` and `--sweeps`. A sent-to-a-running-tsmap
  launch with only `--plots` redraws the lot already open.
- **The user guide names the Summary panel's Data tables button** (wafermap's "View die list" became "Data tables", with
  Statistics, Dies and Wafers tables and Copy), in place of a Setup ▾ entry the guide described but the app does not have.
- **A very large table export is written to disk as a stream.** A lot's die list at hundreds of thousands of dies is
  saved in pieces rather than built as one string in memory, and the page stays responsive while it is prepared. The
  desktop app's file permissions gain `fs:allow-open` and `fs:allow-write` for this.
- **The "No X/Y columns assigned" and "Long-format CSV detected" confirmations are standard dialogs.** They take
  focus when they open, keep Tab inside, return focus on closing, and close on Escape or ✕ (as Cancel) without
  closing the column mapping dialog behind them.
- **A small lot imports every test without the test selector.** When tests × dies is within the import-everything
  budget (the bundled sample is far under it), the selector is skipped and the log reads "N tests imported", with a
  pointer to **Setup ▾ → Tests…** for filtering afterwards. Larger lots, a `--tests` file, and "scan all files" keep
  the selector.
- **`--wafer-diameter` and `--edge-exclusion` apply to the session only.** They no longer overwrite the geometry saved
  from the Diameter & edge exclusion… dialog, which is used again at the next launch without the flags.
- **The file filter shows Format beside Name, and Size beside Modified.** Both come ahead of the lot fields, which can
  be wide enough to push them off screen. Format still appears only when a scan holds more than one.
- **The column mapping dialog shows a value count only when the sample proves one.** The hint beside a metadata column's
  **Subdivide file by this column** option reads "(N values in sample)" when the sampled rows differ, and is
  absent otherwise, since a few rows cannot show that a column is constant across the file.
- **CSV, JSON and Parquet previews read rows from throughout the file.** The column mapping dialog and the file filter
  see the first five rows and up to twenty more spread evenly through the rest, so a column that changes partway
  through shows as varying. CSV is read by seeking, so large files cost no more to scan; a gzipped
  CSV and a Parquet file with a single row group keep just their first rows.
- **The file filter checks Parquet columns exactly.** A column whose sampled rows agree is confirmed against the whole
  column, which Parquet can read without reading the rest of the file.
- **The file filter says where CSV, JSON and Parquet values come from.** A note above the table explains that columns
  are read from sampled rows and lists the columns left out as blank or varying. A value read from a sample that does
  not cover the whole file is followed by "(first rows)"; the lot column is shown as before.

## [0.1.43] — 2026-10-02

### Added

- **Compact layout for multi-project wafers.** The wafer map's **Overlays** menu has a **Compact layout** row, offered
  when the occupied columns and rows repeat at a regular pitch: the empty rows and columns are removed and each
  group of dies is outlined, so a sparse reticle layout fills the map. Every die is still drawn and counted, and
  hover text and axis labels give original die coordinates. In a gallery all cards share one layout and are as tall as
  it needs. (wafermap)
- **Layout diagnostics.** A **Layout diagnostics** row in the same menu shows what the layout detector saw as counts and
  scores only, with **Copy** and **Save as file**; Save as file uses the native save dialog. (wafermap)
- **An Axis labels row in the Overlays menu** shows the die-coordinate labels all the time or hides them; in the compact
  layout they mark each group of dies. (wafermap)
- **Rotating or flipping a map switches the XY indicator on**, so the direction of the die coordinates is visible;
  it stays on until switched off in the Overlays menu. (wafermap)
- **A wafer opened in its own window widens for the Summary panel**, so the map keeps its size. (wafermap)
- **A lot's yield or a test's mean can be flagged as drifting across the wafers**, listed as a **Watch** line in the
  Summary panel and the lot report for lots of five or more wafers. (wafermap)

### Changed

- **The Summary panel opens with "What stands out"**, a headline and up to three items ranked by the dies each costs,
  and the HTML reports open with the same section in a new layout; a click on a finding in a report opened from the
  panel shows it on the map. Findings use "Minor" for the weakest severity. (wafermap)
- **Lot findings decide a repeated spatial pattern from the whole lot**, merge adjacent regions into one finding
  ("Sectors E–N"), and name outlier wafers by one rule shared with the Wafer Yield list. Findings and their counts can
  change. (wafermap)
- **The report builders load when a report is opened**, taking about 10 KB gzipped out of the initial download. (wafermap)

- **Column mapping skips columns that are recalculated on load.** `Ring`, `Quadrant`, `Edge excluded` and a
  derived test's `[derived from …]` column start as "— ignore —", and the row says why. They are matched by their
  words, not an exact spelling, and any other role (for example Display info) can be chosen instead.
- **A role that takes one column is given to the best match only.** When two columns look like the same role, the
  stronger match keeps it (the earlier column on a tie; a bare `bin` yields to `Hard bin`, `hbin` or `h-bin`) and the other becomes Display info with a note, so the dialog
  opens in a state that can be confirmed.
- **Run conditions and provenance are detected as Display info when numeric.** Test and chuck temperature, operator,
  program, recipe, burn-in and stress time, slot, station, revision and similar no longer come in as tests.
  `Sub Lot`, `Wafer Slot`, `Wafer Notch` and a bin's name or description are not taken as lot, wafer or bin columns.
- **The mapping dialog says when a saved mapping is in use,** and "Reset to auto-detected" is available only when
  the dialog differs from detection.
- **More X/Y names are recognised:** `chip_x`, `position_x`, `X Coordinate`, `Y Row` and their Y equivalents.

## [0.1.42] — 2026-09-27

### Breaking

- **`@wafertools/testdata-parser`: the parse functions return a columnar buffer.**
  `parse_stdf`, `parse_atdf`, `parse_csv`, `parse_json`, `parse_parquet`,
  `parse_stdf_filtered` and `parse_atdf_filtered` return a `Uint8Array`: typed columns
  (positions, bins, site, one column per test), each on an 8-byte boundary, followed by a JSON
  header holding everything a `ParsedStdf` holds except the dies, and its length. `decodeParsed` from
  `@wafertools/testdata-parser/columnar.js`, shipped in the package, turns it back into a
  `ParsedStdf`; `decodeColumns` from the same module keeps each wafer's records as columns,
  in the shape `@wafertools/wafermap` accepts as `results` (`DieColumns`), with no object per
  die. The Rust API still returns `ParsedStdf`, and `columnar::encode_columnar`
  produces the buffer. Test values are sent as 32-bit floats when every value in the column is
  exactly representable as one (STDF readings are), and as 64-bit otherwise, so no value
  changes. Both decoders refuse a buffer from a different format version, and one whose
  header places a column outside the column data or across another column.

### Changed

- **`@wafertools/testdata-parser`: `decodeParsed` checks the buffer's layout.** Every column
  must lie inside the column data and no two may share bytes; a buffer that breaks either is
  refused with an error, rather than decoding as plausible but wrong values.
- **Maps open in select mode, and selections fade the rest of the wafer.** A drag on a map
  selects dies (hold Space and drag, or choose Pan, to pan); clicking the only selected die
  again clears the selection. Selected dies and a finding's dies keep their colours while the
  rest of the wafer fades, with an outline round them. The legend filters to several bins at
  once with Ctrl/Cmd+click, and a finding about a bin filters the legend to it. (wafermap)
- **Lot findings test regional patterns on all wafers' data together**, reporting "higher on
  N/M wafers, all wafers' data combined"; edge-only bins, yield losses under 20 points and
  fragmented edge rings are reported. Findings and their counts can change. (wafermap)
- **Test-value findings are included automatically on larger lots.** tsmap estimates the regional
  analysis at 0.7µs per wafer × die × test, matching wmap's figure for WebKit (the desktop engine),
  where the analysis now runs two to three times faster. Lots estimated under about a second get
  the findings with no prompt; above that the Findings list still offers them with an **Analyse**
  button.
- **Large lots load in the browser build, and every lot takes far less memory.** A lot is held
  as columns from the parser to wmap, with no object per die: the parser worker transfers its
  buffer to the page instead of copying the lot, and wmap builds the maps from the columns. A
  341 MB STDF of 266,325 dies parses in about 6 s and holds about 330 MB in Chrome after the
  load-time analysis; the desktop app's webview holds about 1.2 GB with the gallery shown, where
  it held 4.1 GB.
- **A lot's test columns take up to half the memory.** Tests with values on the same dies share
  one list of those dies, so a lot where every die has every test holds one per wafer instead of
  one per test: 41.5 MB → 22.6 MB for a 10-wafer ATDF. `decodeColumns` returns the shared arrays,
  which are read-only.
- **Large lots load much faster.** On the 266k-die STDF the desktop app on Linux goes from
  starting the parse to a finished gallery in 15 s, where it took 36 s: parse 9.4 s to 3.4 s,
  analysis 14.2 s to 2.9 s. In the browser build, parse 8.8 s to 5.7 s and analysis 8.8 s to
  5.9 s in Chrome.
- **The browser version opens lots of about 60 million test values** (dies × selected tests), for
  example 1,200,000 dies with 50 tests; it stopped at about 200,000 dies. The test selector's warning
  counts test values, so selecting fewer tests clears it. A file past the limit fails with a message
  saying the browser version ran out of memory and what to do, instead of a parser error.
- **`@wafertools/testdata-parser` needs about half the memory while it parses**: a die's test
  values are held as a compact list rather than a hash map, and a CSV is read record by record
  without copying the file. A 1,000,000-die × 50-test CSV peaks at 2.2 GB of WebAssembly memory,
  where it needed 4.0 GB, and a 1,500,000-die one now parses.
- **ATDF test numbers are read as numbers**: `0012` is test 12, for its definition and its
  values alike. A record whose test number is not a whole number 0–4294967295 is left out and
  reported as `test-number-invalid`.
- **Narrowing the test selection without re-parsing removes the deselected tests' pass/fail
  verdicts as well as their values**, the same as a re-parse does.
- **The browser build releases the parser's memory after each parse.** WebAssembly memory grows to
  a parse's peak and is never returned, so the parser worker is ended once a parse finishes and
  no other request is waiting, and a new one is started for the next. After the 266k-die STDF
  that frees about 1.1 GB, with no measurable cost to the next parse.
- **The desktop app receives a parse as raw bytes.** Each parse command returns the columnar
  buffer as a Tauri IPC response, with no JSON on either side. The same 341 MB STDF crosses the
  bridge as 71 MB, where JSON was 480 MB.
- **Faster loading after a parse.** Selecting tests after a filtered parse no longer revisits
  every die, and the test-value analysis estimate samples dies rather than counting every
  die's tests. On the 266k-die lot in the desktop app these took 3.9 s and 3.3 s, now 1 ms and
  80 ms.
- **"Log phase timings" logs `done` only for a load that ran**, so switching it on, or a menu
  action between loads, adds no line.
- **"Log phase timings" names the parse's parts:** the parse line lists what it covers, a
  second line gives the decode's share, and new lines time test selection and the
  test-value analysis estimate.

### Added

- **`npm run profile:web`** times the heavy flows in Chrome on a large fixture (parse,
  load-time analysis, gallery mount, plot-mode changes, Insights for the lot and for one wafer,
  the single-wafer map), with the same options the app uses. Fixtures can be STDF, ATDF or the
  wide-format CSVs. Insights is timed until its charts have finished drawing. `analyse-values`
  (analysis with test-value findings on) runs only when named with `--flows`. `gallery` now ends
  when the last card is in and `gallery-summary` times the lot panel finishing (the app's
  "Finishing lot summary"); `report` and `report-render` time the panel's Summary report. `--profile` adds the top functions per flow and DevTools
  `.cpuprofile` files; `--save`/`--compare` record and compare baselines.
- **`npm run profile:webkit`** runs the same flows in WebKitGTK's MiniBrowser, the Linux
  desktop app's engine, with the same `--fixture`, `--runs`, `--save` and `--compare`.
  `--profile` lists JavaScriptCore's top functions for the page (every flow, the gallery
  included) and for parse, decode, build and analysis run in a worker. `--until <flow>` stops
  after that flow, so two profiles can be compared to see what one flow costs.

## [0.1.41] — 2026-09-25

### Added

- **The Log button counts new warnings and errors** logged while the log panel is closed
  ("▲ 3 new warnings"), so a problem is visible without opening the panel. Opening it clears
  the count.
- **Spec limits from a test-definitions file and from CSV, JSON and Parquet columns.** A
  definitions file can carry `loSpec`/`hiSpec` columns (also `lo_spec`/`hi_spec`, `spec_lo`/
  `spec_hi`, `lsl`/`usl` and similar), and a long-format data file can map columns to the new
  **Low spec limit / LSL** and **High spec limit / USL** roles. Process Capability is measured
  against them. **Save test list** writes both pairs, so a saved file restores test and spec
  limits alike.

### Changed

- **LSL and USL are read as spec limits.** In a test-definitions file and in the column mapping,
  `lsl`/`usl`, `spec_lo`/`spec_hi`, `min_spec`/`max_spec` and the other spec names set spec
  limits; test limits come from `lo_limit`/`hi_limit`, `ll`/`ul`, `lo`/`hi` and the other limit
  names. A low limit only ever pairs with a high limit of the same kind. Definitions files and
  the column mapping recognise the same names, ignoring case, spaces, `_` and `-`. The log notes
  when a definitions file uses `lsl`/`usl`. A column naming no kind (`min`, `max`, `lower`,
  `upper`, `lo_bound`, `hi_threshold` and similar) is not read as a limit, and a definitions file
  warns about it. Two columns naming the same limit are both ignored with a warning, and a row
  whose low limit is above its high limit has that pair dropped.

- **A test that files record in different unit prefixes is converted, not withheld.** When one
  file gives a test in mV and another in V, the later file's values and limits are converted to
  the unit the first file uses, and the log says which. Only a prefix difference on the same unit
  qualifies (mV/V, nA/µA, kHz/MHz; mega and above only for Hz and Ω). Any other disagreement,
  including letter case alone (`mV`/`MV`), still leaves the test out of cross-wafer views.
- **A test-definitions file whose unit differs from the data's by prefix has its limits
  converted** to the data's unit, and the log says so. Any other unit difference is applied as
  written, with a warning to check the limits.

- **CSV, JSON and Parquet are read to the same STDF V4 value rules as STDF and ATDF.** A hard or
  soft bin outside 0–32767, an X/Y outside −32767 to 32767, a site number outside 0–255 or a test
  value that is not finite is treated as missing and reported (`bin-invalid`,
  `coordinate-invalid`, the new `site-invalid`, `result-unusable`). One illegal coordinate
  leaves the die with no position. A soft bin of 65535 and a coordinate of −32768, STDF's own
  "missing" values, mean no value in these files too.

### Fixed

- **Warning and error text meets WCAG AA contrast in every theme.** Solarized Dark and Light
  use a stronger yellow for warnings, and Catppuccin Latte a deeper red for errors.
- **A test-definitions column that is ignored is reported once, at the header.** Rows no longer
  each add an "extra column" warning for it, which counted them as malformed entries.

- **An empty Parquet cell is no value.** A null, or blank text, in a column mapped to a position,
  bin, site or test is treated as missing, as an empty CSV or JSON cell is, and no longer reported
  as a value that would not convert (`values-not-numeric`).
- **A true/false Parquet column mapped to a position, bin or site is reported as a type mismatch**
  (`values-not-numeric`) and read as no value, rather than as 1 and 0.

## [0.1.40] — 2026-09-25

### Added

- **Derived tests and sweeps can be cleared.** The test selector has **Remove derived
  tests** (applied on import), and **Setup ▾ → Sweeps…** has **Clear**. Both otherwise stay
  defined from one load to the next.
- **A warning when derived tests or sweeps may not fit the loaded data.** After a load, the
  log says when none of the derived tests could be computed, and when the lot's test numbers
  name different tests — or it states a different test program — than the lot the derived
  tests and sweeps were set up on, and points to where to remove them.
- **The Sweeps tab says when a sweep names none of the lot's tests**, with a button to
  remove those sweeps; the other sweeps are kept.

### Changed

- **STDF and ATDF bins and coordinates are read to the STDF V4 value rules.** Hard and soft
  bins are 0–32767; a soft bin of 65535 is "no soft bin"; X/Y are −32767 to 32767, with
  −32768 as "no position". A value outside these is treated as missing and reported with a
  new `bin-invalid` or `coordinate-invalid` warning. Bin summary records (HBR/SBR) follow the
  same bin range.
- **Test results follow the STDF V4 usefulness rule.** A result is used only when the tester's
  flags mark it valid (no alarm, timeout, abort, unreliable or invalid result, and no scale,
  drift or oscillation error); otherwise the value is left out and any recorded pass/fail
  verdict is kept, reported with a new `result-unusable` warning. A test the tester marks as
  not executed contributes neither. The same flags are read from ATDF's alarm-flag field, and
  an ATDF verdict of `A` (passed alternate limits) counts as a pass.
- **Test names:** the first test record's text names a test, and a test summary record
  (TSR) name takes precedence when the file has one, in STDF and ATDF alike. ATDF functional
  tests are named from their text field. The test list shown before a full load uses the
  same rule.
- **Multiple-result parametric records (MPR)** are reported with a new `records-not-read`
  warning; they are not read yet.
- **Wafers are assembled per test head**, so a two-head prober's interleaved wafers stay
  separate. A wafer whose end record (WRR) is missing is closed at the next wafer on its head
  or at the end of the file and reported with `wafer-end-missing`; placeholder wafer IDs count
  every wafer opened.
- **A file that ends part-way through a record** keeps everything before that point and is
  reported with `file-truncated`.
- **Parquet bins, sites and coordinates held as floating-point columns** are read only when
  they are whole numbers in range; other values are skipped and reported with the column's
  `values-not-numeric` warning.
- **CSV/JSON/Parquet wafer good counts** use the hard bin against the pass bins only; with no
  pass bins mapped, the good and fail counts are left unset.
- **STDF and ATDF times are given as recorded**, as local date-times with no zone, since the
  spec defines them in the tester's local time.
- **Part IDs are text**, as STDF defines them, so IDs such as `A12-003` are kept. A die
  record the tester marks as replacing an earlier one (STDF `PART_FLG` bits 0/1, ATDF retest
  code `I`/`C`) carries a new `supersedes` field.
- **Wafers the file gives no ID are labelled as such** — `W1 (no ID)` — so a placeholder is
  never read as the wafer's real ID. The parser marks them with a new `waferIdPlaceholder`
  field.
- **Die result records that omit their optional trailing fields are read**, as the spec
  allows. A record too short to hold a hard bin is reported with `record-malformed`.
- **Spec limits are read from STDF and ATDF parametric records** (`LO_SPEC`/`HI_SPEC`) as
  `loSpec`/`hiSpec`, separate from the test limits. Process capability is measured against
  them when a test has both, and against the test limits otherwise; the chart says which.
- **A result exactly equal to a test limit is judged as the file says.** STDF's `PARM_FLG`
  bits 6/7 and ATDF's Limit Compare field state whether it passes; they are read as
  `loLimitInclusive`/`hiLimitInclusive` and applied to every pass/fail display and yield.
  In STDF a clear bit means the value fails.
- **Test limits and spec limits are labelled apart:** test limits are shown as "Lo limit" /
  "Hi limit" and the map's pass/fail option is "Limit pass/fail". LSL/USL are used only for
  spec limits.
- The `soft-bin-mirrored` warning code is retired.

## [0.1.39] — 2026-09-23

Adopts wmap **0.30.3** (derived tests, sweeps with test ranges and x values from test names,
drilldown charts, charts that grow into their modal, hover-tooltip fixes) — pinned `^0.30.3`.

### Added

- **`--sweeps <FILE>` on the command line.** Loads a sweeps file — the JSON Setup ▾ →
  Sweeps… saves — at launch, through the same path the dialog uses, so its warnings read the
  same. It replaces the session's sweeps rather than waiting for a load, so it works on its
  own: `tsmap --sweeps s.json` sent to a running tsmap applies to the lot already open.
  Forwarded to a new window when a replace prompt is declined, like `--tests`/`--splits`.
  `--s` is now ambiguous between `--splits` and `--sweeps`; `--sp`/`--sw` are not.
- **A launch with no data files no longer asks to "replace the loaded data with 0 files".**
  One carrying only settings (`--sweeps`, `--wafer-diameter`, `--edge-exclusion`) and sent to
  a running tsmap now applies to it straight away.

- **A derived test can no longer silently remove a measured test from the next lot.**
  Derived tests carry over between loads, but were never checked against the new lot's test
  numbers: one reusing a number the new lot measures pre-selected that measured test and
  then dropped it as derived, so its data was never imported. The selector now drops the
  derived test instead — a measured test always wins its number — and logs the same warning
  a definitions file gets.
- **The sweep sample's endurance sweep reads its cycle counts from the test names** (`1e3`)
  and plots them on a log axis, replacing the hand-made `log10` x values; `docs/features.md`
  now covers derived tests, sweeps, charting a selection and remembered dialog folders.

- **Sweeps read their swept values from test names, and can use a log axis.** A sweeps file
  can now give `"xFromName": "LEVEL_{x}"` on a series instead of an `xValues` list, for
  programs that write the swept value only into the test text; `"xUnit": "Ω"` for SI-prefixed
  axis values; and `"xScale": "log"` for steps that grow by multiples. The loader accepts the
  three fields and warns on a pattern without `{x}` or an unknown scale. The behaviour is
  wmap's — see the user guide's sweeps section.
- **Every file dialog reopens where you last used it.** Only opening data remembered its
  folder; saving images, exporting CSV, loading or saving test/bin/splits/sweeps
  definitions and saving or loading filters all opened at the OS default — on Linux,
  your home folder every time. Each kind of dialog now remembers its own folder between
  sessions (`DialogPurpose`: data, images, exports, definitions, filters — the per-dialog
  model of Windows' `SetClientGuid` and the web's picker `id`), and a kind with nothing
  remembered yet starts in the folder your data came from. Saving and loading the same
  kind of file share a folder. In Chrome and Edge the browser build does the same for
  opening data, definitions and filters through the File System Access picker's `id`;
  Firefox and Safari's file input cannot be pointed at a folder. The folder remembered
  for data before this change is kept.
- **Derived tests in the test definitions file.** A row with a value in the new
  `expression` column (last, header required) defines a test computed per die from other
  tests — `mean(t[5116..5120])`, `log10(t[910001] / t[5110])`,
  `testPass[2001] and t[910001] > 50`. wmap computes it and marks it † in front of its
  name everywhere it is shown. In the test selector derived tests are listed after the
  measured ones with the same † in front (hover for the expression), and are selected,
  renamed and searched like any other test; a new **† Derived** type filter shows only
  them. They are split back out of the selection on import, so the parser is never asked
  for a test that exists only as an expression — including across "scan all files".
  Save definitions writes the selected ones back, and a derived row that reuses a
  measured test's number is refused, naming it. The column also accepts wmap's CSV-export header, "Derived from".
- **Sweeps — Setup ▾ → Sweeps….** Load or save a sweeps file: runs of tests read as
  response curves in Insights' Sweeps tab, with where two curves cross and how far apart
  they are at given levels. JSON, in wmap's own sweep shape inside a
  `"format": "tsmap-sweeps"` wrapper; tests may be given as ranges (`"5000..5020"`), the
  same syntax a derived test uses. A syntax error is reported by line and column —
  computed by tsmap, since the desktop webview's JSON parser gives no position — and a
  bad sweep is named while the good ones load.
- **A sweeps + derived tests demo lot**, `sample_data/SWEEP-LOT-06.stdf` with
  `SWEEP-LOT-06_testdefs.csv` and `SWEEP-LOT-06_sweeps.json`
  (`scripts/generate_stdf_sweep_lot.py`): a synthetic two-state switching lot whose up
  and down read currents form a V, plus an endurance sweep and seven derived tests.
- Help → Definitions file formats… gains a sweeps template, and the test definitions
  template shows two derived rows.

### Changed

- **Test definitions files quote cells instead of mangling them.** A comma in a test name
  or unit was replaced by a space on save; it is now quoted, as a spreadsheet would, and
  quoted cells are read back exactly. Every saved file gains the `expression` column.

### Fixed

- **Loading a saved file filter in the browser** offered only `.csv`/`.txt` files, so the
  `filter.json` that Save filter writes could not be picked.

## [0.1.38] — 2026-09-21

### Added

- **The web build now warns before a load that would crash the tab.** Above roughly
  200,000 dies, the browser build's worker-to-main-thread structured clone can double
  peak heap and crash the tab outright — a risk the existing die×test pair advisory
  missed, since both known crashing lots sat at 20M pairs, under its 50M amber
  threshold. A separate, higher-priority check on die count alone now outranks that
  advisory on the web build; the desktop app is unaffected (native parse, no worker,
  no clone).
- **"Log phase timings"**, a new Help-menu toggle (off by default), writes a line to
  the log panel at each load phase — scan, parse, analyse, render — with elapsed
  time. Useful for reporting a slow load.

### Changed

- **One load indicator for every phase of a load**, replacing the old corner spinner
  (invisible below 900px, and could disagree with other in-progress states for most
  of a load). A full-cover form is used while nothing is on screen yet; a docked,
  non-blocking strip is used while a gallery fills in behind it.
- **Parser failures now carry a stable code alongside their message**, on both the
  desktop and web paths. Internal only — no user-facing change.
- **`@wafertools/wafermap` pinned to `^0.30.2`** (was `^0.30.1`). Parse-speed figures
  in the docs refreshed to match (about 1.4s / ~250 MB/s for the 341 MB / 266,000-die
  benchmark lot, down from 3.5s).

### Internal

- **Benchmark/fixture generators now share one test-number scheme** rather than each
  picking sequential numbers from 1000, which sat on the worst point of V8's
  object-storage curve and made every benchmark measure a memory cost no real data
  path pays. New `generate_sweep_csv.py` and `heap-probe.mjs` fixture/profiling
  scripts, and `generate_parquet_bench.py` joins the existing CSV/ATDF/STDF bench
  generators.
- **The load-indicator work is verified against real Chrome**, not just jsdom, via
  new `scripts/verify-load-chrome.mjs`.
- Removed `plans/open-from-url-ingestion.md` — the feature shipped in v0.1.26 under a
  different design than that document specifies.

## [0.1.37] — 2026-09-17

### Security

- **Fixes a security issue in how names from a data file are displayed.** Earlier versions are
  affected; update, particularly if you open files from sources you don't control. From wmap
  0.30.1.

### Changed

- **Saved images and CSVs are named for the data they came from**, for example
  `LOT123_W05_hard-bin.png` or `LOT123_25-wafers_yield-by-wafer.png`. Before, a map or gallery
  PNG took the source file's name, and every other export had a fixed name such as `dies.csv`, so
  the same export from two wafers saved as `dies.csv` and `dies (1).csv`. A part the data doesn't
  have, such as a wafer with no ID, is left out rather than invented. From wmap 0.30.1.
- **A detached gallery card's window no longer shows a second minimize button under the title
  bar.** In the desktop app a detached card opens in a window drawn inside tsmap. Maximized, its
  header sits right under tsmap's own title bar, and its `_` button looked like the OS minimize
  but only shrank the card to a title strip. That button is now **Collapse** (a chevron icon) and
  is hidden while the window is maximized, leaving restore and close. The user guide window
  changes the same way. From wmap 0.30.1.
- **`@wafertools/wafermap` pinned to `^0.30.1`** (was `^0.30.0`).

### Fixed

- **A test could not be chosen from the plot-mode menu on a phone or tablet.** With more than
  six tests, "Test Value ▶" opens a list of tests, and it opened on mouse hover only: a tap
  opened the list and closed it again at once. It now opens on a tap, and from the keyboard with
  Enter or Space, and tapping its filter box no longer closes the menu. From wmap 0.30.1
  (`WMAP_ISSUES.md` #59).
- **Ring, quadrant and reticle lines were faint on high-DPI screens.** Map lines and markers were
  sized in device pixels, so on a 2× display they drew at half their intended width and on a 3×
  display at a third. They now look the same at every scale. A 1× display is unchanged. From
  wmap 0.30.1 (#55).
- **The Filter files dialog title showed a count that never changed.** It read "90 selected"
  for a scanned folder of 90 files, whatever was ticked. The title is now "Filter files". The
  live selection count is the line above the table.
- **Outlined buttons in the Summary panel had no visible border in dark themes.** From wmap
  0.30.1.

### Internal

- **tsmap's icon buttons use wmap's exported `ICONS`.** `src/icons.ts` held copies of wmap's
  SVGs because wmap did not export them. It has since 0.26.0 (#16), so the copy is deleted and
  the modal and test selector import the icons, which can no longer drift from wmap's.
- **The file-filter screenshots refresh again.** Since the web build started using Chromium's
  `showDirectoryPicker` (0.1.36), the capture step timed out waiting for a file chooser that
  never opens, so `file-filter.png` and `file-filter-kinds.png` had not updated. The step now
  drives the `webkitdirectory` fallback, which is the same scan and table. Doc screenshots are
  recaptured.
- **`downloadFilename` is no longer passed to `renderWaferMap`/`renderWaferGallery`.** wmap
  deprecates it to become a filename prefix in 0.31.0, and the generated names already include
  the lot.

## [0.1.36] — 2026-09-15

### Added

- **The browser build is now a progressive web app: it works offline, and Chrome, Chromium
  and Edge offer to install it** as a real app with its own window and launcher entry. This
  is aimed squarely at the platforms we ship no installer for — RHEL in particular — where
  installing the web build is now a usable substitute for a package. One limitation worth
  knowing before recommending it: **Firefox on the desktop cannot install web apps at all**,
  so on a stock RHEL desktop there is no install button. The offline caching applies in
  Firefox regardless; only the install does not.
  - The whole application is cached on first visit, the WASM parser included — so an offline
    tsmap can still actually parse a file, rather than opening as a shell that fails at the
    one thing it is for.
  - The user guide's screenshots (6.1 MB against the app's own 3.2 MB) are deliberately
    *not* precached — making every visitor download triple the app to read a guide most of
    them never open is the wrong default. Note this is not a choice between caching them and
    not: wmap opens its guide in a `window.open` popup, and an `about:blank` popup has no
    service-worker controller, so its image requests bypass the offline cache whether or not
    they are precached. The guide's text works offline; its screenshots need a network
    connection the first time each is shown. Logged in `WMAP_ISSUES.md`.
  - Installed apps are granted persistent storage, so saved column mappings, splits, bin
    definitions and the theme stop being evictable.
  - **Updates are never applied silently.** A new version shows a prompt and waits: the
    browser build holds uploaded bytes in memory and cannot re-read the original files, so
    an automatic reload would discard a loaded lot with no way back. The prompt says so, and
    says whether anything is currently loaded.
  - `<meta name="theme-color">` now follows the selected theme, so an installed window's
    chrome matches the app instead of staying dark around a light theme.
  - No effect on the desktop app: `vite.config.ts` disables the plugin for the Tauri build.
    A service worker inside the Tauri WebView would serve a stale frontend after an upgrade,
    with none of the browser's devtools available to clear it.

### Changed

- **A bin is now the same colour in every lot.** Since wmap 0.28.0 bin colours were handed out
  by die count, so the largest fail bin took the first fail colour: bin 7 could be red in one
  lot and brown in the next, and filtering a gallery could recolour bins. Colour now follows the
  bin number, as industry wafer-map tools do, so a program's colours can be learned and
  screenshots compared. It is still pass/fail-aware: a passing bin never takes a fail colour,
  and colours from a bin definitions file still win. Hard bin *n* and soft bin *n* get different
  colours. From wmap 0.30.0 (`WMAP_ISSUES.md` #56).
- **Bin legends list pass bins first, then failing bins by die count.** That is the order the
  Summary panel and the Insights pareto already used. The map legend and the gallery's legend
  strip sorted by bin number, so one lot was listed two ways on one screen. From wmap 0.30.0.
- **`@wafertools/wafermap` pinned to `^0.30.0`** (was `^0.29.0`).

### Fixed

- **Files whose pass bins are not just bin 1 showed passing dies as failures almost
  everywhere.** tsmap reads each wafer's pass bins from the file's HBR records, but wmap used
  them only for the headline yield figure. Findings, yield statistics, bin colours, the Summary
  panel and report, region yield, the Insights yield charts and the gallery strip all judged
  pass/fail by bin 1. So a program where bins 1 and 2 both pass drew bin 2 as a failure next to
  a yield that counted it as a pass. Every surface now uses the file's pass bins. In a lot that
  mixes test programs, each wafer is judged by its own pass bins, and a warning names any hard
  bin that passes on one wafer and fails on another. From wmap 0.30.0 (#57).
- **Soft-bin tables were ordered, and the gallery's soft-bin yield totalled, as if hard pass bin
  numbers applied to soft bins.** The gallery strip's Yield could read about 0% in soft-bin mode.
  Soft bins are now judged by their own verdict. From wmap 0.30.0.
- **Insights was hidden behind the "No die position data" panel** for a file with no X/Y
  coordinates (reported with `sample_data/NO-WAFER-ALL-COORDLESS-01.csv`). Only a strip of the
  charts beside it was visible. The same happened with the "dies without position data" footer
  on a file where only some dies have coordinates. From wmap 0.30.0 (#58).
- **A map's bin legend drew its title over the first row** when there were enough bins to fill
  the height. From wmap 0.30.0.

- **The wafer configuration record now shows in plain language, not as raw STDF codes.** The
  bundled sample's info row read "Wafr Siz: 300 · Wf Units: 3 · Wf Flat: D · Pos X: R" — field
  names abbreviated as the spec spells them and values only the spec could decode. It now
  reads "Wafer Diameter: 300 mm · Die Width: 16.9 mm · Wafer Flat: Bottom · X Increases: Right".
  - Sizes carry their units, so the separate units field is no longer shown. A units code of
    0 or none at all shows as "(units not recorded)"; a code outside the spec is named as
    invalid rather than guessed at.
  - The same decoding applies in the file filter's columns and the facet table. These fields
    are geometry rather than something to group by, so they are no longer offered as facets.
  - The code tables now live once in `src/wcr.ts`, read by both the display and
    `wcrGeometryFrom`, so the panel and the map it describes cannot disagree about a code.

- **Opening a single-wafer file stopped at the Wafer labels overlay for no reason.** Any file
  holding one wafer with a generic ID (`W06`) prompted for a label, even though the file's
  lot ID already gave it one (`PARAM-LOT-02 · W06`) — so every per-wafer file such as
  `PARAM-LOT-02_W06.stdf` asked the user to confirm a label they had no reason to change,
  while the six-wafer `PARAM-LOT-02.stdf` with the same IDs went straight through. A single
  file now prompts only when nothing in the data identifies its wafer and the label would
  come from the file name; loading several files at once still always shows the overlay.
  The rule lives in `needsWaferLabelPrompt` (`multiFileUI.ts`), which shares its
  file-name-fallback test with `resolveWaferId`.
- **The browser said "Upload" while tsmap was telling users nothing is uploaded.** Scanning a
  folder on the web used an `<input webkitdirectory>`, which the browser labels itself: an
  *Open file* dialog with an **Upload** button, followed by *"Upload N files to this site?"*.
  Those strings cannot be changed from the page, and they contradicted the product's central
  promise in the browser's own voice, at the one moment the user was paying attention. Chrome,
  Chromium and Edge now get `showDirectoryPicker()` instead — *"Let this site view files?"*,
  which is both reassuring and accurate. Firefox and Safari implement no equivalent and keep
  the old wording, so tsmap states the truth in its own voice at every entry point to a folder
  scan (empty state, both menu hints, and the status line while the picker is open), and
  `docs/web.md` explains the discrepancy with two ways to verify it.
- **Web folder scans are now bounded** at 5000 files and 3 levels deep, the same caps the
  desktop's Rust walk has always applied, so a mistaken pick cannot walk an unbounded tree and
  a folder that scans fully on the desktop does not silently truncate in the browser. Both web
  paths report `truncated`, which already surfaces as the existing safety-limit notice.

### Internal

- **CI runs once per push to `main`, not twice.** `test.yml` had its own `push` trigger while
  `deploy.yml`, which also runs on every push, calls it as its gating job, so the same suite
  ran twice in parallel on each commit. `test.yml` now triggers only on pull requests (and as
  a reusable workflow for `build.yml` and `deploy.yml`). `deploy.yml` is therefore the only
  thing testing pushes to `main`, and says so. The README badge now points at `deploy.yml`.
- **`npm run check:pwa`** (`scripts/check-pwa-build.mjs`) asserts the built service worker
  precaches the parser WASM and does *not* precache the guide screenshots. Both failures are
  silent — workbox skips an oversized file without failing the build — so this runs in CI
  after the web build, in both `build.yml` and `deploy.yml`. It is not part of `npm run
  verify`, which has no `dist/` to inspect.
- **`scripts/generate_pwa_icons.py`** derives the install icons from `src-tauri/icons/icon.png`,
  the same master the desktop bundle icons come from, so the installed web app and the
  installed desktop app cannot drift apart. Output is committed; the build needs no Python.
- **The wmap integration test no longer calls `buildView`.** wmap deprecates its low-level drawing
  pipeline for removal in 0.31.0; the test's functional-test assertions on the view are wmap's own
  responsibility and are covered there. Its `functionalYield` and per-test-stats checks stay.

## [0.1.35] — 2026-09-12

### Changed

- **Wafer maps now use the Viridis gradient by default.** Value maps and the three stacked
  modes previously ran blue → cyan → yellow → red. That is a rainbow ramp, and its lightness
  is not monotonic — cyan and yellow both sit near peak brightness while blue and red are much
  darker — so two genuinely different readings could look equally intense, and the fast hue
  turns at cyan and yellow drew contour rings that were not in the data. Viridis rises steadily
  from dark to light across its whole range, which is what lets a dense die grid show small
  differences honestly. On a stacked map it also puts the emphasis the right way round: the
  healthy bulk of the wafer (fail count 0) sits back as dark ground while an edge ring or a
  scratch lights up. Every other gradient except Traffic and Jet now reads the same way,
  low = dark, high = light; four of them (Cividis, Plasma, Inferno and Greyscale) had been
  running inverted, so changing gradient used to flip the map. The old ramp is not gone —
  **Jet** is the same rainbow family, now labelled as such. From wmap 0.29.0.
- **New Reverse gradient option**, in the same Colour scheme menu, for a parameter whose low
  end is the notable one — or for monochrome print, where more ink should mean more. It is
  remembered across restarts alongside the bin and value colour schemes (`mapColorPrefs.ts`).
- **`@wafertools/wafermap` pinned to `^0.29.0`** (was `^0.28.0`).

### Internal

- **Generated test fixtures moved out of `/tmp` to `~/.cache/wafertools/fixtures/`.** On a
  systemd distro `/tmp` is a tmpfs, so these deliberately large files — `generate_stdf_large.py`
  alone emits ~341 MB — were held in RAM with nowhere to go but swap; enough leftover runs put
  4 GB of a 14 GB machine permanently out of reach and earned a global OOM kill. Cache is the
  right category: the files are reproducible from the scripts that made them, but expensive
  enough to build that a reboot should not discard them. The ten generators no longer need a
  path argument (one is still accepted), and `WAFERTOOLS_FIXTURES` overrides the directory.
  The resolution order lives in exactly one place per language — `scripts/fixture_paths.py` and
  the new `packages/parsers/src/bench_fixtures.rs`, which the `bench`-feature benches read —
  rather than being restated at fourteen call sites.

## [0.1.34] — 2026-09-11

### Added

- **STDF V4-2007 files say which revision they are.** The V4-2007 Version Update Record
  (VUR) is now read, and its `UPD_NAM` (e.g. `V4-2007`) appears as the file-level field
  **STDF revision** (`updNam`; `metadata.ts`). V4-2007 files already loaded — records only
  that revision defines (PSR, NMR, CNR, SSR, SCR, STR) are skipped — but nothing showed a
  file was one. VUR precedes the MIR, so the file-filter scan keeps it apart from the MIR's
  fields instead of letting them overwrite it (`parse_stdf.rs`). Part of the
  `@wafertools/testdata-parser` bump noted under Fixed.
- **Files holding several lots, temperatures or test programs load as they should.** Before this,
  a CSV/JSON/Parquet table was keyed on wafer ID alone: two lots' W01 merged into one wafer, the
  whole file took its metadata from the first row, and in long format a second pass of the same
  wafer silently overwrote the first. Now (in the parser's new `flat_wafers.rs`) a wafer is
  identified by lot + wafer ID; mapped metadata is recorded per wafer, with values every wafer
  shares kept at file level; a column whose value changes within a wafer is dropped from the
  wafer's properties, and the log says so; and a wafer that appears more than once becomes one map per
  pass when a mapped column tells the passes apart (otherwise retests, as before, and the log
  says which). A concatenated STDF/ATDF stream with several lot records (MIR) now labels each
  wafer with its own lot instead of the last one (`LotRecords` in the parser's `types.rs`). URL
  loads accept `zip` (`--url-format zip`, `dataFormat=zip`), which is the recommended way to
  return several STDF/ATDF lots from one URL; the integration guide says so. Card labels for
  wafers that still share an ID after the lot is added now use a per-wafer field that differs
  (`W01 · Temperature 85`) before falling back to file name and load order. **Needs a
  `@wafertools/testdata-parser` version bump and publish before release** (developed via
  `parser:link`).
- **Wafer map colour choices are remembered, and bin definitions files can set bin colours.**
  Whatever is picked in a map's Colour scheme menu — bin colours, value colours, and whether
  bin-definition colours are used — now carries over to the next file and the next start
  (`src/mapColorPrefs.ts`, stored as `tsmap:map-colors`, listed in Reset settings as *Wafer map
  colours*). A saved scheme that is no longer registered is dropped on load rather than leaving the
  menu with nothing ticked. Bin definitions files gain an optional `color` column (`#rgb` or
  `#rrggbb`; `colour` and `hex` accepted as the header), carried through Save, Load, the template and
  multi-file merges — where a later file's HBR record, which never has a colour, no longer strips one
  an earlier bin definitions file supplied. Built on wmap's split `binColorScheme` /
  `valueColorScheme` and its reworked bin palettes (unpublished; tsmap is linked — WMAP_ISSUES.md
  #52). Before that wmap had one `colorScheme` that it reset on every switch into a bin mode, so no
  choice could be persisted honestly.
- **The docs site gained a light/dark theme, and most of Markdown.** Zensical bumped
  0.0.51 → 0.0.60 in `requirements.txt`, and the config now uses what it offers.
  The find that prompted it: **declaring any `[project.markdown_extensions.*]` section replaces
  Zensical's default set wholesale rather than merging into it.** Setting only `toc` and
  `pymdownx.highlight` had been silently switching off `admonition`, `abbr`, `def_list`,
  `attr_list`, `tasklist`, `mark`, `caret` and `tilde` for the life of the site, with nothing to
  report it — unsupported syntax renders as ordinary paragraph text, which reads as a choice
  rather than a fault. The full set is now listed explicitly with the trap written down beside
  it. Same change in wafermap and the org site, which had the same config shape.
  New: a **light/dark/system palette toggle in the header** (the site was light-only, for an app
  that ships sixteen themes), plus `toc.follow`, `navigation.top`, `navigation.tracking`,
  `navigation.footer`, `search.highlight`/`share`, `content.code.annotate`/`select`,
  `content.tabs.link` — useful here specifically, since these docs split desktop vs browser
  constantly and linked tabs let a reader choose once — and `content.tooltips` fed by a shared
  `includes/abbreviations.md` of domain terms (STDF, PTR, HBR/SBR, Cpk), so an unfamiliar
  acronym explains itself where it appears instead of sending the reader to a glossary.
  Verified in a real browser, and checked that the newly-enabled `smartsymbols` did not mangle
  any CLI flag: `--tests`, `--splits`, `--wafer-diameter`, `--edge-exclusion` and
  `--url-headers` all survive as written.
- **`Lot ▾` is now `Setup ▾`, grouped, and its two overlapping test entries are one.** The
  button named a noun and delivered a settings menu: nothing in it was lot-scoped in any
  consistent way — diameter and edge exclusion persist across lots, test definitions apply per
  file, splits are per wafer — and a user looking for lot *information* (ID, yield, wafer count)
  would reasonably try it and find none, since that lives in the Summary panel. Its tooltip also
  advertised "the lot-wide die list", which has not been in that menu since the die list moved
  into the Summary panel. Renamed, retooltipped, and grouped under `TESTS & BINS` / `WAFERS` /
  `ANALYSIS`, because no single word can describe six unrelated dialogs — the headers do the
  work the label cannot.
  **`Filter tests…` and `Test definitions…` collapse into one `Tests…`.** They read and wrote
  the same file, applied the same overrides, and differed only in whether the files were
  re-parsed — a consequence of what you changed, not a choice worth putting to a user. The
  selector already re-parsed *only when the selection widens*, so the lightweight dialog's one
  advantage had already gone. Its confirm button now reads **Apply to N tests →** when reopened
  over an existing lot, rather than describing an "Import" that isn't happening.
  Two things were repaired in the process, both of which had been invisible: the reopened
  selector had never been given the recently-used-definitions list (only the first-load selector
  and the Lot dialogs had it), so the screen a returning user reaches most often was the one
  without it; and the **collision guard lived only in the dialog being deleted**. A test number
  the loaded files disagree about cannot honestly take one name or unit, and the surviving path
  applied overrides with no such check — so folding the dialogs in would have silently removed a
  correctness protection. It now guards the merged path, refusing per test number, naming them
  in the log, and still applying the rest (limits remain deliberately un-refused: stating the
  spec resolves the ambiguity rather than hiding it).
  Bin definitions stay save/load-only. The asymmetry is now explicit rather than accidental, and
  the reasoning — plus what a bin editor would have to get right about pass flags — is recorded
  in `IDEAS.md`.
  The What's New entry dated 2026-08-28 names `Lot ▾` twice (bin definitions, and diameter &
  edge exclusion); it now carries a dated forward note pointing at the new paths, rather than
  being rewritten — it remains a correct record of what shipped then.
  **Help → Definitions file formats… was audited against the new structure** and had two stale
  descriptions. One was self-inflicted by the rename: it read "see Setup ▾ → Tests… and the
  test selector's Save/Load list", pointing at the same place twice as though they were two
  things — the exact confusion the merge removed, reintroduced in the text describing it. The
  other predated all of this: "Save/Load **list**" was the wording from before 0.1.33 renamed
  those buttons to Save/Load **definitions**, and had survived in three code comments too
  because nothing ties that dialog's prose to the UI it describes.
- **Dropping a folder on the web build now explains itself instead of failing a parse.** A
  dropped folder arrives in `dataTransfer.files` as a single zero-byte entry named after the
  directory, which went straight to the parser — the same silent nonsense the desktop build had
  until 0.1.33, where a dropped directory path was wrapped as a `FileHandle` and sent to be
  parsed. The desktop can walk a folder and does; a browser is handed a dropped item's
  *contents* and never its location, so there is nothing there to walk. It now says
  "a browser cannot read a dropped folder. Drop the files inside it, or use Scan a folder…",
  which is the actionable version — a parse error for "EDGE-LOT-01" tells the user nothing about
  why. Files dropped alongside a folder still load; only the folder is skipped, and the message
  says how many were loaded.
  Detection reads `webkitGetAsEntry()` off `dataTransfer.items` **before the first await**, since
  that list is only valid while the event is dispatched. Verified both paths in a browser
  (folder alone, and folder + file together).
- **Drag and drop is advertised again — and on a default desktop install, for the first time.**
  It was mentioned in exactly one place, the toolbar's "or drop a file anywhere" hint, which a
  `max-width: 1100px` rule hides so the right-hand controls never scroll out of view. The desktop
  window opens **1000px** wide (`tauri.conf.json`), so on a fresh install that single mention was
  below the breakpoint and invisible, and the empty state said nothing about dropping at all —
  a feature both builds support, unadvertised by default. Verified in a browser at both widths.
  The empty state now reads "or drag files anywhere in this window", which is the right home: it
  is the moment the user needs to know and it has room, whereas the toolbar legitimately sheds
  decorative text when cramped. The toolbar hint stays on as the reminder once data is loaded and
  the empty state is gone.
  The wording says **files** deliberately. Dropping a *folder* is desktop-only — it needs
  `platform.isDirectory`, which the web platform does not implement — and "Scan a folder…" sits
  directly below it on both builds.
- **Recent files moved into `Open files ▾`, and the standalone Recent button is gone.** The
  same control was answering two different questions: in the toolbar the caret meant "how do I
  pick?" (Choose files… / Scan a folder…), while the identical caret on `Load definitions ▾`
  meant "which remembered file, or pick one?". Recents are a third way to answer *which file* —
  the question the caret exists for, per the split button's own rationale in 0.1.33 — so they
  now sit under Open ▾ beneath the two picking actions, under a `RECENT` header, all eight
  entries with their timestamps and × remove buttons intact.
  Deliberately **only** under Open: reopening a recent replaces the current data, so offering
  them under `Add files ▾` would promise an append-from-recent that does not exist. The start
  screen keeps its own list, which is doing a different job — prominence when nothing is
  loaded, not a menu. Net effect is one fewer toolbar button (7 → 6), against the overflow
  pressure `IDEAS.md` has been tracking, and one idiom for both menus: actions first, then a
  labelled list of remembered items.
  The trade is that recents are one click deeper once data is loaded. Judged worth it: the
  caret is where you already go to open something, and the alternative — keeping the button
  *and* adding the list — is two routes to one thing, which is how they drift apart.
- **About tsmap… now names the wafer map engine underneath.** A new **Engine** row reads
  `wafermap 0.28.0`, taken from the bundle itself (wmap's newly public `WMAP_VERSION` /
  `WMAP_BUILD_TIME`) rather than read from a `package.json`. Those are different
  things whenever tsmap is linked to a local wmap checkout, and the one worth reporting is the
  build that actually drew the map. Until now the numbers only reached a console line, which is
  not an answer you can give a user asking why a map looks wrong.
  The row is deliberately terse: labelled *Engine* so the value does not restate the label, and
  with no second build date, since two rows each ending "· built <date>" read as repetition and a
  published version is immutable anyway. The exact build timestamp is on hover, which is where a
  developer's question — telling a local build apart from the release — belongs.
  **Requires wafermap ≥ 0.28.0** — the export is new there — so this release must follow that
  publish and pin it.
- **Help menu reordered: About tsmap… is last, as it is in every other application.** On desktop
  it was not — *File associations…* came after it. The cause is visible in the source: the
  two-line comment explaining why file associations are desktop-only had the About row inserted
  *between its halves*, so About was appended at some point with no attention to ordering and
  left a mangled comment behind. Now: User guide, Definitions file formats…, File associations…
  (desktop), Reset saved settings…, then a separator, then About.
  **File associations stays in Help rather than moving to `Setup ▾`**, and the reason is now
  written down beside it: Setup is hidden until a file is open, and associating file types is
  precisely what you do straight after installing with nothing loaded. It is also about how the
  machine treats tsmap, not about the data in front of you — the same reachability argument that
  keeps *Definitions file formats…* and *Reset saved settings…* in this menu.
- **wmap's Overlays and Orientation menus gained undo actions, and "Mark failing dies" moved
  into Overlays** — inherited from wafermap, no tsmap change needed beyond re-recording the
  surface snapshot. Orientation's **Reset** is the one worth telling users about: rotation and
  mirroring do not combine in the order you applied them, so clicking back is unreliable where
  Reset is exact.
- **`scripts/ui-surface.mjs` (new) records the whole interactive surface to a committed text
  file**, so a UI change shows up as a diff and the surface can be read end to end. `npm run
  ui:surface` regenerates `docs/ui-surface.txt`; `npm run ui:surface:check` fails when it moved
  without being re-recorded. wafermap has the same script for its own three scenes.
  Every other check in this repo asks whether the UI is built *correctly* — one shared button
  class, values on the scale, contrast on every ground. None asked what it *says*, or whether the
  surface reads sensibly as a whole, and that is where this session's defects lived: a tooltip
  advertising a die list that had moved, a dialog describing buttons renamed two releases
  earlier, two menu entries doing the same thing, About sitting mid-menu. Each was found by a
  person opening a menu and reading it; none was findable by any check in either repo, because
  labels, hints and ordering are data nothing looked at.
  It records rather than asserts — an assertion would be a second copy of the design with its own
  maintenance. It walks two scenes (start screen, sample lot loaded), opens every menu, and opens
  the six Setup ▾/Help dialogs by the menu row that reaches them, so a renamed row surfaces as a
  failure to open rather than a section quietly vanishing. Repeated per-card chrome collapses to
  one line with a count, or a 13-wafer gallery would bury every real change. Not wired into
  `npm run check`: it needs a browser and a built `dist/`, the same reason `screenshots` is a
  local command.
- **Saved splits could be applied to the wrong lot.** The key identifying "this set of wafers"
  was `lotId + partType + waferId` per wafer, concatenated with nothing between the fields and
  joined between wafers with a space. Three ways that collided, all reproduced before fixing:
  - **No lot ID at all** — the key degenerated to the wafer IDs alone, so two unrelated files
    both containing W01–W03 (the ordinary case for a CSV export with no lot column) were
    indistinguishable, and the second silently inherited the first's splits: every chart
    grouping, map title and report relabelled from data it knew nothing about.
  - **Ambiguous field boundaries** — `lot=AB part=C` and `lot=A part=BC` both produced `ABC01`.
  - **A space in a lot ID** — `LOT 1` blurred the boundary between one wafer's token and the
    next, since wafers were space-joined.

  Fields are now separated by NUL and wafers by newline, neither of which can occur in an ID
  from any parser. And **without a lot ID on every wafer the identity is refused outright**:
  `splitsFingerprint` returns `null`, nothing is saved or restored, and the Splits dialog footer
  says so instead of promising it — assignments still apply to what is loaded and **Save
  splits…** still writes a CSV. A convenience is not worth relabelling someone else's lot, and
  "detectable, because the restore opens the dialog" is weaker than "cannot happen". Requiring a
  lot ID on *every* wafer, not just one, is deliberate: a multi-file load can mix a labelled STDF
  with an unlabelled CSV, and a key covering only the identifiable half would still match wrongly.
  An entry written by an older build is migrated to the new key shape on first load, so nobody
  appears to have lost splits they assigned; where the new key is refused, the old unreachable
  entry is pruned rather than left for **Reset saved settings…** to report as stored.
  Six new tests cover each collision and each refusal. The replaced test had only asserted the
  no-lot-ID fallback did not *throw* — never that it was safe.
- **Clearing all splits no longer leaves an empty record behind.** "Clear all" in the Splits
  dialog routes through the same persistence as assigning, so it wrote `{ <lot fingerprint>: {} }`
  rather than removing the entry. Harmless until **Help → Reset saved settings…** existed — that
  dialog lists only what is *actually* stored, so it would have reported "Wafer split
  assignments" to someone who had just cleared them, which is precisely the kind of thing a
  dialog about what the app remembers must not get wrong. Empty records are now deleted, and the
  key is removed entirely once nothing is left. Verified in the browser build: the key is present
  after the sample lot seeds its splits and gone after Clear all.
  The Splits dialog also now states the persistence model on its own footer — "Changes apply
  immediately, and are remembered for this lot on this machine — including clearing them" —
  since nothing previously said that clearing was itself remembered.
- **One registry for every saved preference, and a way to reset them.** tsmap's persisted
  settings had accumulated one feature at a time into eight keys with three different separators
  (`tsmap-theme`, `tsmap.fileFilter.lastCriteria`, `tsmap:csv-mappings`) and no list of them
  anywhere. The practical cost was not untidiness: with nothing enumerating the set, there was no
  way to tell a user what the app remembers about them, and **no way to undo any of it** — a
  wrong saved column mapping was reapplied on every load of that layout, with devtools as the
  only remedy, and none at all on a locked-down machine.
  `src/storageKeys.ts` now names all eight in one scheme, with a label and a plain-language
  description each. The three odd names are **migrated, not renamed** — renaming would have read
  as the user's settings being silently wiped, since the new key reads empty while the old value
  sits there unreachable. Migration runs lazily on the first `storageKey()` call, which every
  consumer makes at module init, so the before-first-read ordering holds without `main.ts` having
  to remember to call anything.
  **Help → Reset saved settings…** (`src/resetSettingsUI.ts`) lists what is *actually* stored
  rather than everything that could be — eight rows where six are empty would imply the app holds
  far more than it does — says what each one means, and forgets only what is ticked.
  Also documented for users, in the guide's new "What tsmap remembers, and how to forget it".
  15 new tests cover the registry's own integrity (no duplicate or colliding keys, every item
  describable), the migration in both directions, and clearing. One existing test was found
  passing for the wrong reason: `recentFiles.test.ts` wrote its corrupt-storage fixtures to the
  pre-registry key, so it had been exercising an empty store rather than the guard — corrected,
  and confirmed to fail when the guard is removed.
- **Recently used definitions files, offered behind a caret on "Load definitions".** Anyone
  following a product or test-program series reloads the same test-definitions file for every
  dataset, and was walking the file picker each time to find it. The button is now a split
  button — the verb stays on it, the caret lists the definitions files you have recently loaded
  **or saved** — matching the `Open files ▾` pattern from 0.1.33. It is wired into the test
  selector overlay and into `Lot ▾ → Test definitions… / Bin definitions…`, and the wafer-splits
  dialog feeds the same store; each kind keeps its own list, so a bin file is never offered where
  a test file belongs.
  Deliberately **not** modelled on `recentFiles.ts`, which is desktop-only because a wafer file
  can be hundreds of megabytes and a web `File` carries no path to reopen it by. Neither holds
  here: a definitions CSV is kilobytes and `pickTextFile` already returned its content on both
  platforms, so this stores the content and **works in the browser build too** — which is what
  RHEL users and anyone self-hosting on an intranet actually run.
  The path is stored as well when there is one, and on desktop it wins: a remembered copy of
  limits that have since been edited would be drawn across a real measurement as though it were
  current, which is the silent-wrong failure this codebase exists to avoid. So the file on disk
  is re-read when it still resolves, a difference is reported rather than absorbed, and the
  cached copy is the fallback for a moved or unmounted file — announced, not silent. The browser
  has no path and says so in the row's own tooltip rather than implying a freshness it cannot
  offer.
  `platform.saveTextFile` now reports what it wrote (`{ name, path? }`, or null if cancelled) so
  a file you just saved is remembered too; the popup lives in one shared
  `recentDefinitionsUI.ts` rather than being built at each of the two call sites, which
  `check-clones` would otherwise have started flagging.
  **On the browser half, the staleness is framed rather than left implicit.** A browser picker
  hands over a file's contents and never its location, so a remembered entry there is the copy
  taken at pick time and nothing can check it against the file since. That is fine for a
  selection or a set of renames and *not* fine for spec limits, which decide what reads as out
  of spec and what the capability numbers are — a superseded copy produces results that look
  entirely normal and are wrong. So: the menu states it once above the list ("Saved copies — the
  original files are not re-read"), each row dates its copy rather than implying freshness, and
  applying one logs what happened — at **warning** level, naming the file and its age, when the
  file actually sets limits, and quietly at info level when it does not. The guide explains the
  difference and says plainly to re-pick through "Choose a file…" if the file may have moved on.
  Sizing was also corrected before release: the per-file cap was 256 KB, which across 6 entries
  and 3 kinds *permitted* ~9 MB of a ~5 MB localStorage budget once UTF-16 is counted. Since
  localStorage throws rather than evicting, the casualty would not have been this list but
  whatever saved next — a user's splits or column mapping silently ceasing to persist. Now 32 KB
  per file (still ~50x a real one) under a 192 KB total budget, trimmed oldest-first across all
  kinds.
- **Releases now ship `tsmap-<version>-web.zip` — the browser build, packaged for self-hosting.**
  A new `web-bundle` job in `.github/workflows/build.yml` builds the web app and uploads it into
  the same release as the desktop installers, with a `README.txt` covering the whole procedure.
  No application change was needed: vite already emits the web build with `base: './'`, so the
  bundle is relative-path and runs from any subdirectory — verified end to end by unpacking the
  zip into `/tools/tsmap/` on a plain static server, where it loaded the sample lot, parsed it
  through WASM and rendered all 13 wafers with **zero external origins requested**.
  This is not a convenience copy of the hosted app. There is no service worker in the bundle,
  so "works offline" on the Pages version rests entirely on HTTP cache — a hard refresh, an
  evicted cache or a fresh browser profile all send it back to `github.io`, which a site with no
  external internet cannot reach even once. Self-hosting is therefore the only dependable
  browser-based offline option, and the only one for sites that will not let lot data reach an
  external origin at all.
  Surfaced where that audience actually arrives: a "Host it yourself" section on the docs
  landing page, a pointer under the README's download line, a row in the release notes'
  "Which download do I need?" table, and the two deployment failure modes (wrong `.wasm`
  MIME type, `file://`) as troubleshooting entries.
- **`docs/tutorial.md` (new)** — "Analyse your first wafer lot", a guided ~10-minute walk
  through the bundled `PVT-LOT-05` corner lot: load the sample, import its tests, read the lot
  summary, re-sort the wafer-yield list, and discover that the two worst wafers are both the
  **SS** corner while the two best are both **TT** — a real process-corner effect that slot
  order (the default) hides. Then hard vs soft bin, Insights grouped by Split, and one export.
  Every step, control name and number in it was taken from driving the actual app, not from
  reading the source: the yield ranking, the 4 findings, and the pre-ticked 7-test selector are
  what the app really produces.
- **`docs/troubleshooting.md` (new)** — a symptom-first page covering installation (unsigned
  installers on Windows/macOS, the Apple Silicon "damaged" quarantine case), loading and
  parsing, definitions files, geometry, yield, opening data from a link, and desktop-only
  features. Every entry follows symptom → cause → fix → confirm, and each one is drawn from a
  message tsmap actually emits or a documented behaviour, not from guesswork: the withheld
  spec-yield entry describes the real per-file pass-bin rule, and the memory entry quotes the
  selector's actual amber/red thresholds. Linked from the landing page and the nav; wafermap
  has had an equivalent page for some time and this closes the gap on the tsmap side.
- `scripts/check-doc-links.mjs` (new, wired into `npm run check:docs`) resolves every internal
  documentation link and fails on a dead one. Zensical has no link validation and no redirect
  map, so a wrong anchor is silent: the browser lands at the top of the page and nothing in the
  build says a word. It checks that link targets exist, that every `#anchor` names a heading the
  Markdown really produces (using Python-Markdown's slug algorithm, the one Zensical runs), that
  no two headings in a page slugify to the same id, and that every `zensical.toml` nav entry
  resolves — including the pretty-URL form (`../user-guide/`) the hand-written demo pages use.
  Shared with wafermap, which carries the same script; `check-drift.mjs` watches the two copies.
- `scripts/check-theme-contrast.mjs`, wired into `check:docs` — fails the build when any theme's
  `--accent` drops below AA as text on one of its own grounds, so a retuned or newly added theme
  cannot ship unmeasured. It deliberately also reads Auto's light half out of its media query:
  that block is invisible to a `[data-theme]` sweep, and is exactly where one of the five
  failures was hiding.

### Changed

- **The file filter hides columns with nothing to show, and counts Parquet wafers.** Its columns
  are a union over unlike files — STDF header fields beside CSV/JSON/Parquet files that carry
  none — so showing one kind left most columns blank. `buildFilterTable`'s new `hideEmptyColumns`
  hides any column blank in every row currently shown, re-judged as the filter or search
  changes; a column with an active filter is never hidden, and Columns ▾ marks the hidden ones
  "(blank in every row shown)". It replaces the dialog's own "only if some file has a value"
  rule for Tested/Wafers/Sites rather than sitting beside it. Parquet files now fill **Wafers**:
  the parser's new `parquet_distinct_count` counts distinct (lot, wafer) pairs — how a load
  identifies a wafer — reading only those columns (a projection), wired through the WASM
  binding, the Tauri command and `Platform.parquetDistinctCount`. CSV/JSON get no wafer count,
  since it would mean reading every byte during a header scan. The three copies of the Parquet
  gz-or-plain open branch are now one `with_path_reader!` macro, and `platform.ts` takes the
  worker's `ParserOp` list instead of restating it. **Needs a `@wafertools/testdata-parser`
  bump and publish before release** (the web build uses the new WASM function).
- **The file filter's "Reapplied your last filter" notice goes when that filter does.** It stayed
  after Clear filters. It now clears as soon as the reapplied filter is no longer fully in
  effect, but not when the kind buttons only add a Format filter on top. It also names columns
  by their labels ("Format", "Lot") rather than keys ("format", "lotId").
- **The file filter chooses the kind of file in one click.** When a scan holds more than one
  format family, buttons above the table — *All* plus one per family with its file count, e.g.
  **STDF/ATDF (24) · CSV (3)** — show just that kind, and the dialog opens on the most common,
  since a mixed selection cannot load. They set the Format column's own filter rather than
  keeping a second one, so the column menu, Clear filters, Save filter… and the remembered
  filter stay in step; `buildFilterTable` gained an `onFilterChange` callback (fired by the
  column menus, Clear filters and `applyCriteria`) for that. The segmented-toggle shape moved
  into `toggleGroup.ts`, now shared with the test selector's All / Parametric / Functional
  filter, which was its only copy, and the group carries an accessible name.
- **STDF and ATDF files load together.** The same-format rule (`checkSameExtension`, shared by
  Open/Add files and the file filter) now compares format families (`formatFamily` in
  `lib.ts`): STDF and ATDF are one — the same records in binary and text, dispatched per file
  to parsers returning the same shape — while CSV/JSON/Parquet each stay on their own, since a
  load applies one column mapping. The load and the test re-selection re-parse already chose
  the parser per file; the one path that did not was the test-list scan, which picked it once
  from the largest file (`currentBinaryExt`, now removed) — so "scan all files" on a mixed zip
  ran the STDF scanner over its ATDF files and dropped their tests with a warning. That is
  fixed, and the three inline copies of the STDF/ATDF extension test in `main.ts` and the file
  filter now use `isTesterExt`/`isAtdfExt`.
- **The file filter table leads with what decides which files you want.** Columns now run
  Name · Lot · Wafers · Tested · Modified · the other lot fields · Sites · Size · Format, where
  before they followed the code's construction order (file-system columns first, lot fields
  alphabetically by raw key, counts last). Lot fields use the facet table's plain-language
  labels and order (`labelFor`/`orderFieldKeys` in `metadata.ts`, the ordering now shared
  with `buildFacetTable`), so the dialog shows "Part type" and "Program" rather than
  `partType` and `jobName`. **Earliest start** and **Latest finish** are replaced by one
  **Tested** column — the earliest wafer start (WIR START_T), else the lot start (MIR START_T),
  shown as a local date and sorted as one — since the two sat beside a raw `startT` column
  carrying nearly the same value. Tested, Wafers and Sites each appear only when some file has
  a value: a wafer count alone used to bring in both time columns, blank in every row whenever
  the tester recorded no wafer times, as in every bundled sample. `generate_sample_files.py`
  now writes wafer start/finish times (the bundled samples are not yet regenerated from it).
- **The file filter table is leaner.** For CSV/JSON/Parquet files, columns the column-mapping
  auto-detection (`detectRole`) recognises as per-die or per-wafer — `x`, `y`, `hbin`, `sbin`,
  site, wafer ID, and long-format test name/number/value/limits/units — are no longer offered
  as file metadata. Before, a column was judged only from its first five rows, which often
  agree (one die row shares a `y`), so files showed things like `hbin = 2`, `y = 8`, and a
  file holding W01–W10 showed wafer `W01`. A flat file's lot column (`lot`, `LOT_ID`, …) now
  shares the STDF/ATDF `lotId` column — the key the parser gives it on load — instead of
  forming a second lot column, so a mixed scan shows every file's lot in one place.
  `sample_data/COORDLESS-LOT-01.stdf` is regenerated: its generator
  (`scripts/generate_stdf_coordinateless.py`) wrote 12 stray bytes into the MIR ahead of
  `LOT_ID` and put `JOB_NAM` in the wrong slot, so its lot read as blank. Die data is
  unchanged (the generator is seeded). Metadata columns that no
  file gives a real value for — blank everywhere, or "(varies)" in every file that has them —
  are dropped too (`fileFilterUI.ts`); a column filled in only some files is kept. The checkbox column is gone:
  the row highlight is the selection indicator, rows take keyboard focus in a `role="grid"`
  with `aria-selected`, and Space toggles the focused row. Selection behaviour is unchanged — a
  click still adds or removes a row, as in the test selector and splits dialog, so a selection
  can still be built across several searches. The right-click cell menu is removed; filter from
  the **▾** in the column heading. `UI_STANDARDS.md` notes the checkbox-free variant.
- **"Lot" now means a lot.** With wafers from several lots loaded (or none recording a lot ID),
  tsmap's own text no longer calls them "this lot": the Setup menu hints read "every loaded
  wafer" / "The loaded wafers have no test values to analyse", the pass-bin collision warning
  speaks of "any yield figure pooled across these files", and the diameter dialog asks you to
  check the saved value "still suits the data now loaded". wmap's summary panel, findings and
  reports make the same distinction (WMAP_ISSUES.md #52's batch): *Lot PVT-LOT-05 · 13 wafers*
  for one lot, *26 wafers from 2 lots* otherwise. Tutorial, use-cases and troubleshooting text
  updated to match.
- **`docs/use-cases.md` is now four executable procedures rather than four descriptions.** Each
  gains "Use this when", what it needs, numbered steps, what you should see, how to read the
  result, and where to go next. The correlation workflow in particular now says how to reach
  the matrix, quotes the thresholds it prints for itself (|r| ≥ 0.7 strong, 0.4–0.7 moderate),
  and warns about the two ways to misread it — treating *r* as causation, and pooling wafers
  whose different offsets manufacture a trend that vanishes per wafer. Steps and control names
  were checked against the running app, which corrected two: the Lot menu row is "Splits…",
  and `--tests` only *pre-fills* the test selector — the overlay still appears and still needs
  a confirm click, so the previous "no dialogs" framing was wrong.

- **The bundle identifier is now `com.wafertools.tsmap`** (was `com.paul.tsmap`, which predated
  the move to the wafertools org). Every platform derives its per-application data directory
  from that string, so changing it points the app at an empty one — which to an existing user
  looks exactly like tsmap forgetting their theme, recent files, saved column mappings and
  splits, with nothing to say why, since from the app's side it is simply a first run.
  `src-tauri/src/migrate.rs` therefore runs **before the window is created**, while nothing is
  holding those files open, and copies the whole legacy directory across. It copies the tree
  rather than named files deliberately: the WebView keeps localStorage — where nearly all of
  those settings live — in a layout that is its own business, and copying wholesale carries it
  without this code needing to understand it. It never writes into a directory that already has
  contents (that would overwrite newer settings with older), leaves the original in place, and
  is idempotent; a failure is best-effort and never blocks startup. Eight tests cover it.
  File associations are unaffected — `file_associations.rs` registers under `tsmap.<ext>` and a
  `tsmap` desktop entry, not the identifier.
  **Needs confirming on a real packaged build of each platform before release** — the migration
  is unit-tested, but nothing here can exercise an actual WebView store moving between two
  identifiers. Note also that on Windows and macOS a changed identifier means the installer may
  place the new version alongside the old rather than upgrading it.

- **`docs/web.md`'s "Offline use: Yes (once loaded)" overstated the hosted app.** With no
  service worker, that depends entirely on the browser's cache surviving. The row now says what
  it actually rests on and points at the self-hosted bundle for a dependable offline install.
- **`docs/web.md` claimed the test selector only appears above 200 tests.** It appears for
  every STDF/ATDF load — the overlay *is* the import step. What the size actually decides is
  whether the tests arrive pre-ticked (`AUTOSELECT_CELL_BUDGET`, on tests × dies, not test
  count). Found by driving the app for the new tutorial, where a 7-test lot raised the overlay
  the docs said it would skip. `docs/user-guide.md` had it right all along ("tsmap always shows
  a test selector overlay"), so the two pages had been contradicting each other; the same stale
  ">200" claim in `scripts/capture-definitions.mjs`'s header comment is corrected too.
- **Four themes' accent colour failed WCAG AA as text on their own surfaces.** `--accent` is a
  text colour (`.tb-btn:hover`, `.btn-row:hover`, `.btn-chip:hover`, `.btn-secondary:hover`,
  `.btn-caret.is-on`, `#help-btn:hover`) but is chosen for how it looks against the page, and a
  sweep of all sixteen theme variants against every ground it is painted on found five failing
  blocks: Solarized Light 3.00:1, Solarized Dark 3.09:1 (under AA against every one of its own
  grounds), Light 4.24:1, Auto's light half 4.24:1, Catppuccin Latte 4.42:1. Each accent moved
  the smallest distance that clears 4.5:1 everywhere it is used: `#1d6ba2`, `#65addf`,
  `#1865b4`, `#1865b4`, `#8437e8`.

### Fixed

- **STDF wafer geometry (WCR) was read 2 bytes out of place.** The STDF V4 WCR record starts
  with the wafer size; `parse_stdf.rs` expected a head/site-group prefix that record doesn't
  have, so a real file's wafer size, die size, flat orientation and axis directions were
  misread. The PVT-LOT-05 generator wrote the same prefix, so its test passed; generator
  fixed and `sample_data/PVT-LOT-05.stdf` patched in place. Its gzipped twin
  `sample_data/sample-lot.stdf.gz` — what **Load sample data** and the desktop bundle load — was
  missed and still carried the old layout, so the sample read as dies ~1e-8 mm wide and never
  finished rendering (the wmap side of that hang is WMAP_ISSUES.md #53); it is now regenerated from
  the corrected file. `wcrGeometryFrom` also ignores a WCR record whose `WF_UNITS` is outside the
  spec's 0–4, the signature of a misread record, instead of passing its centre and notch on.
  Also from the STDF V4 check: a
  PTR whose option flag marks its limits *invalid in that record* (bits 4/5, "use the first
  PTR's default") no longer has those unused bytes read as real limits — previously only the
  "no limit" bits (6/7) were honoured. Every other STDF record the parser reads matched the
  spec (`packages/parsers/SPEC_CONFORMANCE.md`).
- **ATDF files are read by the ATDF specification's field order, not STDF's.** Checked
  record by record against the Teradyne ATDF spec (V5.00.00_flx), with each order confirmed
  against the spec's own sample records (`packages/parsers/SPEC_CONFORMANCE.md`). Three records
  were wrong in `parse_atdf.rs`: **MIR** from field 6 on (setup/start time, operator, sublot,
  test code, temperature, revision and exec fields all came from the wrong slots); **WRR**
  lacked `RTST_CNT`, so the good count was read from the abort-count slot; **WCR** used the
  STDF order plus a head/site-group prefix ATDF doesn't have, misreading wafer size, die size,
  flat and axis directions. A new test parses the spec's sample records, because every earlier
  test used helpers built to the same wrong layouts. The fixture generators had matching bugs:
  `generate_sample_files.py` wrote a hardcoded five-field ATDF MIR (so every ATDF sample file
  disagreed with its STDF twin — different job, node and tester, no operator or temperature),
  and both it and `generate_test_suite.py` wrote PTR with one extra blank field, so ATDF test
  names were lost and limits read from the wrong slots (test 1001 loaded as `1001`, no units,
  high limit 0.5, instead of `leakage`, nA, 0.5–5.5). The generators are fixed and the existing
  `.atdf` fixtures were rewritten in place (MIR, PTR and WRR lines only; die data unchanged) —
  regenerating `testdata/` now reproduces every file byte for byte, and each sample ATDF file
  parses identically to its STDF twin. The generators also wrote a bare `0` into ATDF WIR/WRR
  start and finish times (STDF's "not recorded", but not a valid ATDF time), which the file
  filter showed as start/finish `0`; those fields are now blank. **Needs a
  `@wafertools/testdata-parser` minor bump and publish before release** (developed via
  `parser:link`).
- **File filter: the Sites column showed the text `null`** for a file with no site records —
  the scan returns `null`, which the check for `undefined` let through (`fileFilterUI.ts`).
- **Wafers sharing an ID were indistinguishable, and their saved splits could cross over.**
  Loading or adding several lots gives each its own W01; one STDF can also hold the same wafer
  twice (a retest pass). The gallery showed identical card headings, the Splits dialog listed
  identical rows, and — the part that changed data — saved split assignments were keyed on the
  bare wafer ID, so one lot's W01 split overwrote the other's on the next restore; a splits CSV
  row `W01,TT` applied to every W01 loaded. Now: labels are unique (`LOT-A · W01`, then the file,
  then load order `#2`) via one `waferLabels` helper; saved splits are keyed on lot + wafer ID +
  occurrence (older bare-ID entries still restore where the ID is unambiguous, and are refused
  where it is not); the splits CSV gains optional `lot` and `occurrence` columns — old
  `waferId,split` files still load, and a lot-less row naming a shared ID is skipped and
  reported instead of applied to all. The duplicate-ID warning on Add now says how the cards
  will be told apart, and flags a duplicate only load order separates as possibly the same
  wafer loaded twice. Also: the display label (with its lot prefix or split suffix) is no
  longer written into wmap's wafer metadata, so reports and CSV exports carry the real wafer
  ID again — "W01 · TT" had been recorded as a wafer ID whenever split labels were shown; and
  wmap warnings for the second of two same-ID wafers are no longer de-duplicated out of the log.
- **The last-used directory was never remembered on Windows, and had not been since it was
  written.** `commands/last_dir.rs` resolved its state file as
  `$HOME/.local/share/tsmap/last_dir`, and a normally-launched Windows GUI process does not set
  `HOME` — it sets `USERPROFILE`. `std::env::var("HOME")` returned `Err`, the function returned
  `None`, and the feature silently did nothing: no error, no log, the picker simply always
  opened at the OS default. On macOS it worked but wrote to a Linux XDG path rather than
  `~/Library/Application Support`, and on Linux it ignored `XDG_DATA_HOME` — which its sibling
  `file_associations.rs` honours, so two files in one directory disagreed about where
  application data lives. It now asks Tauri for the platform's own app-data directory.
  `docs/web.md` had promised "Last used directory — Remembered between sessions" for desktop,
  unqualified, the whole time.
  Found by asking what actually verified desktop persistence rather than assuming it: the
  localStorage half was fine (Recent files has depended on it since 2026-07-09 and would have
  been visibly dead otherwise) — this, the one preference kept outside localStorage, was not.
  Six tests now cover it, including that a remembered directory which has since been deleted or
  unmounted is refused rather than handed to a dialog as its starting point.

## [0.1.33] — 2026-09-09

### Changed

- **Test-value findings now run automatically when they are cheap, and announce themselves when they are not.** The regional test-value analysis lived only as `Lot ▾ → Show test-value findings`, off by default. Two problems: a reader looking at the Findings panel had no signal that a whole category of finding had been skipped, and nothing would ever send them into that menu to discover it — so most users never saw the analysis at all. Advertising the control could not fix an invisible absence. tsmap now estimates the cost (`src/valueFindings.ts`) and, below a 1s budget, simply runs it and says so in the log; above that it passes wmap a `FindingsNotice` (new in wmap 0.27.0) which draws a row at the top of the Findings section reading "Test-value findings are not included — regional analysis of *N* tests across *M* wafers, about *T*" with an **Analyse** button. The offer and its price arrive together, in the one place the reader is already looking. The cost model is `wafers × dies × tests × 1.2µs`, measured against wmap's own analysis across 5–25 wafers, 10.7k dies and 30–100 tests, where the pass ran 1.9s / 6.7s / 9.7s against a 0.3–1.4s baseline; `src/valueFindings.test.ts` pins it to within a factor of two of those figures, and asserts that `testdata/correlated.csv` (5 wafers, 9,865 dies, 30 tests ≈ 0.35s) lands under the budget while a 25-wafer production lot lands over it. The menu item stays — it is now how you turn the analysis back *off* — and either route marks the choice as the user's, after which the budget stops deciding for them. It remains opt-in above the budget on purpose: defaulting it on would make a large lot feel broken, and a 25-wafer lot with a few hundred tests takes tens of seconds.

### Added

- **Help → About tsmap…** — version and build date, author, licence, and links to tsmap, wafermap and the wafertools site. The app previously stated its version only as a line in the log panel, and stated its authorship and licence nowhere at all. Attribution sits here rather than on the toolbar or a splash screen because MIT already binds the copyright notice to every copy: this is for the person who goes looking, not something to put in front of someone opening a wafer map. The wafermap link is deliberately described as the library this is built on and usable in your own application, so a developer who arrived at the app but actually wants the engine has a route out. `package.json` gained the `author` field it was missing, matching wafermap's.

- **Eight more colour themes, taking the picker from 8 to 16.** Light gains Gruvbox Light, GitHub Light and Catppuccin Latte; Dark gains Dracula, Tokyo Night, GitHub Dark, Gruvbox Dark and Catppuccin Mocha. They are ordinary token sets in `index.html` behind `[data-theme=…]` and entries in `THEME_GROUPS` (`theme.ts`) — no new mechanism, which is the point: the theme system was already one token vocabulary with the app reading nothing else, so adding an arm is data, not code. The wafer map and its Insights charts follow along for free through wmap's `--wmap-*` bridge rather than keeping a palette of their own.
- **Interface zoom.** **Ctrl** (**Cmd** on macOS) with **+** / **−** scales the entire interface and **Ctrl+0** resets it — `zoomHotkeysEnabled` on the main window plus the `core:webview:allow-set-webview-zoom` capability. Distinct from the wafer map's own zoom, which magnifies the map inside its panel and leaves the chrome alone; this is for a high-DPI display or showing the app to a room. The browser build already had this from the browser itself.
- **Resizable columns in the file filter table.** A drag handle on each heading's trailing edge, modelled as a WAI-ARIA window splitter (`role="separator"` with `aria-valuemin`/`max`/`now`) rather than a button or slider, since that is what it is — focusable, with **Left**/**Right** arrows resizing from the keyboard. Columns also auto-fit their content on each scan, with filenames given the most room (they are what the table exists to compare) and a ceiling so one long path cannot blow a column out to fill the table. A column the user has resized themselves is recorded and skipped by the next auto-fit, so a manual width survives a fresh scan instead of being clobbered. Widths are a per-session display preference and are deliberately **not** written into a saved filter — the same reasoning that already kept hidden columns out of one.
- **Open files and Add files each carry a ▾ offering *Choose files…* or *Scan a folder…*.** Without it the folder picker only existed on the start screen, so once anything was loaded there was no visible way to reach it — and the folder *drop* that partly covered the gap always replaces, never appends, so scanning a folder to **add** was impossible. This is the shape the two-button split was meant to have all along: the verb stays on the button (press it and you get the ordinary file picker, unchanged), and the caret answers the separate question of *how to find the files*. A split button rather than a nested caret, because a click target inside a `<button>` is invalid HTML and unreachable by keyboard — two real buttons, joined visually by a shared seam, with `aria-haspopup`/`aria-expanded` on the caret and the accessible name saying which verb it belongs to. The Add caret follows the Add button's own enabled state at all four places that set it, so it never offers to add to nothing.
- **Scan a folder, instead of picking files twice.** The point is not that a folder is fewer clicks — it is that the two dialogs now ask **different questions**. Before, the OS picker asked *which files* and the triage table asked *which files* again. A folder picker asks *where to look*, which the table cannot answer, so the steps stop overlapping. **Scan a folder…** on the start screen opens a native folder picker; the folder's data files are listed and go straight into the filter table. Backed by a new Rust `list_dir_files` command — extension filtering happens there so a folder of 50,000 unrelated files never crosses the IPC boundary, but the extension list is supplied *by* the frontend (`DATA_FILE_EXTENSIONS`, `lib.ts`) so it stays a single source of truth. A recursive walk is bounded on two axes (depth 3, 5,000 files) because the user can point this at any directory including `/` or a network mount; hitting either cap sets `truncated` and is reported, so a partial listing is never presented as complete. Symlinks are not followed (`file_type()`, not `metadata()`), so a link pointing back up the tree cannot loop. Seven Rust tests cover extension matching including double forms (`.stdf.gz`) and case, the subfolder report, depth truncation, and a *directory* named `lot.csv` not being mistaken for a file.
- **Dropping a folder scans it** — and this was previously broken rather than merely absent: a dropped directory path was wrapped as a `FileHandle` and handed to the parser, which could only fail. It now routes into the same scan, which is also what makes folder scanning reachable once data is loaded, where the start screen is gone. A dropped folder always replaces, matching a dropped file: drag-and-drop has no way to express "append", and inventing one silently would be worse than the Add files button already being there. Dropping folders and files together scans the folders and says so rather than silently picking one interpretation.
- **Subfolders are opt-in, asked once, and only when there are any** — `list_dir_files` reports `hasSubdirs` precisely so the prompt isn't shown for a flat folder. On the web there is nothing to ask: `webkitdirectory` returns the whole subtree by construction, so the prompt is desktop-only.

### Changed

- **`check-clones.mjs`** — structural duplicate detection, wired into `check:docs`. Ported from wafermap, where it found four cross-file clones including two that were correctness risks. It compares shape rather than names: identifiers and literals are normalised away and equal-length token windows are matched across files, so code that was copied and then renamed still matches. tsmap comes back clean at the shipped 150-token threshold; the only things below it are `splitsUI` and `testSelectorUI` both implementing the host adapter for `createRangeSelection`, which resemble each other because they conform to one interface — the pattern working, not a clone, and a useful confirmation the threshold sits in the right place.


- **Fourteen off-scale spacing values snapped to the scale.** `3`, `5`, `14`, `18`, `20` and `22px` across `index.html`'s stylesheet, the splits dialog, the test selector, the definitions dialog and the modal base — each defensible alone, collectively a scale nobody was following. Snapped to their nearest step (`3`→`4`, `5`→`6`, `14`→`12`, `18`/`20`→`16`, `22`→`24`), which also unified two dialogs that were padded `16px` and `20px` for no reason. The check's budget is now zero rather than the count it started at, so the next one has to be argued for.


- **`check:drift` now covers all four wafertools repos, not just the pair.** `.github` and `wafertools.github.io` had no checks of any kind, which is backwards: they carry no code, so nothing ever validated them, and between them they are the first thing anyone sees — `github.com/wafertools` renders `.github/profile/README.md`, and the org site renders the site repo's `docs/index.md`. Both are now checked for dead relative links (the bug class that actually happens there — a doc renamed, or a section promised and never written) and for mentioning both projects, since with GitHub Pages there is no funnel: a visitor arrives at the org page, either project's site, or any README, so each surface has to route on its own. A missing sibling repo is a **note, not a failure** — CI clones one repo at a time, and a hard failure there would break every build that isn't a local four-repo checkout.

- **`check:themes` pins the documented theme list to `THEME_GROUPS`.** The picker went from 8 themes to 16 this release, which meant editing `theme.ts`, sixteen CSS blocks, the user guide and CLAUDE.md — and nothing tied the last two to the first. The new check compares **names and order**, not a count: a count catches "8 became 16" and misses a rename, a reorder, or a theme moved between the Light and Dark groups, all of which make the guide wrong in the way a reader actually notices, since the guide is what they scan to find the theme they want. It also verifies the spelled-out count in CLAUDE.md. Wired into `check:docs`, and verified by breaking it three ways — adding a theme without documenting it, renaming one in the docs only, and reordering the documented list.

- **The test selector's "Save list" / "Load list" are now "Save definitions" / "Load definitions", and the saved template is `test-definitions-template.csv`.** The file stopped being a list of tests when it gained spec limits, units and test type in 0.1.24 — it defines tests, and "list" invited reading it as selection-only, which is the half of what it does that people already understood. The Lot ▾ entry, the Help → Definitions file formats… dialog and the user guide all use the new wording. **The file format is unchanged**, so anything saved by an older build still loads, `--tests` is unaffected, and a hand-written file needs no edit; only the buttons, the generated template's filename and the docs changed.

- **The three file buttons became two.** Open files, Filter files… and Add files sat in a row as if they were three choices, but they were never siblings: all three funnel into one `handleFiles(files, isAppend)`, and there are only **two** operations (replace, append) against **two** ways of choosing files (the OS picker, the metadata triage table). Open and Add differ on the verb; Filter differed on the picking method and left the verb unanswered — which is why it serialised, ending in "Load selection…"/"Add selection…" and asking again what the toolbar had already asked, in a second vocabulary. `Filter files…` is gone from the toolbar. The table it opened is not: it is now reached by **Scan a folder…**, by dropping a folder, or from Open/Add when the batch is big enough to be worth triaging (`offerFilterFirst`, unchanged) — which is how it was already partly reachable.
- **The filter table has one confirm button, named for the verb already chosen.** `FileFilterHandlers` gained a required `isAppend`, so the dialog is told rather than asking; the two exits collapse to **Load selected…** or **Add selected…**. Making it required rather than optional meant the compiler, not a reviewer, found both call sites.
- **wmap bumped to 0.27.0** (from 0.26.1), a minor bump. It carries three breaking changes and tsmap is affected by **none** of them: `RenderOptions.showMetadataBadge` → `showIdentity` and `setMetadataBadgeVisible` → `setIdentityVisible` (tsmap never set either — it lets the identity default), `HoverTextOptions.waferMeta` removed (never passed), and the `--wmap-bar-fill-muted` theming token removed (never set; tsmap's theme blocks define `--wmap-bar-fill` only). The one change that *did* reach this repo is not an API break at all: the Insights tab's pickers stopped being native `<select>` elements, so the scenario harness had to start driving them by click — see `setInsightsGroupBy` below. Headline additions tsmap gets for free: a per-test pass-rate chart split by group (the chart a split experiment is actually run to produce), a wafer-to-wafer trend chart, split comparison in the lot summary report, population tiles on the Insights Overview, and the `inferred-pitch` advisory downgraded from error to warning — which clears the permanent red banner tsmap's diameter-only wafer-geometry override used to leave on screen with nothing available to dismiss it. Full list in wafermap's own `CHANGELOG.md` [0.27.0]. **Publish, unlink and pin to `^0.27.0` before releasing this.**
- **Every styled button now takes its appearance from one shared class**, enforced by a new `check:buttons` (`scripts/check-button-styles.mjs`, wired into `check:docs`). "The secondary button" had four independent definitions that disagreed on border, colour, padding and size, and only one had a hover state — so half the app's buttons reacted to the pointer and half looked like labels. The classes (`.btn-primary`, `.btn-secondary`, `.btn-icon`, `.btn-chip`, `.btn-link`, `.btn-row`, `.btn-caret`, `.btn-header`, `.tb-btn`, `.menu-row`) live in `index.html`; the call sites set `className` and nothing else. Worth noting how the first version of the checker failed: it read the assignment with `\.style\.cssText\s*=\s*[^;]+;`, which stops at the first semicolon — one *inside* the CSS string — so it inspected a single declaration and passed everything, and it never looked at the object form `el()` takes, which is how `filterTable.ts` and `fileFilterUI.ts` styled their buttons inline the whole time. The scan is now quote-aware and covers both forms.
- **A distinct-value budget on the styling primitives**, `check:styles` (`scripts/check-style-scales.mjs`, also in `check:docs`). It deliberately does not ask "is this value on the scale?" — that is a per-site question a reviewer can answer. It asks how many distinct literals of a kind exist at all, which is the shape every styling defect found in this pass had: four secondary buttons, two tooltip looks, two card frames, three font stacks, eight radii. Each is defensible read alone; the defect exists only in the comparison, which is why reading one file never finds it. Budgets cover `box-shadow`, `transition`, `line-height`, `letter-spacing` and `font-family`; raising one is meant to be a deliberate act recorded in the file.
- **`check:buttons` now also verifies that a button's class actually reaches it.** The original check asked only whether a button *has* a shared class, which is not the same as being styled — and the gap shipped: an ancestor-scoped class used outside its ancestor passed cleanly while rendering as a raw browser button. It now requires every class used on a button to have at least one rule that stands on its own; a descendant-scoped rule layered on top of a base rule is still fine, which is what local tweaks like `.mapping-tools .btn-secondary { white-space: nowrap }` are. Worth recording how the *first* version of this addition failed its own negative test: it parsed selectors without stripping CSS comments, and the comment left behind where `.tool-btn` had been still named `.tool-btn` — enough to register the class as having a base rule. Comments are stripped first now, and the check is verified both ways: it passes the clean tree and fails when the original defect is reintroduced.
- **`check:styles` now enforces the 12px font-size floor.** A distinct-value budget is the wrong instrument for font-size — the question is not how many sizes exist but whether any is too small — so this is a separate flat check over both `font-size:` in CSS/`cssText` and the `fontSize:` style-object form. Also verified in both directions.
- **The theme picker's option list follows the cross-repo option-list contract** now written down in wmap's `UI_STANDARDS.md` — `listbox`/`option` roles, roving `tabIndex = -1` so rows take real DOM focus and the browser draws its own ring, and exactly three visual states (selected, hover, focus) with no hand-drawn focus indicator. Full keyboard support: Arrow keys move, Home/End jump, Enter/Space select, Esc closes, printable keys type-ahead, focus returns to the trigger on close. This is the tsmap half of the convergence in `WMAP_ISSUES.md` #45 — four option-list implementations across the two repos had drifted into three visible styles, reported from the user's side as "the plot mode dropdown, the Lot ▾ menu and the theme dropdown are three different list styles".
- **`scripts/lib/steps.mjs`'s `setInsightsGroupBy` drives wmap's pickers by clicking**, not by assigning `select.value` and dispatching `change`. wmap 0.27.0 replaces the Insights tab's native `<select>` elements with themed trigger-plus-listbox widgets, so there is no `.value` to assign; `data-wmap-select` still marks the same control, now on the trigger button.
- **`src-tauri` stays on rfd's default GTK3 backend**, with the reasoning recorded in `Cargo.toml` rather than left to be rediscovered. Switching to the `xdg-portal` feature visibly fixed a blank-rows rendering glitch in the filter-type dropdown on Ubuntu (isolated with zenity — same theme, same filter names, clean render, so the bug is in rfd's GTK3 combo code, not tsmap or the system theme). Reverted anyway: `xdg-portal` needs libdbus, a portal backend actually installed at runtime, and falls back to shelling out to `zenity` if the portal call fails — none of which is guaranteed on the AppImage's tiling-WM/minimal-desktop audience. GTK3 is already a hard dependency via WebKitGTK, so it imposes nothing extra. Trading a cosmetic dropdown glitch for the file and folder pickers failing outright on some installs is the wrong trade; the blank rows remain a known cosmetic limitation.

### Fixed

- **A multi-file load flattened every file's test definitions into one list, so wafers were plotted against another file's spec limits.** `main.ts` merged each file's `testDefs` with `Object.assign`, which is last-wins, and handed that single object to wmap for *every* wafer. A test number identifies a test **within one test program**, so across files it is not an identity at all — and tsmap's own fixtures prove it: test 1001 is `vth_n_mV` (mV, 260-380) in `PVT-LOT-05.stdf`, `leakage_nA` (nA, 0-5) in `COORDLESS-LOT-01.stdf` and `leakage` (nA, 0.5-5.5) in `EDGE-LOT-01.stdf`. Loading them together silently discarded two of the three definitions, then plotted, labelled, normalised and capability-scored all three lots against the survivor's — a box plot of nanoamp readings titled `vth_n_mV` with a `USL 380` line across it, a process-capability panel reporting **Ppk −1489**, and drilled-in maps showing every die out of spec. Nothing warned, because by the time the data reached wmap every wafer carried an identical, already-wrong list.

  Each wafer now carries **its own file's** definitions (`RenamedWafer.testDefs`, `currentDefsBySource`, keyed on the `WaferSource` its file's wafers already shared by reference), so wmap reconciles them per wafer and withholds any test number the files disagree about. `currentTestDefs` remains the lot-wide union for what legitimately needs one — the test selector, the test-definitions file, `applyTestSelection` — and is built by a new `unionTestDefs` (`lib.ts`) that reports disagreements instead of silently resolving them. **An absent field is "not stated", never a disagreement:** loading a file that carries limits alongside one that does not is an ordinary, valid combination and merges silently. Only two *stated and different* values collide — a different name, unit or test type means different measurements and the test is withheld from every cross-wafer chart, report and map mode (logged at error, naming both files); different spec limits keep the test and its distributions but withhold capability, spec yield and the limit lines (logged at warning). Limits compare on a relative tolerance rather than exact equality, so a float32 STDF limit and a float64 CSV one cannot manufacture a conflict, and names compare trimmed and case-insensitively so `TEST_TXT` drift cannot withhold data.

  Test-definition overrides now reach the per-file lists as well as the union — applying them to the union alone would have stopped them reaching the map entirely. An override for a number the files disagree about is refused and named, since one definition cannot honestly describe two measurements; a *limits* disagreement is deliberately still accepted, because stating the spec explicitly resolves the ambiguity rather than hiding it. Requires wafermap ≥ 0.27.0 for the per-wafer reconciliation (`mergeTestDefs`) and its two new warnings. See `WMAP_ISSUES.md` #50.

- **The first-pass test scan flattened test definitions across files too, so the selector named a test after whichever file scanned last.** `scanBinaryTests` merged each file's scan result with `Object.assign(merged, result.testDefs)` under a comment asserting "test numbers are the identity key" — the very assumption that does not hold across test programs. The selector then listed test 1001 once, under one of several names, and the user chose it without being told the files disagree. Selection is by test *number*, so the imported data was never wrong; the name it was chosen by was one of several. It now goes through `unionTestDefs`, which gives a deterministic first-wins list and reports the disagreement **at scan time — before the choice**, rather than after the load.

- **A collision report named only the first disagreeing pair, which described the mildest disagreement and hid the worst.** With three lots defining test 1001 as `leakage` (nA), `leakage_nA` (nA) and `vth_n_mV` (mV), the log said only that the first two disagreed — reading as though the third file were not involved, and understating a nA-versus-mV clash as a naming quibble. `TestDefCollision` now carries every distinct stated definition with the first file to state it (`stated`, replacing the `values`/`files` pairs), a later file restating one already named adds nothing, and a name disagreement outranks a limits one on the same number.

- **A multi-file load unioned every file's pass hard bins, which could silently turn a fail bin into a pass bin lot-wide.** `mergePassHbins` unions, so a hard bin marked Pass by one file's HBR became a pass bin for *every* wafer in the load — including wafers from a file that counts it as a fail. Unlike the bin *name* merge beside it, this is not cosmetic: it moves the yield of every wafer the bin appears on, and with it the findings, the region yields and the report. Each file's wafers are now judged by that file's **own** pass bins (`FileDefs.passHbins`, carried per wafer alongside its test defs), and a disagreement is logged naming both files and the bin.

  STDF records only the pass flag (`if hbr.pass { pass_hbins.insert(…) }`), so "this file calls bin 5 a fail" is not stored anywhere — `unionBinInfo` (`lib.ts`) recovers it from the bin appearing on that file's own dies (or in its own HBR names) while absent from its pass list, which is exactly how that file's own yield is computed, and needs no parser change. Absent is not an assertion here either: a file that states **no** pass bins is saying nothing and inherits the lot-wide union, rather than falling back to wmap's `[1]` default, which would itself have reclassified its dies. Bin *names* are still merged lot-wide — that one is cosmetic and touching it would change the gallery legend.

- **A re-parse after changing the test filter produced wafers with no provenance at all.** The "Filter tests…" re-parse path built its wafers straight from the parsed files without stamping a `WaferSource`, so those wafers lost their per-file WCR geometry (`wcrFor` fell through to the no-source entry) — and would have lost their per-file test defs too. It now stamps one source per file, the same shared-by-reference way the load path's `buildRenameRows` does.

- **Vite's dependency scan crawled every `.html` under the project root.** 157 files here: the generated docs site (`site/`), the packaged guide (`public/guide/`), and dozens of Tauri codegen assets and old `.deb` bundle trees under `target/`. `optimizeDeps.entries` now names `index.html`, the only real entry.

  This is **not** covered by `server.watch.ignored`, which was already excluding `**/target/**` for exactly the same "large, high-churn, irrelevant to the frontend" reason. That bounds the file watcher; the dependency scan is a separate setting and had to be told separately — the two read like they should be one thing and are not.

  Scoped as housekeeping, **not** as the fix for the "Failed to scan for dependencies … write EPIPE" that prompted it: bounding the crawl to one entry did not stop that error. EPIPE there is esbuild's child process being killed, and the machine it appeared on was out of swap. Recorded here so the next reader does not mistake this for a cure.


- **A mixed-format batch could become impossible to load, with a refusal that named files you could not see.** "Select none" cleared only the rows currently passing the search/column filter, so narrowing a mixed batch to one format left the others selected and unreachable: the count read "4 selected / 2 shown", the load was still refused as mixed, and no control on screen could clear the offenders. The only escape was guessing the search box was responsible.

  `selectNone` now clears the whole selection. The asymmetry with `selectAll` (still scoped to the shown rows) is deliberate and forced: selection deliberately survives a filter change, because ticking files across two different searches is a real workflow — and once hidden rows can stay selected, a scoped "none" is guaranteed to be able to strand them, while an unscoped "all" would select thousands of unseen files. Both cannot be scoped without recreating this bug.

  Because that asymmetry is invisible on its own, the state it produces is now stated: the count reads `4 selected (2 hidden) / 2 shown / 4 total` whenever the selection reaches beyond the filter, and the mixed-format refusal says how many selected files are hidden and which control clears them. The pre-existing scan summary ("Scanned 4 files — 2 formats — a load must pick just one") is a fact about the scan and is unchanged; it is not a live warning and never cleared, which is part of why the refusal looked stuck.

  No unit test: `buildFilterTable` builds real DOM and this suite runs in node with no jsdom configured, so the behaviour is covered by a scripted end-to-end reproduction rather than a unit test — a real gap, noted rather than papered over.


- **Six clickable things did not react to being pointed at, and a consolidated style constant had never actually been deleted.** Found by a new hover rule in `check-style-scales.mjs` (see wafermap's changelog for the rule itself): a `cursor: pointer` promises interactivity, and an element that offers the promise and does nothing reads as dead. The six were the checkbox rows in the column picker, the value filter and the file-associations dialog, the splits dialog's suffix label and its `.split-label` rows, and an inline link — all now covered by two small shared classes (`.click-row`, `.link-inline`) rather than per-site styling, alongside the blanket `button:hover` rule that already covered every button.

  The same rule surfaced `SECONDARY_BTN_CSS` in `modal.ts`. `index.html`'s own comment states "The constant is gone; this is the single definition" — describing the consolidation onto `.btn-secondary` — but the constant was still exported, unused, and was specifically the copy **without** a hover state, which was the whole reason for consolidating. Anyone importing it would have got back the defect the consolidation removed. Now actually deleted, so the code and the comment agree.


- **Scanning a folder in the BROWSER build failed every file with "file too short to contain a FAR record".** The scan is deliberately lazy — `webPlatform.pickFolder` returns handles with an empty `bytes` and the originating browser `File` parked on `webFile`, so pointing it at a large folder reads nothing until something asks. `materializePicked` is what finally reads those bytes, but it looks at `PickedFile.blob`; `pickedFromHandle` returned a bare `{ handle }` and dropped `webFile` on the floor, so every scanned file reached the parser with zero bytes. The parser then reported the most literal thing it could see — a file too short to hold a FAR record — which reads as corrupt data rather than as data that was never loaded. `webFile` is now declared on `FileHandle` (it was an undeclared excess property) and carried into `blob`, with the coupling stated at both ends.

  The capture harness now falls back to the system Chrome on its own (`scripts/lib/browser.mjs`), matching what `../wafermap` already did. Playwright's bundled Chromium cannot be installed on this machine at all — `npx playwright install chromium` refuses with "Playwright does not support chromium on ubuntu26.04-x64" — so its "download new browsers" banner is advice that cannot be followed, and every capture run dead-ended until someone set `CHROME_PATH` by hand. `CHROME_PATH` still forces a specific binary; it is no longer needed for an ordinary run. The original launch error is rethrown if the fallback also fails, so a genuinely missing browser still reports why the normal path failed.

  Desktop was never affected: Tauri handles carry `path` and the parser reads that. Introduced by the same (unreleased) commit that added folder scanning, so no published build ever carried it — folder scanning is new in this release and the defect was caught before it left the tree. It survived in the working tree only because the one artefact that would have shown it — the file-filter screenshot — had *also* broken in that commit, so it silently kept publishing the pre-feature image. The capture drove a `webkitdirectory` input with a list of individual files, which Chromium now refuses ("requires passing a path to a directory"); it stages the requested files into a temp folder and scans that instead, so the caller's file list still means something rather than the whole 17-entry `testdata/` being swept in. Covered by `src/pickedFile.test.ts`, verified by reintroducing the one-line defect and watching two of its three cases fail.


- **Shift-clicking in the file filter table selected nothing between the two rows** — it just toggled the row under the pointer, because that table had no range-selection code at all. The test selector and the splits dialog both had it; this one never got it, and nothing in `UI_STANDARDS.md` covered selection, so there was nothing to check the third case against. All three now share `src/listSelection.ts`. The convention is the **checkbox-list** one (Gmail/GitHub shaped, which is what these tables are — a plain click toggles and selection accumulates), not the selection-list one (Finder/Explorer, where a click clears the rest): Shift+Click applies **the anchor's own resulting state** across the range, so shift-clicking after *un*ticking the anchor clears the range rather than selecting it — one gesture serving both directions. The anchor is the last row toggled without Shift and Shift never moves it, so repeated shift-clicks re-extend from the same origin instead of chaining off the previous target.
- **Both existing implementations extended from the wrong row after a filter change.** They stored the anchor as an **index into the visible array**, and nothing reset it when the search box narrowed the list — so clicking a row, typing a search, then shift-clicking extended from whatever row had since moved into that slot. The shared implementation anchors on the row's **ID**, which either still resolves to a shown row or doesn't; "doesn't" is a clean no-anchor case rather than a silently wrong range.
- **Range selection had no keyboard equivalent anywhere** (WCAG 2.1.1 — every mouse gesture needs one). All three lists now support **Shift+↑/↓** (move focus and extend), **Shift+Space** (extend to the focused row without moving focus), plain **↑/↓** (move focus and change *nothing* — focus and selection are separate in the WAI-ARIA APG grid/listbox patterns), and **Ctrl/Cmd+A** (select everything currently shown, matching Select all and the header checkbox, which are also filter-scoped). The handler is scoped to the row checkbox so Ctrl+A never steals select-all from the test selector's inline rename field. 16 tests cover the semantics, including both shift directions, anchor stability, and the stale-anchor case above.
- **The mapping dialog's "Load bin definitions…" button was completely unstyled, and ignored the theme.** `.tool-btn` was only ever defined as `.mapping-tools .tool-btn`, and this one button sits in `.mapping-footer > .pass-bin-group` — so no rule reached it. Measured against its correctly-scoped siblings it rendered with the browser's own `2px outset` bevel, `#efefef` background, `#000` text and 13.3px type: hardcoded values that follow no token, so in all eight dark themes it was a light-grey button with black text, sitting beside a properly-styled Cancel. On the column-mapping dialog every CSV/JSON/Parquet load passes through. The fix removes the class rather than re-scoping it: `.tool-btn` was a **fourth definition of the secondary button** — identical to `.btn-secondary` in background, border, colour, radius, font-size and hover, differing only in padding — so all four call sites now use `.btn-secondary`, and what stays behind is layout only (`white-space: nowrap` for that row, `.tool-sep`). `check:buttons` passed this the whole time because it asked whether a button *has* a shared class, never whether the class *reaches* it; see below.
- **Eight hover hints in dialogs were native `title` attributes** — OS-delayed, unthemed, ignoring overlay stacking, invisible to touch, and forbidden by `UI_STANDARDS.md`, which already records the rule being missed twice. `upgradeTitleTooltips` existed but runs **once at startup over `#toolbar` only**, so it never saw a dialog built later. `splitsUI` (split-name chip) and `filterTable` (header checkbox, sort and filter buttons) now call `attachTooltip` directly; `mappingUI`, whose hints are authored inside a markup template, calls `upgradeTitleTooltips(overlay)` after mount. Both paths strip the attribute as they go, so the slow black OS tooltip cannot also fire, and the text is kept as the accessible name. `filterTable`'s `td.title = cellValue` is deliberately untouched — that is the one permitted use, a fallback for text truncated by CSS.
- **Twelve font sizes below the 12px minimum.** CLAUDE.md sets a flat 12px floor because smaller text renders poorly on Windows WebView2 — a platform none of us develops on, so nothing catches it by eye. Sites were at 10px and 11px across `testSelectorUI` (the limits and type columns, on screen in every STDF load), `fileAssociationsUI`, `splitsUI`, `menuSelect` (the trigger caret and the picker's group headers), `main.ts` (recent-files headings and timestamps) and `index.html` (`.tb-caret`, `.btn-chip`). All raised to 12px, with the couple of `min-width`s that constrained them widened to match. This is a visible change to the affected labels.
- **Enter did nothing in the mapping dialog's "Pass bin(s)" field.** The overlay is not a `<form>` and had no key handler, making it the one text input in the app where Enter was inert — splits, wafer geometry, append-confirm and the test selector all apply on Enter. It now activates **Continue →**.
- **Two validation messages were visible-only.** `waferGeometryUI`'s diameter/exclusion error and `fileFilterUI`'s notice had no `role="alert"`, so to a screen reader Apply simply appeared to do nothing — focus never moves and nothing is spoken. Both now announce, matching `mappingUI`, which already did.
- **The test selector's range box read as a second search field, and its one real rule was invisible.** It sat in its own row directly beneath the search input, styled identically — same border, radius, background and `flex:1` — so two boxes of the same shape sat stacked with opposite verbs: the first *filters the view* as you type, the second *ticks checkboxes* on a button press. Worse, the range is scoped to whatever the search and type filter currently show (every branch guards on the visible set), and nothing said so — searching `vth` then applying `1000-1099` silently selects only the vth tests in that range. The range control now sits in the bulk row beside **Select all** / **Select none**, which have always had exactly that same scoping, so the dialog reads as one row that narrows the list and one row that selects within it — grouped by verb rather than by "is a text input". A range naming nothing shown was also a **silent no-op**: the button appeared dead. Matching is now computed over all tests first and intersected with the visible set second, which is what lets the new inline message tell "no test matches that" apart from "4 are hidden by the current filter — clear it to reach them", and report partial reach ("Selected 2. 2 more match but are hidden"). The message is `role="status"`/`aria-live="polite"`, clears whenever the filter moves so it cannot go stale, and **Enter** in the range box now applies it (stopped from reaching the footer's Import button). The range grammar came out of the closure as an exported, filter-blind `matchTestRange` with 13 tests covering the last-dash split, spaced-dash precedence, list-order name ranges, comma unions and the backwards-range case — it was previously untestable and untested.
- **Saving the file filter produced `filter.json.csv`.** `saveTextFile` (`platform.ts`) hardcoded a CSV/TXT dialog filter from back when test definitions were its only caller, and a native save dialog both constrains and *appends* the offered extension. The filter is now derived from the extension of the name actually being saved.
- **The file dialogs opened unlabelled and identical to each other**, so nothing hinted that the batch-scan path wanted a multi-select — the single most common way to use it wrong, since scanning one file at a time defeats the feature. Both now pass a `title` naming what is expected (desktop only; the browser has no native dialog to title). The file-type dropdown also lists CSV, JSON and Parquet separately instead of as one combined entry, which could not narrow to just one of the three.
- **The theme picker's trigger was the only control in the toolbar that did not match its neighbours.** It hardcoded `background: var(--bg-input)` + `--border-mid` — input chrome — so it rendered as a filled pill in a row of transparent outlined buttons. `makeMenuSelect` now sets no colours at all: it takes `opts.className` and `main.ts` passes `tb-btn`, the same class every other toolbar button uses, so the trigger inherits the shared styling including its accent hover. The caret moved from a hardcoded `--text-muted` to `color: inherit`, or it would stay grey while the label went accent. Verified across all 15 named themes: `#theme-select`'s computed background, border and colour are identical to `filter-files-btn`, `add-btn`, `recent-btn` and `lot-btn` in every one. See `WMAP_ISSUES.md` #45.
- **A cancelled column-resize drag left a live `pointermove` listener attached**, so merely hovering the handle afterwards resized the column from a stale start position, and each subsequent drag stacked another listener on top. `pointercancel` — which fires instead of `pointerup` when the browser takes over a gesture or the pointer leaves the window — now tears down alongside it.

## [0.1.32] — 2026-08-28

### Fixed

- **The in-app user guide ignored dark themes entirely — Nord, Dark, and Solarized Dark all rendered it as plain light**, and worse, wmap's own section of the combined guide (which *does* try to follow the theme) came out with pale, near-illegible text on a plain white background. Root cause: `scripts/build-user-guide.mjs`'s generated fragment hardcoded a fixed light-theme colour block (`LIGHT_TOKENS`), scoped so it wouldn't leak into the rest of the app — a holdover from when the guide was a genuinely separate standalone page with no relationship to the app's theme at all. Once the guide was folded back into the same document as the running app (see WMAP_ISSUES.md #37), that hardcoded block started actively shadowing the app's real, live theme tokens sitting one ancestor away, instead of letting them cascade in for free. Removed entirely — the guide's own CSS now references the app's real token names directly (with light fallbacks for the one case where there's no ancestor to inherit from at all: a real separate popup window, browser hosts only). Verified against Nord and Solarized Dark in the desktop-equivalent (in-page) path: fully correct, seamless theming, no code beyond the removal needed. wmap's own half of this fix (a missing `background` on its guide chrome) ships in wmap 0.26.1.
- **wmap bumped to 0.26.1** (from 0.26.0), patch, no breaking changes. Fixes the guide's dark-theme background (companion to the fix above) and `edgeExcluded` dies rendering almost invisibly against the default light data colour scheme (now a visibly darker, distinct grey). Full list in wafermap's own `CHANGELOG.md` [0.26.1]. Published, unlinked, pinned to `^0.26.1`.

## [0.1.31] — 2026-08-28

### Added

- **Bin definitions**: hard/soft bin names and pass/fail flags, either overriding what STDF/ATDF's own HBR/SBR records supplied or supplying them outright for CSV/JSON/Parquet (which have no HBR/SBR equivalent at all). `packages/parsers` (crate bumped to 0.9.0, published) now parses HBR/SBR (1·40/1·50) — and the WCR record (2·30), see below — from both STDF and ATDF, deduping by bin number the same last-record-wins way a real tester's repeated per-site HBRs need. CSV/JSON/Parquet get definitions via a new **Load bin definitions…** button in the column mapping overlay. Once loaded (any format), **Lot ▾ → Bin definitions…** is a Save/Load-only dialog to view/override them — Load re-renders immediately, since bin names and pass/fail feed `buildWaferMap` directly. Multi-file loads/appends merge bin catalogs across files (`mergeBinDefs`/`mergePassHbins`, `lib.ts`), last file wins per bin number. **Known limitation:** the ATDF field order for WCR/HBR/SBR mirrors the STDF binary layout by assumption — not yet verified against a real ATDF file or the ATDF spec directly; flagged for follow-up if a real sample surfaces a mismatch. Published, unlinked, pinned to `^0.9.0`.
- **Wafer diameter & edge exclusion override**: **Lot ▾ → Diameter & edge exclusion…** overrides wmap's inferred wafer size and adds an edge-exclusion band (dies within it are dropped from yield and shown dimmed). Diameter pre-fills from an STDF/ATDF WCR record when present (real data, trusted over inference) or wmap's own geometric inference (only when it resolved real physical units, never a dimensionless grid-step count). Edge exclusion stays disabled until a diameter is set (live-enforced, not just on Apply) — an absolute mm value is only meaningful relative to a confirmed diameter. Both values persist across restarts and apply to every wafer in whatever's currently loaded. New CLI flags **`--wafer-diameter <mm>`**/**`--edge-exclusion <mm>`** set the same values at launch; `--edge-exclusion` alone still applies on top of a diameter already persisted from a previous session, and is ignored with a logged warning if no diameter is available from either source.
- **STDF/ATDF WCR record parsing** (`packages/parsers`, crate 0.9.0): wafer diameter, die pitch, units, flat/notch orientation, and centre position are now read from the file's own WCR record where present (`lib.ts`'s new `wcrGeometryFrom`, the one place unit conversion and wmap-shape mapping happens) — the same geometry the diameter/edge-exclusion feature above uses as its highest-trust source, and now also feeds `buildWaferMap`'s `dieConfig`/`waferConfig.center`/`notch` directly on every load, not just when the dialog is opened.
- **Long CLI flags accept unambiguous prefixes** (mirroring clap's `infer_long_args`) — e.g. `--edge 3` for `--edge-exclusion 3`. An exact match always wins outright; zero matches is "unrecognized option," more than one is "ambiguous option" naming every candidate. Fixes a latent bug in the same pass: `--h` used to silently resolve to a no-op rather than actually printing help.
- **Help → Definitions file formats…**: reachable with nothing loaded (unlike every Lot ▾ dialog), saves a filled-in example of any of the three definitions-file types (test definitions, splits, bin definitions) via the exact formatter its real Save button uses — discoverable without reading the docs first.
- **wmap bumped to 0.26.0** (from 0.25.0), minor (breaking: die-list `Position` column split into `X`/`Y` — tsmap doesn't render the die list's raw columns directly, so no code change needed here). New in-app report modal (`openReportModal` — Summary/Lot report buttons now open in-page instead of `window.open`, no `setReportOpener` wiring needed), a combined guide "Contents" nav (flat, unnumbered, column-flow — see the Help-menu consolidation below) with a find-in-page search box for the in-page guide fallback, new `Ring`/`Quadrant`/`Edge excluded` die-list columns, `analyzeWaferLot`'s `mixedIdentityFields` (lot identity now requires wafer agreement instead of silently taking the first wafer — closes WMAP_ISSUES.md #30), a CSV formula-injection guard, and a fix for edge exclusion silently misbehaving when it exceeds the wafer radius (closes WMAP_ISSUES.md #42). Full list in wafermap's own `CHANGELOG.md` [0.26.0]. Published, unlinked, pinned to `^0.26.0`.

### Changed

- **Help menu consolidated from two entries to one** ("User guide" — "tsmap guide" and "Wafer map reference" are gone). This reverses issue #32's 2026-07-12 cutover to a standalone guide page (WMAP_ISSUES.md #37, 2026-08-28): wmap's guide window gained a Print/Save-as-PDF button and a controller-free `openWaferMapGuide` export, closing the two gaps that had motivated the standalone page, so tsmap's own guide content is folded back into wmap's combined guide window (`scripts/build-user-guide.mjs` now compiles `docs/user-guide.md` to a generated `src/guideExtension.ts` fragment instead of a standalone `public/guide/index.html` page) — one Help entry point, one guide, regardless of load state.

### Fixed

- **A wmap warning (e.g. a geometry advisory) was re-logged to the log panel every time the view re-rendered for any reason** (a Splits change, the new diameter/edge-exclusion dialog, etc.), not just on the load that first produced it — spamming the panel with duplicates of the same message. Now logged at most once per file load.
- **A declined replace-prompt respawn dropped a just-typed `--wafer-diameter`/`--edge-exclusion`** — `respawn_new_instance` forwarded `--tests`/`--splits` to the new process but not the two new geometry flags.

## [0.1.30] — 2026-08-25

### Changed

- **wmap bumped to 0.25.0** (from 0.24.3), a minor bump with no breaking changes. New additive options: `showLegend` (hide the legend/colorbar), `markFailingDies` (diagonal hatch on failing-bin dies — a non-colour pass/fail channel for colour-vision-deficient viewers and greyscale printing), `perCardLegend` (per-gallery-card legends). Also fixes two sequential gallery z-index regressions (generalized via a shared elevated menu layer, `menuLayerFor`, that composes correctly with tsmap's own `zIndex: WAFER_MODAL_OVERLAY_Z` render option), a value-mode gallery with spec-ranged limits silently losing its colorbar, dark-theme map/legend titles rendering near-black, and the gallery's "Wafers" tab (lists only wafers with findings) renamed to "Findings" — checked against this repo's capture scripts, nothing references the old label. No tsmap code changes needed for the bump itself. Published, unlinked, pinned to `^0.25.0`.
- **"Value findings" moved from a bare toggle switch in the app bar into the Lot ▾ menu, renamed "Show test-value findings".** As a bare switch it read "Value findings" with no indication of what it acted on; a menu row has room to name the object, and it now sits with the other lot-scoped controls instead of beside the file buttons. `anchoredMenu.ts`'s `MenuRowOptions` gained a `checked` option (renders ☑/☐, `role="menuitemcheckbox"`, `aria-checked`) so a menu row can act as a toggle, not just a command.
- **A lot cheap enough to hold entirely in memory now pre-ticks every test in the selector**, instead of always starting from empty. Budgeted on tests × dies (the actual cost driver — 20 tests × 500k dies is far heavier than 200 tests × 2k), not test count alone, against a fixed, non-configurable ceiling (`AUTOSELECT_CELL_BUDGET`, 2,000,000) chosen so the bundled sample lot (7 × 2,873 ≈ 20k) clears it by four orders of magnitude. An explicit `--tests` CLI preload still always wins. "Select all"/"Select none" remain available for every other case.
- **`Clear` renamed `Clear files`** and its tooltip clarified to "Unload all files and return to the start screen" — the bare "Clear" read as ambiguous next to the file-list controls (clear a filter? a search?) when it actually resets the whole session.
- **The file-label's minimum truncation width is now 9 characters** (was allowed to shrink to 0), and it hides outright below a 900px toolbar rather than truncating to something unreadable — a collapsed "s…" still occupied toolbar space and held a tooltip while conveying nothing. The log panel now hugs its content up to a `min(120px, 22vh)` cap instead of always claiming a fixed 120px — a fresh session's 4–5 log lines no longer spend a quarter of a short viewport on empty space (and crop the first row of wafer maps through the middle of the disc to do it).

### Fixed

- **Opening the wmap user guide from Help on the web build showed "Opening in browser…" even when the popup was blocked and no window actually opened** — the toast fired unconditionally rather than checking whether a window opened. `platform.openGuide()` now returns whether a real separate window opened; the toast only fires on `true`, and the false case already gets its own visible in-app fallback, which needs no separate confirmation.
- **A blocked popup silently dropped the wmap HTML report (and, less commonly, the guide) on the web build**, with no visible failure — `window.open` returning `null` was never checked at any web call site. New shared recovery in `platform.ts`: same-origin content (the report, a `srcdoc` document) falls back to an in-app modal via a same-origin `<iframe>`; a genuinely external URL that can't be iframed (`X-Frame-Options`) falls back to a "Popup blocked" notice with a real link the user can click — clicking it is a fresh user gesture, so the blocker permits it, and the user recovers in one click instead of hitting a dead button.
- **`setReportOpener` was only ever wired up inside the `isTauri` block**, leaving the web platform's own (already-implemented) `openReport` unreachable — nothing ever called it, so a wmap HTML report request on the web build fell through to wmap's own bare `console.warn` fallback with the report silently lost. Moved out of the `isTauri` guard so both platforms wire it.
- **A previous session's restored wafer splits and the bundled sample lot's own shipped splits were shown identically** — both opened the Splits dialog with an "info" log line implying something unexpected had been restored. `loadSavedSplits` now returns which of `'none' | 'restored' | 'seeded'` happened: a genuine cross-session restore still opens the dialog (nothing the user did asked for it, so it needs to be visible), while the sample's own bundled splits — expected, self-explanatory — just log a line instead of stacking a second dialog on top of the test selector the user has just worked through.

## [0.1.29] — 2026-08-25

### Changed

- **wmap bumped to 0.24.3** (from 0.23.1). Ships, since 0.23.1: metadata reaching the die-list table and its CSV export plus a Summary panel "View die list" link (0.24.0, closes WMAP_ISSUES.md #41); fixes for the die-list modal opening behind a host's own `<dialog>` and the report popup being blocked as an ad (0.24.1); a die-list modal scrollbar fix (0.24.2); and, in 0.24.3, the die-list modal's font and padding rendering incorrectly when opened from a wafer detached into its own popup window, the "Data warnings" popup mispositioning in that same detached-popup case, and a matching fix for the in-app user guide window. No tsmap code changes were needed for the bump itself beyond the removal below. Published, unlinked, pinned to `^0.24.3`.
- **tsmap's own "Die list…" Lot menu entry is gone**, along with the hand-rolled `openDieListDialog()` it opened (`main.ts`) — wmap's Summary panel has shipped an equivalent "View die list" link since 0.24.0 (per-wafer on a single map, lot-pooled with a Wafer column in the gallery), making tsmap's own copy of the same `buildDieListSection` call redundant. Reach it from the Summary panel instead of the Lot menu.

### Fixed

- **Escape while the "No X/Y columns assigned" confirmation was open (inside the column-mapping overlay) closed the entire mapping overlay instead of just that confirmation, discarding the in-progress column mapping.** The mapping overlay's own Escape guard (`mappingUI.ts`) checked for its *other* nested confirm dialog (`tsmap-longformat-backdrop`) but not this one (`tsmap-noposition-backdrop`) — a copy-paste gap from when the no-position confirmation was added after the long-format one. Both sub-modals call `stopPropagation()` on their own Escape handler, which (as the existing long-format guard's own comment already noted) only stops *later* listeners on the same event, not the parent overlay's listener registered *before* it — so the guard has to name every nested sub-modal explicitly; there's no way to make `stopPropagation()` alone sufficient.

## [0.1.28] — 2026-08-23

### Added

- **New app/favicon icon** — a wafer glyph (wafer body, die grid, notch, one highlighted "anchor" die) replaces the old placeholder icon, as pre-rendered `.ico`/16px/32px PNGs (`public/tsmap-favicon*`) rather than a live-scaled SVG, since the source strokes render as sub-pixel hairlines at favicon size. The same glyph, inline and theme-tinted, replaces the old generic "target" icon in the empty-state placeholder (`showEmptyState`, `main.ts`).
- **Live demo: opening tsmap from a link.** `docs/demos/open-from-link.html` — pick a sample dataset and get real, working launch links for both the browser (`?dataUrl=`) and desktop (`tsmap://open?url=...`) paths, plus the equivalent `--url`/`--url-format` CLI line. Linked from the homepage, `web.md`, `integrating-data-selection.md`, and the user guide's "Opening data from a URL" section, which also gained a fuller explanation of how the `tsmap://` handler gets registered (Linux/Windows: every app start; macOS: at install, via the bundle) and what a browser's own "open this link in tsmap?" prompt looks like the first time.
- **`npm run preview:site`** — builds the docs site (`build:site:dev`) and serves it at `localhost:8002`, mirroring wafermap's own script of the same name, so cross-page links and non-Markdown pages under `docs/` (like the new demo above) can be clicked through the way a real visitor would rather than read as source.
- **File associations dialog now has a real screenshot in the user guide**, instead of prose only. Since that dialog is Tauri-only and the screenshot pipeline drives the plain web build, `capture-screenshots.mjs` gained a `screenshotFn`-based capture (`file-associations`) that stubs `window.__TAURI_INTERNALS__.invoke` before navigation so `isTauri` reads true and the dialog's two IPC calls resolve mock data (all three checkbox states shown at once: associated & matched, unassociated, associated-but-stale-path) instead of hitting a real Tauri bridge that doesn't exist in headless Chromium.
- **Scripted demo/investigation scenario tooling** (internal, `scripts/lib/`, `scripts/run-scenario.mjs`, `scripts/scenarios/`, `scripts/generate_edge_corner_lot.py`) — a deterministic, assertion-checked replay of a real investigation against a deliberately-designed 12-wafer dataset (`npm run demo:data && npm run demo:test`), extracted from and now shared with `capture-screenshots.mjs`'s own server/browser/step harness. See `IDEAS.md`'s "Demo/investigation-scenario system" section for the full writeup.

### Changed

- **wmap bumped to 0.23.1** (from 0.23.0). Ships stable `data-wmap-*` DOM hooks on the Insights tab (closes WMAP_ISSUES.md #36 — used by the new scenario tooling above; the 24 existing screenshot captures still use the older heading-text selectors, not migrated in this pass) and a fix for a degenerate-axis pitch bug (#40, below). No tsmap code changes were needed for the bump itself. Published, unlinked, pinned to `^0.23.1`.
- **Dark-theme border/text contrast raised to WCAG 1.4.11** across Dark, Nord, and Solarized Dark (`--border-mid` and `--text-dim`/`--text-faint`/`--text-veryfaint` in `index.html`). The old values measured 1.04–2.4:1 against these themes' own backgrounds — effectively invisible in places (e.g. the empty-state "Supports STDF, ATDF…" subtitle) rather than a deliberately subtle choice. New values are hue-matched per theme and cleared against every surface these tokens actually render on (`bg-app`/`bg-modal`/`bg-overlay`). Light themes were unaffected and left alone.

### Fixed

- **A `.gz`-suffixed sample file failed to load in the browser build when served from GitHub Pages.** GitHub Pages' CDN sets `Content-Encoding: gzip` on `.gz`-named assets, so the browser's own `fetch()` had already decompressed the body before `decompressGzip` (`platform.ts`) ran `DecompressionStream('gzip')` on it a second time, throwing "The compressed data was not valid." (This had shipped without visibly failing, since the Rust parser's own `maybe_gunzip` silently absorbed the already-decompressed bytes downstream — but the error was real.) `decompressGzip` now checks the gzip magic bytes first and returns the input unchanged if they're absent, mirroring the Rust parser's own no-op-when-already-decompressed behaviour. Desktop was never affected (no HTTP transport layer involved).
- **A sparse coordinate-less wafer (only some dies positioned, all confined to one row or column) could render visibly stretched, non-square dies** (wmap 0.23.1, WMAP_ISSUES.md #40) — wmap's pitch inference read "I only ever saw one row" as "this wafer is 2x wider than tall" instead of recognising it as a sampling artefact of partial position coverage. Cosmetic only; die count/bin/yield were unaffected.

## [0.1.27] — 2026-08-16

### Added

- **"Filter files…" — triage a large batch of files before loading any of them.** A new toolbar button scans every file you pick for its lot/wafer-level metadata and puts the results in a sortable, filterable table, so you can narrow a directory of hundreds of files down to the handful you actually want and load only those. The scan is deliberately cheap: STDF/ATDF read only MIR/SDR/WIR/WRR (new `stdf_file_meta`/`atdf_file_meta` parser entry points — no die data, no test records), and CSV/JSON/Parquet read headers plus a sample row. Columns are a dynamic union of whatever metadata the scanned files actually carry, on top of Name/Size/Modified, plus wafer count, earliest start, latest finish and site count for STDF/ATDF. Each column has a checkbox filter (also reachable by right-clicking a cell, pre-set to that cell's value), there's a free-text search across all columns, and the chosen subset loads or appends through the normal pipeline — mapping overlay, test selector, rename and all. A filter can be saved to and reloaded from a self-identifying JSON file, which re-selects every matching row (a column the current batch doesn't have is reported and ignored rather than silently matching nothing, and a file that isn't a saved filter is refused instead of clearing everything). Unlike **Open files**, the scan accepts **mixed formats** — reading metadata doesn't care what format it came from, so a directory of STDF, CSV and Parquet lists in one table with a **Format** column to sort and filter by; the one-format-per-load rule is enforced on the selection at load time instead, inline in the dialog. Zip archives are expanded and scanned entry by entry. Picking more than five files through **Open files**/**Add files** now offers to route them here first. On the browser build the scan reads at most four files at a time and releases each one afterwards, so a large batch doesn't sit in memory all at once. A **Columns ▾** picker hides columns you don't need (a hidden column's filter still applies, and the picker says so), and the last filter you actually loaded with is remembered across sessions and reapplied on open — visibly, with a notice, and without pre-ticking rows. New `src/filterTable.ts` (a generic sortable/filterable table, deliberately knowing nothing about files) and `src/fileFilterUI.ts`.

- **Dies/wafers with no reported X/Y position are now supported everywhere**, instead of being silently dropped at parse time. STDF (the `SENTINEL_I2` marker), ATDF (blank PRR X/Y fields), and CSV/JSON/Parquet (a missing/unmapped/unparseable x or y column) all keep a coordinate-less die rather than discarding it, and surface a `"Wafer {id}: N of M dies have no reported X/Y position"` warning in the log panel when this happens. The column mapping step no longer requires X/Y — leaving both unassigned (or a row missing one) is an explicit, informed choice (a confirmation explains what it means), not a silent drop; assigning only one of the two is still blocked, since a die is either fully positioned or fully unpositioned, never half. A wafer with no reported position never renders as a fabricated map — it shows a compact bin-breakdown or histogram summary instead (colour-matched to the map's own legend/colorbar, including log-scale and spec/data-range awareness), with a **View die list** toggle for the full per-die list and CSV export (and **View chart** back again). A mixed wafer keeps its normal map plus an expandable "+N dies without position data" footer for the rest. New **Lot ▾ → Die list…** shows every die across the whole loaded lot in one table, with its own CSV export. Sample fixtures: `sample_data/COORDLESS-LOT-01.{stdf,atdf}`, `sample_data/TESTNUM-COORDLESS-01.{csv,json,parquet}`. See `WMAP_ISSUES.md` #39 for the full technical writeup, including several follow-up rounds of UI fixes found in manual testing (footer collapse, histogram sizing/colours, table hover, table fill-height). This feature was developed against an unpublished wmap build via the local link workflow; both wmap and `@wafertools/testdata-parser` (below) are the published, re-pinned results.

- **wmap bumped to 0.23.0** for the coordinate-less dies/wafers support above (`isPositionedDie`, `RenderableWaferMap`, and an accessibility pass across `dieList.ts`/`maplessSummary.ts`/`summaryPanel.ts`/the Insights chart legends — see wafermap's own CHANGELOG for the full list). Unlinked and pinned to the published `^0.23.0`.

- **`@wafertools/testdata-parser` bumped to 0.8.0** for the new `stdf_file_meta`/`atdf_file_meta` entry points (above) and the gzip fix (below), both new since 0.7.0. Built in release mode, published, unlinked, and pinned to `^0.8.0`.

### Changed

- **Toolbar restructured.** "Filter tests…", "Splits…", and "Die list…" — three buttons that had grown the row past what its own documented overflow defences were designed for — collapsed into a single **Lot ▾** menu, with group separators now framing File-entry / Lot-operations / destructive (**Clear**) sections. A row that doesn't currently apply (e.g. "Filter tests…" on a file with no test data) shows disabled with the reason in its tooltip rather than being hidden, so the menu's shape stays stable between loads. New shared `src/anchoredMenu.ts` backs all three of the toolbar's popup menus (Recent, Help, Lot) — they'd each grown a byte-identical copy of the same positioning/dismissal shell.

### Fixed

- **`--url-headers` now warns when its file is readable by other users.** That file is the one place in the app a credential can sit; a warning (not a refusal, since it may legitimately live in a CI checkout) catches an accidental `chmod 644` on a token file. Unix only — Windows ACLs don't map onto a permission-bit check.
- **A gzipped STDF/ATDF/JSON/Parquet failed to parse in the browser build.** Only the CSV parser unwrapped a `.gz` container on the bytes path; every other format relied on the caller having decompressed already. On desktop that was invisible, because `read_file::read_bytes` unwraps by file extension before parsing — but the web/WASM build only ever sees raw bytes with no filename to inspect, so any caller that hadn't decompressed first got a parse error. Every `*_from_bytes`-shaped entry point in the parsers crate now calls the new `read_file::maybe_gunzip`, which detects gzip by magic bytes and borrows (no copy) when there isn't one, so a 340 MB non-gzipped STDF costs nothing extra.
- **A toolbar button styled by an unmaintained ID list could silently render unstyled.** Toolbar button CSS was keyed to a hand-maintained `#id-a, #id-b, #id-c { … }` list duplicated across a base rule and a `:hover` rule; a button added without updating both fell through to raw browser-default chrome (visible as a wrapping label on "Die list…"). Replaced with a `.tb-btn` class plus `--primary`/`--danger` modifiers, so a new toolbar button is styled correctly by construction.
- **The die-list table (both the per-wafer "View table" toggle and the lot-wide "Die list…" dialog) was capped at a fixed 360px tall**, leaving a lot of empty space in a large card or the resizable modal, and produced two nested scrollbars inside the modal. It now fills its container.
- **`filterTable.ts` shipped with several sub-12px font sizes** (10–11px), against this project's own documented minimum (Windows WebView2 renders smaller text poorly) — bumped to 12px throughout.

## [0.1.26] — 2026-08-15

### Added

- **Parquet support.** tsmap now opens `.parquet` files alongside STDF/ATDF/CSV/JSON — typed, columnar data through the same column-mapping overlay CSV/JSON already use. Parquet's per-column types (number/bool/string) drive a new `⚠` hint in the mapping table when a numeric-only role (X, Y, a test-value column, …) is mapped to a string-typed column — a check CSV/JSON can't offer, since their cells are untyped text. Native (Tauri) supports every common codec (`snappy`, `gzip`, `lz4`, `brotli`, `zstd`); the web/WASM build supports all of those except `zstd`, whose C library needs a cross-compiler toolchain not assumed to be available wherever the wasm bundle is built — a `zstd`-compressed file parses on desktop and errors clearly on web rather than silently. Row-oriented parsing (no `arrow` dependency), matching this crate's existing row-based model and keeping the wasm bundle small.
- **Open data from a URL, without a human retyping anything.** A caller application can now hand tsmap a URL and have it fetch and load the data itself: `tsmap --url <url> --url-format <stdf|atdf|csv|json|parquet>` on desktop, or `?dataUrl=&dataFormat=` on the web build. This is the programmatic counterpart to the file picker/CLI file paths — not an interactive "type a URL in" dialog. On desktop the fetch (new `reqwest`-based code, tsmap's first network-capable path) happens entirely in Rust *before the window opens*, resolving `--url` to a real local temp file that reaches the frontend indistinguishably from any other CLI file path — so the fetched data reuses the entire existing load pipeline (mapping overlay, test selector, rename, splits) with zero special-casing, and a failed fetch surfaces as an ordinary load error rather than needing its own UI; on the web build it's a direct in-browser `fetch()`, subject to the target server's CORS policy. Desktop also supports `--url-headers <file>` for data APIs that authenticate via a header (e.g. an `Authorization` bearer token) rather than a presigned/self-authenticating link — a small `Header-Name: value`-per-line file, mirroring `--tests`/`--splits`, so the secret never sits on the command line itself. The web build has no equivalent (a header-based secret has nowhere safe to live in a page URL) and still requires a self-authenticating URL. See the guide's new "Opening data from a URL" section.
- **File associations.** A new **Help → File associations…** dialog (desktop only) lets you opt in/out of tsmap being the default handler for `.stdf`/`.atdf`/`.parquet` files, so double-clicking one in a file manager opens it in tsmap — deliberately excludes `.csv`/`.json`, which are already claimed by too many other apps to safely default to. This is an in-app setting rather than an installer option, so it can be changed anytime without reinstalling: a Windows installer can offer per-item checkboxes, but there's no equivalent for a `.deb`/`.rpm`/AppImage install on Linux, so an installer-only mechanism would have been Windows-only. Implemented via the Windows registry (`HKEY_CURRENT_USER\Software\Classes`) and Linux's `xdg-mime`/shared-mime-info/`mimeapps.list`; a restricted/locked-down machine (registry or config-directory write access denied by IT policy) surfaces a clear inline error rather than silently failing. Each row also shows the executable path currently registered for that file type (or that would be registered, if unchecked) — the path the OS will actually launch on a cold double-click, which can silently drift from the tsmap you're currently running (e.g. an association last turned on from a development build); a mismatch is flagged inline instead of surfacing later as a launch failure.
- **`tsmap://` URL scheme (deep link).** A web page can now launch the desktop app directly with `<a href="tsmap://open?url=<data url>&format=<format>">` — the desktop counterpart to the `?dataUrl=` web-build query param, for callers whose users are on the desktop app rather than (or as well as) the browser build. Via `tauri-plugin-deep-link`; on Linux/Windows the OS relaunches tsmap with the link as a plain CLI argument, so it flows through the exact same `--url`/`--url-format` resolution and single-instance forwarding already in place — no new IPC or frontend code. Like the CLI flags, carries no auth of its own; the URL must be self-authenticating.

### Fixed

- **The primary-button contrast fix in 0.1.25's changelog was never actually applied.** That entry described a new `--btn-primary-text` token pairing white/dark text with each theme's button background — but the token was never defined anywhere in `index.html`; `.btn-primary` and the test selector's filter buttons referenced it as if it existed, so it silently resolved to nothing and fell back to unstyled (black) text. Four themes were affected exactly as 0.1.25 described (Light green 2.5:1, Solarized Dark 3.4:1/Light 3.7:1, Nord 4.0:1, all below WCAG AA's 4.5:1) — now genuinely fixed: `--btn-primary-text` is defined once (defaulting to white) and overridden per-theme where white fails, `.btn-primary` reads it instead of a hardcoded white, verified by computing actual contrast ratios against every theme (5.2–7.1:1, all passing).
- **A stale file-association `.desktop` entry on Linux could point at a debug build.** Toggling a file association writes the currently-running binary's path into the association; if that happened to be a `target/debug` build (e.g. via `npm run tauri dev`), a later cold double-click of an associated file launched the debug binary instead of the installed release one, which then failed with "Could not connect to localhost" (the debug build's Vite dev-server URL) since no dev server was running. The new registered-path display above is what surfaces this rather than leaving it as a confusing launch failure; there's no other code change here, since re-toggling the association from the release binary already self-heals it.
- **The URL-import user guide contradicted the desktop implementation.** It claimed URL loading happens "with no local copy," but the desktop build materialises a fetched response as a temporary local file so it can flow through the normal load pipeline — correctly documented in the newer `docs/integrating-data-selection.md`. The user guide now describes the same behaviour: briefly staged to a temp file on desktop, kept in memory on the browser build (which has no local filesystem to write to).

## [0.1.25] — 2026-08-09

CSV/JSON test numbers are now stable across reordering (2026-08-09), a follow-up to
M7 below: duplicate-role validation stopped two columns silently sharing a number,
but the underlying numbers were still fragile in a different way.

### Changed

- **CSV/JSON test numbers no longer depend on column or row order.** They used to be assigned `1001, 1002, …` — for wide format, in the order columns appeared in the mapping table; for long format, in the order test names were first encountered while scanning rows. Either one meant re-parsing the same logical test set after a column was added/removed/reordered, or after a file was re-exported in a different row order, silently renumbered every test — invalidating any saved test list or override keyed by number, with no warning. Numbers are now a deterministic hash of the test's own identity (the source column for wide format, the test name for long format — see `stableTestNumber` in `lib.ts` and its independent Rust mirror in `testdata-parser`'s new `test_identity.rs`), collision-probed so two different tests in one file can never land on the same number. Real STDF/ATDF test numbers are untouched — this only affects the two formats that never had a real test number to begin with.
- **A new `order` field, independent of the number, drives display order.** The test selector used to sort by test number, which happened to equal file order only because numbers were assigned in file order — a coincidence this change would otherwise have broken, since a hashed number has no relationship to where its column sits. `order` (column position for wide format, first-encounter order for long format; absent for STDF/ATDF, where sorting by the real number is still correct) now carries that instead, so tests still list in the file's own order despite the number itself being an arbitrary large integer.
- **Loading a saved test list now recovers a stale number by matching on name.** If a row's saved number isn't in the current scan, its name is checked against the current tests before giving up — this is what makes a saved list, or a list a user hand-edited, survive the numbering scheme changing (or any other renumbering) without needing to know why the number went stale. A name matching more than one current test is never guessed; it's counted and reported separately from a genuinely-unknown test. The load summary now distinguishes three outcomes instead of two: matched by number (silent, as before), recovered by name (new — an info-level note suggesting the list be re-saved), and not found (unchanged). `docs/user-guide.md`'s Test lists section, which documented the old two-outcome "silently skipped" behaviour outright, is updated to match.

### Internal

- The wide-format numbering fix lives in TS (`mappingUI.ts`'s `readMapping` — wide-format numbers are assigned there, before the mapping ever reaches Rust); the long-format fix is duplicated in Rust across `parse_csv.rs` and `parse_json.rs`, which have always had separate, near-identical long-format pivot logic. The two hashing implementations don't need to agree numerically — TS's wide-format numbers and Rust's long-format numbers are computed independently and never compared — but Rust's long-format pass seeds its collision set with whatever wide-format numbers the same mapping already assigned, so the two schemes can't collide within one file even when a mapping combines both (the mapping UI allows this: some columns "Test value", others "Test name"/"Test result").
- The stale-number recovery logic was extracted into a pure, exported `resolveLoadedTestList` (`testSelectorUI.ts`) rather than left inline in the DOM-driven load handler, so it has direct unit test coverage instead of only being reachable through the full overlay.
- Verified end-to-end through the real WASM path, not just `cargo test`: the parsers crate has no local-link workflow for the web build (see this file's "Shared parsers crate" section), so a local `wasm-pack build` was temporarily swapped into `node_modules` to confirm the hash survives the actual browser-facing boundary, then reverted — the published `@wafertools/testdata-parser` package is unchanged on disk. **The crate version must still be bumped and published before any release**, per the existing rule; nothing here does that automatically.

### Fixed

- **A long-format CSV/JSON with a `test_val`-style value column silently collapsed to one test.** `detectRole`'s auto-detection only matched the exact strings `test_value`/`val`/`meas_val`/etc. for the "Test result (long format)" role — a real-world column literally named `test_val` (the bundled `testdata/correlated_long.csv` fixture; presumably not unique to it) matched none of them and fell through to the numeric-fallback heuristic, which classified it as a single ordinary wide-format "Test value" column instead. With `testvalueCol` then unset, the file silently parsed as wide-format with that one bogus column — no error, no warning, ~30 real tests reduced to 1. Added regex fallbacks for both `testname` and `testvalue` (mirroring the existing `loLimit`/`hiLimit`/`units` regex patterns, added for the identical reason: an exact-string list doesn't scale to every real header spelling). Verified against the actual fixture end-to-end: all 30 tests now load. The guide's column-mapping screenshot was captured against the same fixture and silently documented the bug (`test_val` shown mapped to plain "Test value") — recaptured.
- **"Add files" followed by cancelling the column-mapping overlay left a permanently blank window.** `showMappingOverlay` cleared `#map-container` as a side effect of opening, on the assumption it only ever ran before anything was rendered. `handleFiles()` is the shared path for both *Open file* and *Add files*, so appending a CSV to an existing gallery wiped that gallery the moment the overlay appeared — and cancelling restored nothing, leaving the app showing an empty view while still holding the wafers (Add, Splits and Filter tests all stayed enabled). The clear also bypassed `destroyMainView()`, leaking wmap's controller and observers. Clearing the view belongs to `handleFiles`, which does it via `showLoadingState()` only after the cancellable gates resolve; the overlay no longer touches the container at all.
- **Resizing the window permanently retitled the app to an error string.** A module-load debug handler in `index.html` rewrote `document.title` on *any* window error event, and wmap's `ResizeObserver` emits the benign "ResizeObserver loop completed with undelivered notifications" notice during an ordinary resize. The title then stayed `ERR: …` for the rest of the session — the browser tab on web, the OS window title and taskbar entry on desktop, reading as a crash. The handler now fires only for genuine script errors (an error with a source file) and only before the app has booted.
- **wmap's Summary panel rendered near-invisible dark-on-dark text on every dark theme (Dark, Nord, Solarized Dark).** wmap reads its chrome colours from 26 `--wmap-*` custom properties (`WMAP_TOKEN_NAMES` in its own source); tsmap's `:root` block mapped only 20 of them to tsmap's own tokens. The other 6 aren't unstyled when unmapped — wmap falls back to its own hardcoded *light-theme* defaults, because that's what keeps the library usable in a host that sets no theme at all. The one that actually bit: `--wmap-text-strong` (wmap's `CLR.value`, used for the Summary panel's headings and big stat numbers) fell back to `#1f2f43` — near-black — landing on a near-black panel background at under 1.1:1 contrast on every dark theme. `--wmap-err-bg`/`--wmap-err-border`/`--wmap-err-text` and `--wmap-finding-indicator` had the identical gap, just not yet exercised by anything visible in normal use. All six are now mapped; `--wmap-z` is the one token left deliberately unmapped, since tsmap's own z-index scale is defined *above* it on purpose rather than substituted for it.
- **The toolbar pushed the theme picker and Help button off-screen below ~900px**, with no wrap and no overflow, so they could not be scrolled to or revealed. The decorative "or drop a file anywhere" hint now drops out at ≤1100px and the title at ≤700px, and the bar scrolls horizontally as a hard floor. Measured: the right-hand group is reachable at every width down to 640px.
- **The column-mapping Role dropdowns were indistinguishable from text inputs.** `appearance: none` removed the native arrow with no replacement, leaving them pixel-identical to the real text inputs in the adjacent *Test name* column. They now draw a caret (built from gradients rather than an SVG data URI, so it follows the theme).
- **The test selector's memory advisory was never themed.** It read `var(--error, …)` and `var(--warn, …)`; neither token has ever existed (the themes define `--error-text`/`--warn-text`), so all eight themes fell through to hardcoded hex — putting `#fbbf24` amber on High contrast's white ground at about 1.9:1.
- **Column mapping silently accepted duplicate roles.** Two columns set to the same single-valued role (X, Y, wafer, lot, bin, …) resolved by last-one-wins overwrite, discarding the first with no feedback and producing a plausible-looking map built from the wrong column. Now blocked before parsing, with a message naming every clash.
- **"Filter tests…" dropped the memory advisory and the themed confirm.** Both were passed only on the initial load — backwards, since this is the path that can *widen* a selection and force a re-parse. The prompts also fell back to a bare `window.confirm` on this path while using the native themed dialog on the other.
- **The rename overlay and append confirmation had no keyboard exit.** Neither responded to Escape, the rename overlay had no initial focus and ignored Enter, and the append confirmation had no backdrop-click, `role="dialog"` or `aria-modal` — the only two dialogs in the app without any of it. The append confirmation now goes through the shared `openModal`; the rename overlay commits on Enter, cancels on Escape and focuses its first field.
- **Append warnings could print the literal string "undefined"** for a file with no hard-bin column (`hbin` is optional and landed in the bin set), and the "Wafer grid size differs" check only ever compared the X span, so a differing row count passed silently.
- **The primary button failed WCAG AA in four themes.** White on `--btn-primary-bg` measured 2.5:1 in Light green, 3.4:1 in Solarized Dark, 3.7:1 in Solarized Light and 4.0:1 in Nord. A new `--btn-primary-text` token lets Light green use dark ink on its bright brand green (6.5:1) instead of forcing the green darker; Nord and both Solarized themes take their button ground two steps down the same hue (5.1–6.2:1), with `--accent` left at each palette's exact published value so links and active chrome are unchanged.
- **Nord's and Solarized Dark's `--error-text` failed AA against their own app background** (3.05:1 and 3.25:1 respectively) — found while wiring up the new `--wmap-err-*` mapping above, since that reuses `--error-text` and would otherwise have carried the same failure into wmap's own error banner. Both lightened along their existing hue until they clear 4.5:1 against every surface they're actually shown on (Nord 4.54–4.80:1, Solarized Dark 4.82–5.17:1) — still recognisably "Nord red" / "Solarized red", not a different colour family. New `--error-bg`/`--error-border` tokens were added to all eight themes to pair with `--error-text`, mirroring the existing `--warn-bg`/`--warn-border`/`--warn-text` triad.
- **The drop-zone frame advertised two things it did not do** — `cursor: pointer` and a hover highlight with no click handler of its own (only the nested button responded), and a `.drag-over` style that no code ever applied. Both are now wired, on desktop and web.
- **No favicon.** `/favicon.ico` 404'd on every load of the web app; the app now ships a wafer glyph matching its own empty state, which follows the viewer's OS theme.

### Changed

- **Keyboard focus is now visible.** The app previously defined no `:focus` or `:focus-visible` rule anywhere and relied on the UA ring, which resolves near-invisibly against the dark themes' chrome — and most of the UI is built in JS with inline styles. One global rule reaches all of it. The custom dropdown's options, which are `role="option"` divs that never take DOM focus, gained an accent marker: the background swap that was previously the only indicator measured about 1.2:1 on the Dark theme.
- **Modal dialogs follow the APG pattern properly** — Tab is trapped inside the dialog, focus returns to whatever opened it, and Escape inside a text field now blurs the field instead of tearing down the whole dialog (typing a split name and pressing Escape used to close the Splits dialog outright).
- **The custom dropdown stops Escape and Enter from propagating.** Its handler runs in the capture phase, so without this an Escape that closed the menu carried on to `modal.ts`'s document listener and closed the surrounding dialog too — latent today, and guaranteed the moment a menu is used inside a modal.
- **Column mapping scales to wide files** — a column filter, "set everything shown to Test value / Ignore", and a "Reset to auto-detected" that also forgets the saved mapping (previously there was no in-app route back to detection once a mapping had been remembered for a header set).
- **The Splits dialog** commits on Enter in the name field, logs "Clear split" like every other mutating action, and puts the in-use split chips directly under the field they fill rather than several rows below it.

### Removed

- **`src/printTheme.ts`**, which nothing had imported since the print-only guide page was removed. A comment in `scripts/build-user-guide.mjs` claimed it was "still used at runtime for the lot summary report" — it was not; that report is wmap's own HTML, passed through `platform.openReport` untouched.

### Internal

- `escapeHtml` and `basename` were each defined twice (in `mappingUI`/`multiFileUI`, and in `lib`/`recentFiles`); both now live once in `lib.ts`. The Splits dialog's chip builder existed as two verbatim copies. The `overlay-open` body class was added and removed by two modules but styled by none.
- `recentFiles.ts` gained tests — it was the only non-trivial pure module without any — covering the order-insensitive dedupe key and `formatRecentTime`'s month- and year-crossing boundaries. Suite: 197 → 228 tests.

## [0.1.24] — 2026-08-07

### Added

- **`tsmap --version` / `tsmap -V`** prints the version and exits. It previously hit the CLI's unrecognized-flag rule and failed with usage text and exit 1 — despite the project's own docs describing it as the way to read the binary's version. The string comes from `src-tauri/Cargo.toml`, which the existing version-sync guard already pins to `package.json`, so it cannot drift from the version shown in the app. Lowercase `-v` is deliberately not an alias and remains an unrecognized option.

### Changed

- **wmap bumped to 0.22.0** (from 0.21.1), published and pinned at `^0.22.0`. Brings the library's own warning surfacing (a ⚠ toolbar indicator and Summary-panel banner, on by default) and a redundancy collapse in findings, so one edge failure no longer produces a hard-bin row, its identical soft-bin twin, a pass-bin row and a yield row all restating the same fact. Its one breaking change — `StatsSummary.stats.warnings` becoming `WaferWarning[]` rather than `string[]` — does not affect tsmap, which never read that field. 0.22.0 also withdrew four undocumented view-pipeline helpers (`findTestDef`, `resolveTestNumber`, `getUniqueTestNumbers`, `generateTextOverlay`); tsmap uses none of them.

### Fixed

- **wmap advisories about skipped analysis never reached the log panel.** Since wmap 0.22.0 the library raises advisories from two places — the map build (inferred geometry: `partial-coverage`, `geometry-conflict`, `inferred-pitch`) and the analysis (`test-count-capped`). tsmap read only the first, so `test-count-capped` — whose entire meaning is "test-value analysis was skipped and **no** test findings were produced" — was silently dropped, in the case where a user is most likely to wonder why the Insights and Findings panels are empty. `logWmapWarnings` now goes through wmap's own `collectWarnings`, which unions both sources and de-duplicates, and so runs after `analyzeWaferMap` rather than before it.

### Changed

- **Log entries for wmap advisories now carry their severity and code.** A geometry advisory is graded `error` by wmap (dies may be drawn in the wrong place) and now logs as an error — which opens the log panel — rather than as one more `warn` scrolling past; `test-count-capped` stays a warning. Each line names the stable advisory code, e.g. `Wafer W03 [partial-coverage]: …`.
- wmap's own warning indicator (new in 0.22.0, on by default) is deliberately left on alongside the log: the toolbar indicator is discoverable and persists with the map, the log keeps the per-wafer history.
- `eslint.config.js` now ignores the workspace-root `target/` and `.venv/`. Both are generated, and the config already claimed to ignore build output — but this is a Cargo workspace, so Rust/Tauri output lands at the root rather than under the already-ignored `src-tauri/`. `npm run lint` was unaffected (it is scoped to `src`); a bare `eslint .` reported over a thousand parse errors from generated assets.

## [0.1.23] — 2026-08-02

### Changed

- **Dependencies renamed to the `wafertools` npm scope** — `@paulrobins/wafermap` → `@wafertools/wafermap` (pin bumped `^0.20.9` → `^0.21.1` in the same change) and `@paulrobins/testdata-parser` → `@wafertools/testdata-parser`. No functional change; both are scope moves. The GitHub org for both `tsmap` and `wmap` also moved from `telecasterer` to `wafertools`.

### Fixed

- **Yield was being overstated — real probed dies at the wafer edge were silently discarded (wmap 0.20.9).** wmap derived each die's "partial" flag by testing it against the wafer circle, but for data loaded from a file that circle is *inferred*, and an undersized guess marked real tested sites as edge-straddling — greying them out and dropping them from every yield and statistic. A die carrying test results is by definition a site the prober stepped to, so it can never straddle the edge. On the bundled `correlated.stdf` (9865 dies) the effect was 160 dies: stats counted 9705 of them, lot yield read 66.6% instead of **65.5%**, and ring 4 (edge) yield read 20.8% instead of **17.6%**. Every recovered die was a *failing* edge die, so displayed yields drop slightly and are now correct. The toolbar die count and the Insights/summary N also agree again (they differed by exactly the phantom dies). All user-guide screenshots recaptured.
- **wmap's per-wafer advisories now reach the log on single-wafer loads too** — `buildWaferMap`'s warnings (inferred geometry, and 0.20.9's new `geometry-conflict`/`inferred-pitch` codes) were logged for gallery loads but silently dropped when a file contained one wafer, which is the case where a geometry warning is easiest to act on.

## [0.1.22] — 2026-07-28

### Added

- **Help menu feedback** — the "tsmap guide" row is marked with an external-link icon (it's the one row that leaves the app for your browser), and both rows show a brief confirmation toast on click. On desktop the guide can reopen into an already-running but minimized browser window, where nothing visibly happens; the toast confirms the click registered so it doesn't get retried. Only one toast is shown at a time, and it's announced to screen readers (`role="status"`).
- **Marketing pages for the docs site** — a [Features](docs/features.md) tour and a [Use cases](docs/use-cases.md) page, both illustrated with real captured screenshots, plus a "Why tsmap"/"See it in action" section on the docs home page.

### Changed

- **wmap bumped to 0.20.8** (from 0.20.3, the last released pin — 0.20.4 was picked up but never shipped). Drop-in for tsmap, no code changes needed. Brings: viewport clamping for the Test Value submenu and Insights tooltips, expand-modal reparent/close fixes and correct printing of an expanded modal (0.20.4); no more double SI-prefixing when a test's unit is already prefixed, e.g. `MHz`/`nA` rendering as "1.50 kMHz" (0.20.5); a `'metadata'` plot mode and several reticle placement/labelling correctness fixes (0.20.6/0.20.7); and a geometry rewrite onto a single affine transform pipeline that fixes a backwards +X/+Y axis indicator under a data-axis flip, overlapping die rectangles when a non-square die pitch meets a baked wafer orientation, and axis tick labels naming the wrong die coordinate when orientation, data flip and interactive rotation are combined (0.20.8). See WMAP_ISSUES.md's version table.
- **Documented parser throughput now names the machine it was measured on** — the public figures were quoting a benchmark that predated the testdata-parser 0.4.0 rewrite. Re-measured: ~3.5 s / ~96 MB/s for a 341 MB, 266k-die STDF lot on a 2021 ThinkPad, against ~2.3 s / ~148 MB/s on a small desktop; both are now quoted with their hardware rather than a single context-free number.

### Fixed

- **Screenshot captures fail loudly again.** The capture steps that drive wmap's Insights tab locate their targets by its user-visible heading/tab text (its DOM exposes no stable class/id/aria hooks — WMAP_ISSUES.md #36), and every one of them silently did nothing when a match failed, producing a valid-looking screenshot of the wrong state under the right filename — the same defect that shipped six wrong images in July. All four now throw. Also fixed the drilldown capture baking wmap's cursor-following chart tooltip over the data it was meant to show.

## [0.1.21] — 2026-07-20

### Added

- **Test list files can now carry spec limits and test type, not just selection/renames** — the test selector's **Save list**/**Load list** and the CLI `--tests <file>` flag accept an extended, header-driven format: optional `loLimit`/`hiLimit`/`units`/`testType` columns alongside `num`/`name`, letting the file double as a lightweight test-definitions file. Useful for characterisation/test-vehicle work, where spec limits are often defined by simulation or adjusted separately from the test program rather than shipped in the STDF/ATDF data itself. A header row (if present) is matched case-insensitively with common synonyms (`lsl`/`usl` for the limit columns, `type`/`test-type` for test type), can list columns in any order or subset, and old header-less 2-column files keep parsing exactly as before. A specified value always overrides whatever the parser found; a blank field leaves it alone. Loaded/overridden values are shown as always-visible limits and type columns in the selector (previously only shown for the raw parsed value, and only as an occasional override tag) — read-only, since Save/Load is the entire edit workflow, there's no in-app editor. Limits specified for a functional test are dropped with a warning (a pass/fail test has no measured value to check a limit against).

### Changed

- **`@paulrobins/testdata-parser` bumped to 0.5.0** — republishes the functional-test (`testPass`) parser support that shipped in v0.1.20 for the native/desktop build (via the local Cargo crate) but was never pushed to npm, leaving the browser/WASM build silently running the stale 0.4.0 parser for a month with no `testPass` data. Now current on both platforms.
- **New release guard**: `scripts/check-testdata-parser-published.js` (wired into `prebuild`/`prebuild:web`, alongside the existing wmap guard) fails a release build if `packages/parsers/src` has changed since the crate's version was last bumped, if `packages/parsers/Cargo.toml`'s version doesn't match `package.json`'s pinned range, or if that range doesn't resolve to an actually-published npm version — the exact gap that let the above go unnoticed.

## [0.1.20] — 2026-07-19

### Added

- **Command-line file arguments** — `tsmap file1.stdf file2.stdf` opens files directly from a terminal. `--list <file>` reads a newline-delimited list of paths (blank/`#`-comment lines skipped). `--tests <file>` pre-fills the test selector's selection/renames from a saved test list (the same CSV the selector's own **Save list** button produces) — the selector still always opens for a final confirm, per the existing "always shown" rule, it just saves re-picking tests you already chose. `--splits <file>` applies a wafer-splits CSV automatically, the same way the bundled sample lot's splits already do. With no files/`--list` given and stdin piped (never when run interactively), a newline-delimited file list is read from stdin instead. `-h`/`--help` prints full usage. See the [user guide](docs/user-guide.md#command-line) and CLAUDE.md for details.
- **Single-instance forwarding** — launching `tsmap <files>` while an instance is already running hands the files to that window instead of opening a blank second one (`tauri-plugin-single-instance`). With nothing loaded yet, the files open immediately. With data already loaded, a confirmation dialog asks before replacing the view — declining opens the new files in a separate, independent window instead of discarding them. `--new-instance` also lets anyone open a second window deliberately, bypassing the prompt.
- **CLI argument validation** — an unrecognized flag (`--` or single-dash) is now a hard error rather than being silently dropped or misread as a data-file path (e.g. a typo'd `-tests` no longer becomes a bogus "file" named `-tests`). A value flag (`--list`/`--tests`/`--splits`) with a missing value, or one immediately followed by another flag, also errors instead of silently swallowing the next flag as its value.
- **Functional (pass/fail) tests are now first-class** — a test with no measured value, only a recorded pass/fail outcome (continuity, boundary scan, any go/no-go test), no longer gets faked into a `0.0`/`1.0` parametric value with meaningless boxplot/histogram/Cpk/correlation entries. STDF TEST_FLG and ATDF PTR `PASS_FAIL` (previously unread, despite being in the spec) now populate a new `DieResult.testPass` verdict channel, kept separate from `testValues`; FTR records write a verdict only. wmap 0.20.3 (see below) renders this via `passFailDisplay: 'test'` — solid green/red per die instead of a meaningless value gradient — and a "Functional Tests" pass-rate table replaces parametric stats for these tests everywhere (Summary panel, Insights, regional findings). **Desktop only for now** — the native build already ships this (it uses the parsers crate directly), but the browser/WASM build still produces legacy-encoded functional data until `@paulrobins/testdata-parser` is republished (falls back gracefully; see WMAP_ISSUES.md #34). Also fixed a related bug the end-to-end pass surfaced: every `generate_stdf*.py` script was writing a non-spec FTR record (wrong field width, test name in the wrong slot), which silently lost functional test names in the UI ("Test 2001" instead of "scan_chain") — `sample_data/PVT-LOT-05.stdf`/`sample-lot.stdf.gz` regenerated with the fix.

### Changed

- **wmap bumped to 0.20.3** — adds the first-class functional-test (pass/fail) support described above (`TestDef.testType`, `DieResult.testPass`, `passFailDisplay`) — see WMAP_ISSUES.md #34.

### Fixed

- **Toolbar's loaded-file info could wrap onto multiple lines and double the toolbar's height** for a long filename/path. Now truncates with an ellipsis and shows the full text on hover.
- **`tsmap` crashed with a `GLIBC_PRIVATE` symbol lookup error when launched from a terminal that had inherited a snap-packaged app's GTK/GDK/GIO environment variables** (VS Code's snap build, in particular) — these pointed GTK's module loader at `.so` files bundled inside the snap, which pulled in an incompatible `libpthread` at load time. Now stripped at startup on Linux, unconditionally, regardless of how tsmap is invoked.

## [0.1.19] — 2026-07-16

### Added

- **Splits dialog status banner** — a banner at the top of the **Splits…** dialog now shows where things stand: with no assignments yet it explains the two ways to get started (tick wafers and assign below, or load a saved CSV — with its own **Load splits…** shortcut button); once splits exist it becomes a live summary, e.g. *"5 splits assigned to 13 of 13 wafers"*, so a lot whose splits were auto-restored (like the bundled sample data) reads as already done rather than a task waiting to be repeated.

### Changed

- **Splits dialog selection is now visibly action-scoped** — **Assign to selected** and **Clear split** are disabled until at least one wafer is ticked (previously they silently did nothing), the assign button shows a live count ("Assign to 3 selected"), and a hint line explains the disabled state. This distinguishes the splits dialog's transient ticking (scope for the next action) from the test selector's checked-means-imported semantics — the two dialogs look alike and are often seen back to back, which misled users into thinking "Select all" was required here too.
- **wmap bumped to 0.20.2** — Analysis tab reorganized into the opt-in **Insights** tab (`insights: { enabled }` replaces `analysisEnabled`), Summary panel findings filters and combined "Summary report" button, wafer/lot metadata badge, and the new `onSaveText` host hook. tsmap wires `onSaveText` through `platform.saveTextFile`, fixing the Insights tab's **Export CSV** button on desktop (WMAP_ISSUES.md #33); Help menu copy updated to match the Insights naming.
- `npm run wmap:link` creates the `../wmap` symlink directly instead of going through `npm link`, so it no longer depends on npm's global prefix being writable; behaviour is otherwise identical and both guard scripts detect the link the same way.
- Guide screenshot capture (`scripts/capture-screenshots.mjs`) honours a `CHROME_PATH` env var for environments where Playwright's bundled Chromium is unavailable, and the `loadSplitsFile` step tolerates the splits dialog's second "Load splits…" button.

## [0.1.18] — 2026-07-12

### Added

- **Inline test renaming in the test selector** — click a test's name to edit it directly (looks like plain text until hovered/focused; Enter or click-away commits, Esc reverts). Renames persist across "Filter tests…" re-opens and are included in **Save list**, using the same `nameOverrides` mechanism as loading a hand-edited test list file.
- **Recent files** (desktop only) — the last 8 opened file sets are remembered, each with a last-loaded timestamp, for one-click reopen with a remove (×) button. Shown both on the empty state and via a new toolbar **Recent** button that stays available once a file is loaded (not just from the empty state). Persisted to `localStorage`. Requires a native file path to reopen, so this is not shown on the web build.
- **"Load sample data" on the empty state** — loads a bundled synthetic 13-wafer, 5-process-corner demo lot (`sample_data/PVT-LOT-05.stdf`, gzipped to 106 KB) through the normal load pipeline, so a first-time user (or someone getting past the unsigned-installer security warning) can see the app work before opening their own files. Works on both platforms: desktop reads it via a bundled Tauri resource path (`bundle.resources` in `tauri.conf.json`), web fetches it as a static asset — both go through the existing transparent `.gz` decompression, no new parsing code. Its matching process-corner splits (`PVT-LOT-05_splits.csv`) load alongside it and apply automatically via the existing splits auto-restore mechanism, so the demo shows off the **Splits…** feature immediately with no extra step.
- **Single Help menu** — the toolbar `?` button now opens a small menu with two entries: **tsmap guide** (always available) and **Wafer map reference** (enabled once a map/gallery is loaded), replacing what used to be two separate help buttons in two different toolbars.

### Changed

- **User guide rebuilt as a single, self-contained, offline-capable page**, replacing the old in-app modal + separate print-page + GitHub-Pages-hosted-image system entirely. `scripts/build-user-guide.mjs` now compiles `docs/user-guide.md` directly into a standalone HTML page (`public/guide/index.html`) with every image bundled alongside it — no runtime reachability probing, no online/offline fallback text, no coupling to the GitHub Pages deploy schedule. It opens as a bundled local file via the system browser on desktop (fully offline) and a same-origin page on the web build. Printing/saving as PDF is now just the browser's native Ctrl+P on a real page — the old custom print-HTML wrapper is gone. `src/userGuideHtml.ts`, `src/guideImages.ts`, and `src/userGuidePrint.ts` were deleted.
- **All 7 hand-authored HTML "mockups" of tsmap's own UI in the guide (toolbar, column mapping, wafer rename, append-confirm, test selector, splits dialog, log panel) replaced with real captured screenshots** — they no longer silently drift from the actual UI. `docs/tsmap-theme.css` (the CSS that used to style the mockups) was deleted along with them. `scripts/capture-screenshots.mjs`/`capture-definitions.mjs` gained new setup steps (`loadFiles`, `addFiles`, `dismissSelectorThenRename`, `shrinkPanelToContent`) to support capturing these states.
- **wmap bumped to 0.19.0** — exports `openUserGuide()` on both `WaferMapController` and `GalleryController` so a host can open wmap's guide window without a button/DOM dependency; the guide window itself now tries a real `window.open()` popup before falling back to the in-page floating window (mirrors the existing gallery-card-detach pattern). See WMAP_ISSUES.md #32 for the full history, including a same-version wmap fix for a bug where the guide's live demo widgets rendered as empty divs.

### Fixed

- **Shared themed tooltip could render behind later-appended overlays** — `getTooltip()` only appended its singleton element to `<body>` the first time it was ever shown; after that it reused the already-connected node without moving it. Since CSS breaks equal-z-index ties by DOM order, any modal/menu/popup appended to `<body>` afterward (e.g. the new Recent dropdown) would silently outrank the tooltip in paint order despite `--z-tooltip` being the documented top tier. Now re-appends (moves to the end) on every show, so it's always last regardless of what else has been added since.
- **Caught Tauri command errors displayed as "undefined" in the log panel** — `invoke()` rejects with whatever the Rust command's `Err` serialises to (a plain string for `Result<T, String>`), not an `Error` instance, so the codebase-wide `(e as Error).message` pattern silently read as `undefined` and discarded the real message everywhere it was used (7 call sites in `main.ts`). Added `errMsg()` in `lib.ts` (handles `Error`, string, or anything else) and switched every call site to it.
- **"Load sample data" failed with ENOENT on desktop** — `bundle.resources` was configured as a bare string array (`["../sample_data/sample-lot.stdf.gz"]`); Tauri rewrites `..` segments in that form to a literal `_up_` in the resource tree, so the real registered key was `_up_/sample_data/sample-lot.stdf.gz`, not `sample-lot.stdf.gz` as the JS code assumed. Switched to the `{ "source": "target" }` object form, which pins the target name explicitly and avoids the rewrite.
- **Shared themed tooltip text could overflow its background box** — `white-space: pre-wrap` only wraps at existing whitespace/newlines, so a long unbroken string (e.g. a filesystem path, which has no spaces) had nowhere to wrap and spilled past the fixed 280px width instead of staying inside it. Added `overflow-wrap: break-word`.
- Test-name renames were not carried into a later "Filter tests…" re-open — the selector re-seeded from the original first-pass scan, so a rename applied on the initial load appeared to silently revert when reopening the filter dialog (the render/export path was unaffected — only the selector's own display was stale).
- **The Tauri guide-open permission had no effective scope** — `opener:allow-open-path` was listed as a bare permission string, which the plugin itself documents as granting nothing ("without any pre-configured scope"); the guide's Help button silently failed to open on desktop. Fixed by adding an explicit `{ "path": "$RESOURCE/**" }` scope.
- **The web build's guide link silently opened the app itself instead of the guide** — Vite's dev server doesn't resolve a directory-index request (`/guide/`) the way a production static host does, so it fell through to the app's own SPA shell. Fixed by linking to `guide/index.html` explicitly.
- **Guide screenshots displayed at up to double their real size, and squashed out of aspect ratio once wider than the reading column** — every screenshot is captured at `deviceScaleFactor: 2` for crisp text, but nothing told the browser that, so images rendered at their raw (2x) pixel size; and once explicit `width`/`height` were added to fix that, wide images lost their aspect ratio under `max-width: 100%` because `height` stayed pinned to its literal attribute value. Fixed by emitting half-scale `width`/`height` attributes (read from each PNG's real dimensions) and adding `height: auto` alongside `max-width: 100%`.

## [0.1.17] — 2026-07-08

### Added

- **Wafer splits** — assign a process-corner/experiment label to wafers via a new **Splits…** dialog (bulk select with checkbox + shift-click, CSV save/load, auto-restore on later reloads of the same lot). Splits are stored as an ordinary per-wafer metadata field, so every existing grouped chart (yield, boxplot, histogram, correlation, scatter) picks them up with zero changes.
- **In-place group drill-down for Yield and Boxplot** — clicking a grouped bar/box now redraws the same panel one level down to that group's individual wafers, with a **← Back** button to return, instead of always opening a wafer-map modal. Only a genuine wafer-level bar opens the modal.
- **In-app user guide images** — the `?` guide modal shows real screenshots again, loaded from GitHub Pages. A reachability probe (HEAD request against a permanent probe image, with a timeout) runs once per guide open and gates whether images load at all; falls back to a text-only guide with an online-guide link when offline, and each image gets its own `onerror` fallback for the case where general connectivity is fine but one specific image hasn't been published yet. Status is logged to the log panel.

### Changed

- **wmap bumped to 0.18.0** — gallery card detach gets an automatic in-page floating-window fallback when `window.open()` is blocked (fixes a real regression under Tauri), plus a `showExpandButton` option to suppress the redundant expand button/`E` key when wmap is already rendered inside a tsmap modal.
- Screenshot/doc-generation pipeline overhaul (`scripts/capture-screenshots.mjs`, `scripts/capture-definitions.mjs`); user guide screenshots regenerated.
- CI: GitHub Actions dependency version bumps in the Pages deploy workflow.

### Fixed

- **Wafer-splits auto-restore collided across unrelated files** — the restore fingerprint was keyed on wafer ID alone, so two different lots that happened to share a generic wafer-ID convention (`W01`, `W02`, …) would silently inherit each other's split assignments. Now keyed on lot ID + part type + wafer ID (the physical wafer's identity, not the file), so a lot split across several files (e.g. one per test temperature) still restores correctly while unrelated lots no longer collide.
- **Web build hung when the native file picker was cancelled** — closing the Open/Add file dialog via Cancel, Esc, or its own close button left the toolbar stuck on "Waiting for file selection…" forever, since `<input type="file">`'s `change` event never fires on cancel. Now listens for the `cancel` event to reset the UI.
- Pre-push lint error (`prefer-const`) that was blocking pushes.

## [0.1.16] — 2026-07-03

### Added

- **8-theme colour picker** (Auto, Light, Light green, Solarized Light, High contrast, Dark, Nord, Solarized Dark) via a new themed dropdown (`menuSelect.ts`) that avoids native `<select>` misbehaviour on Linux WebKitGTK.
- Print/save-as-PDF action on the user guide modal.

### Changed

- Consolidated the three hand-rolled modals (chart expand, wafer drilldown, user guide) into one shared `modal.ts` implementation.
- **wmap bumped to 0.17.0** — adds `--wmap-*` custom properties for chrome and canvas theming; all 8 app themes now apply to the embedded wafer view with no per-theme duplication (closes WMAP_ISSUES.md #25).
- Hardened the wmap link workflow: a release guard (`check-wmap-published.js`) fails a shippable build if wmap is still npm-linked or its published range isn't resolvable; `vite.config.ts` allow-lists the linked `../wmap` dir for the dev server.
- `actions/checkout` / `actions/setup-node` bumped to v5 in all workflows.
- Added `packages/parsers/README.md` documenting the testdata-parser WASM API.

### Fixed

- CI lint failure (`'controller' is never reassigned, use 'const'`) in `openWaferModal`, resolved as part of the modal consolidation above.

## [0.1.15] — 2026-07-01

### Added

- Shared themed hover tooltip (`tooltip.ts`) replacing native `title` tooltips across tsmap's own chrome (toolbar, chart-card and modal-header buttons, test selector).

### Changed

- **Chart bar drilldown is now a modal over the charts grid instead of a view switch** — clicking a bar opens `openWaferModal()` over the still-mounted grid; closing (Esc / close / backdrop) returns to the exact scroll position and selectors. The old bar multi-select ("shift-click to select several" + "Open selected") was removed in favour of single-click-to-open.
- **wmap bumped to 0.16.1** — first-class `zIndex` render option, replacing the previous global `--wmap-z` mutation workaround.

## [0.1.14] — 2026-06-25

### Added

- Test selector **"scan all N files"** toggle to widen the first-pass scan beyond the largest file, preserving selection across the re-scan.
- **"Value findings" toolbar toggle** to re-run wmap's regional test-value analysis in place on demand (disabled in the charts view, where it doesn't apply).

### Changed

- **Parser performance overhaul (testdata-parser 0.4.0)** — STDF now owns its own record framing/endianness/cold-record decoding (drops the `rust-stdf` dependency) with added big-endian support, ~13% faster (131→148 MB/s on the 341 MB fixture); CSV ~3.4× faster (16→55 MB/s); ATDF ~2.8× faster (22→60 MB/s) via positional field access; JSON gets a wide-format fast path.
- Adopted wmap 0.16.0's `enableTestValueAnalysis: false` default (regional test-value findings now opt-in) for a ~3.9× lot-pipeline speedup — see the new toggle above to restore them on demand.
- Window sizing: 80% of the monitor, centered, computed in Rust before first paint (no flash), 640×480 minimum.
- Missing facet values now fold into an explicit "(none)" group instead of being silently dropped from grouped charts.
- Relabelled the CSV "split" control to "Subdivide file by this column".

### Fixed

- Per-wafer metadata fields were silently dropped during multi-file merge, killing WIR/WRR facets — fixed via a single `toWaferData()` constructor used at every merge site.

## [0.1.13] — 2026-06-22

### Added

- RHEL 8 build + renamed release assets.
- **Lot/metadata faceting across all charts** — wafers now carry provenance (lot, program, tester, node, part type, sublot), surfaced via a "Group by" toolbar control that re-expresses every chart per group (yield, bin pareto, boxplot, histogram, correlation, scatter each do what suits their kind). wmap bumped to 0.15.0 to feed this metadata into map/gallery tooltips.
- **Generic, format-agnostic metadata extraction** (testdata-parser 0.3.1) — every non-empty STDF/ATDF MIR/WIR/WRR field is now emitted as a raw key/value pair and surfaced as a facet; CSV/JSON mapped metadata columns get the same treatment, closing the format-parity gap. New "Test site" CSV/JSON mapping role matches STDF/ATDF per-die site data.

### Fixed

- Correlation matrix no longer renders empty for a low-variation group — falls back to showing the tests with blank cells and a "No significant correlations found" note.

## [0.1.12] — 2026-06-21

### Added

- **Self-contained "Matrix size" control on the correlation matrix** — the panel now owns a Matrix size selector (5–100 tests) that re-filters the full matrix and redraws in place, without rebuilding the charts grid. The caller persists the chosen limit; the panel reports strong/moderate/hidden pair counts and the strongest pair back through a summary line.
- **User guide modal gains a top header** — the in-app `?` guide now has a top header bar with **fullscreen** (toggle with the button or `F`) and **close** (`Esc`, backdrop click, or the icon) buttons, matching the chart expand-modal chrome. The old bottom-only "Close" button is gone. The guide content is capped to a readable 760px column so it doesn't stretch edge-to-edge when fullscreen.

### Changed

- **wafermap updated to 0.14.2** — picks up on-canvas map titles for every plot mode, a legend for `colorBySpec` (Spec pass/fail) mode, value-mode spec controls in the gallery toolbar, and a clearer log-scale colorbar note (`linear — log n/a` when log can't apply). Purely additive; no breaking changes.

### Fixed

- **CI type check failed on a clean checkout** — `src/userGuideHtml.ts` is generated (gitignored) by `npm run build:guide`, normally run by the `predev`/`prebuild` hooks. The `Test` job's `npm run check` had no such hook, so `tsc` couldn't resolve the import and both the Test and Deploy workflows failed. Added a `Build user guide` step before the type check in `test.yml`.

## [0.1.11] — 2026-06-20

*Reconstructed from the release commit (`14adf3e`) — this entry was not written at release time.*

### Added

- **Correlation matrix reworked.** Tests are filtered and sorted by mean |r| descending, so correlated groups cluster top-left. Colour encodes strength only, via `Math.abs(r)` with solid `blendTowardBg()` interpolation rather than alpha compositing, so it respects the user's colour scheme. A summary line counts strong (≥0.7) and moderate (0.4–0.7) pairs and notes how many weak pairs are hidden, scaling the number of displayed tests between 6 and 20 by significance. Tooltips gained test numbers.
- **Chart PNG exports gained a header strip** — bold panel title plus a subtitle carrying filename, wafer/die counts, active test name and timestamp. Applied at save time only; the live UI is unchanged. All chart PNGs now export on a white background.

### Changed

- Scatter panel: the X-axis unit label moved below the axis and centred, and Y-axis unit label spacing increased.
- `testdata/correlated.stdf` regenerated — 30 PTR tests with realistic unclamped values, and the site-monitor group now has independent per-die noise so it no longer forms a spurious dark cluster.
- wmap bumped to 0.14.1.

### Fixed

- **Stale chart data could persist across loads** — `showEmptyState()` now clears every chart cache.
- **Correlation pair counts were computed over the full matrix**, not the displayed tests.
- **ATDF filtered parse kept the *unselected* tests** — an inverted `selected.contains` guard. ATDF also gained a zero-copy UTF-8 parse, with delimiter detection during the join pass.

## [0.1.10] — 2026-06-15

*Reconstructed from the release commit (`04bbe9e`) — this entry was not written at release time.*

### Added

- **User guide** (`docs/user-guide.md`) — a full workflow guide for test engineers, with 19 Playwright-captured screenshots and the `capture-screenshots.mjs`/`capture-definitions.mjs` tooling that produces them.
- **Test selector gained Save list / Load list, range select, and a type filter.**

### Changed

- **The test selector is now always shown** for any file carrying test data (STDF, ATDF, CSV, JSON) — the previous 200-test threshold is gone. It also receives capacity information (die × test count) to drive the memory advisory bar.
- **`parse_stdf_test_names`/`parse_atdf_test_names` return `ScanResult { testDefs, dieCount }`** instead of a flat `HashMap`, which is what makes that memory advisory accurate (testdata-parser 0.2.3; the `normaliseScanResult` compatibility shim is gone with it). The `stdf_test_names`/`atdf_test_names` Tauri commands return `ScanResult` to match.
- The "bin data only" confirmation uses a native dialog on Tauri — `onAsk` is wired to `platform.confirm()` rather than `window.confirm`.
- mappingUI: the "Render maps →" button is now "Continue →".

### Fixed

- **An out-of-memory error during a full parse surfaced as a hang.** The parse is wrapped in try/catch and reports OOM as a readable idle message.

## [0.1.9] — 2026-06-10

### Added

- **Spec limit lines on scatter plot** — when the selected X or Y test has spec limits (LSL/USL), dashed vertical lines (X limits) and horizontal lines (Y limits) are drawn on the scatter canvas. Together they form a pass-region rectangle when both tests have both limits.
- **"Axis includes limits" toggle on boxplot and histogram** — checkbox in each panel's controls row. When on, the axis range expands to include LSL/USL so limit lines are always visible even when they fall outside the data range. Default off (axis fits data only).
- **wmap geometry warnings in log panel** — `WaferMapResult.warnings` (new in wafermap 0.13.5) is now surfaced in the tsmap log panel. The `partial-coverage` advisory fires when inferred wafer geometry may be wrong due to partial data; it now appears as a visible warning instead of a silent `console.warn`.
- **Long-format CSV test data** — `scripts/generate_test_suite.py` generates `*_long.csv` files (one row per die per test with `test_name`, `test_val`, `lo_limit`, `hi_limit`, `units` columns). The mapping UI auto-detects these columns so limits are imported automatically.

### Fixed

- **Chart card PNG save broken** — removing the `HTMLAnchorElement.prototype.click` monkey-patch (see Changed below) also broke the ⤓ save buttons on chart cards (boxplot, histogram, correlation matrix, scatter). Fixed by threading `savePng` through `RenderChartsOptions` and all panel options interfaces down to `cardShell`, so each card's save button calls `platform.savePng` in Tauri and does a proper `document.body`-anchored browser download on web.

### Changed

- **wafermap updated to 0.13.5** — picks up performance improvements (`buildView` scan merges, `getDieAtPoint` spatial index), accessibility improvements (keyboard navigation, ARIA roles), and two new features used by tsmap (see above).
- **PNG save hook replaces DOM monkey-patch** — `renderWaferMap` / `renderWaferGallery` now receive `onSaveImage` (new in wafermap 0.13.5) instead of the previous `HTMLAnchorElement.prototype.click` global override. Cleaner, host-agnostic, no longer affects every anchor on the page. Logged as WMAP_ISSUES.md #12; now resolved.
- **`dev:web` now binds to all interfaces** (`--host` flag added) so the web build is reachable from other devices on the local network (e.g. a Chromebook at `http://<host-ip>:5301`).
- **Lazy boxplot/trend quartile computation** — reverted `enableTestValueAnalysis: true` which caused a 5–8× slowdown on map load (wmap was running five Welch t-test region passes per wafer, per test, up-front — work tsmap never uses). Quartiles are now computed directly from die data in `buildTestBoxplotData` / `buildTrendData`, lazily on panel interaction. Logged as WMAP_ISSUES.md #14.

### Added

- **Web parsing runs in a Worker** — the browser build now parses STDF/ATDF/CSV/JSON in a dedicated module worker (`parserWorker.ts`) instead of on the UI thread, so large files no longer freeze the page. The `platform.ts` web branch routes all eight WASM entry points through the worker (id-correlated messages, bytes transferred, errors/traps reject the pending promise). Tauri is unaffected (it already parses off-thread via `spawn_blocking`).
- **Parser warnings channel** — parsers now return a `warnings: string[]` array (Rust `ParsedStdf.warnings`, TS `ParsedFile.warnings`). Soft-bin fabrication (the 65535 "no soft bin" sentinel mirrored onto the hard bin) is reported here and shown in the log panel instead of being silent. `@paulrobins/testdata-parser` 0.2.2.
- **CSV column mapping UI** — overlay shown after opening a CSV file. Detects column roles automatically (exact name, regex, and token-based fuzzy matching across 30+ naming conventions). User can reassign roles, rename test columns, mark metadata columns, set pass bins, and choose which metadata columns split the gallery into separate wafer cards. Mapping is saved to `localStorage` keyed by header fingerprint and pre-filled on next open of the same schema.
- **Long-format CSV support** — files where each row is one test result for one die (test_name / result columns with repeating X/Y) are detected automatically. A confirmation modal is shown; on confirm the data is pivoted to wide format in Rust before rendering.
- **Rust CSV parser** (`csv_headers` + `parse_csv` commands) — replaces the TypeScript parser. Uses the `csv` crate: streaming, handles quoted fields, BOM, `\r\n`, `#` comment lines, and any file size. Long-format pivot and wafer/split-by grouping run in Rust.
- **Lot-level analysis** — `analyzeWaferLot` is called for multi-wafer renders. The lot summary panel opens by default alongside the gallery, showing cross-wafer yield trends, bin aggregates, ring and quadrant summaries, and lot-level findings.
- **File drop** — files can now be dropped anywhere on the Tauri window. Uses `tauri://drag-drop` event (WebKitGTK intercepts OS drops before the browser sees them; `dragDropEnabled: true` in `tauri.conf.json`).
- **Log panel** — collapsible bar at the bottom of the window. All load events, warnings, and errors are timestamped and shown here. Auto-opens on error. Error count shown in the toggle label.
- **`read_text_file` Rust command** — reads any user-selected path without hitting `tauri-plugin-fs` scope restrictions (which only allow app-specific dirs by default).
- **Empty state** — clean startup screen with a wafer icon and "Open a file to get started" prompt. Replaces the confusing random demo data.

### Fixed

- **PNG save** — wmap creates a detached `<a download>` element that is never added to the DOM, so `document` capture listeners never fire. Fixed by patching `HTMLAnchorElement.prototype.click` in Tauri context.
- **PNG save filename** — zenity on Wayland ignores `--filename` when given a bare name. Pre-seed with `$HOME/<name>.png` so the dialog opens in the home directory with the filename populated.
- **Parser panic-safety on malformed files** — the STDF byte readers now bounds-check (return `Option`) instead of slicing raw, and an off-by-one guard in `parse_prr` was corrected. A truncated or corrupt file now returns an error rather than panicking — in WASM a panic aborted the whole module (blank page, no message). A `console_error_panic_hook` is installed in the WASM build so any residual panic surfaces as a console error. Covered by truncated-input regression tests.
- **STDF soft bin sentinel** — `PRR.soft_bin = 65535` means "not set" in STDF V4. Now falls back to `hard_bin` instead of passing `65535` to the frontend as a spurious soft bin value, and emits a log-panel warning when it does so (see the warnings channel above).
- **CSV/ATDF silent failures** — `tauri-plugin-fs` `fs:default` only allows access to app-specific directories. Text files selected via zenity can be anywhere; now read via `read_text_file` Rust command instead.
- **Column mapping overlay covering gallery toolbar** — overlay changed from `position: absolute` (inside `#map-container`) to `position: fixed; z-index: 200`, covering the entire app window including the wmap toolbar.
- **Gallery not scrollable** — added `overflow-y: auto` to the container in gallery mode.
- **Dark mode form elements** — Ubuntu GTK / WebKitGTK imposes the system light theme on `select` and `input` elements regardless of CSS background. Fixed with `color-scheme: dark`, `-webkit-appearance: none`, and `!important` colour overrides.
- **ATDF and JSON not loading** — these now read via `read_text_file` Rust command, bypassing the `tauri-plugin-fs` scope restriction.
- **ATDF missing from non-Linux file picker** — `tauri-plugin-dialog` filters on macOS/Windows now include `.atdf` and `.atd`.

### Changed

- **Map fills window on resize** — removed the constraining `display: flex; align-items: center` wrapper. wmap's internal `ResizeObserver` re-fits the canvas automatically when the container resizes.
- **Default window size** — increased from 800×600 to 1200×800.
- **TypeScript CSV parser removed** — all CSV parsing now goes through Rust.
- **Charts split into per-chart modules** — the 1,700-line `charts/render.ts` is now one module per chart (`boxplot.ts`, `histogram.ts`, `correlation.ts`, `trend.ts`, `scatter.ts`) sharing chrome from `charts/chartShell.ts`. `render.ts` keeps the bar-chart panel + grid and re-exports the rest, so importers are unchanged. No behaviour change.
