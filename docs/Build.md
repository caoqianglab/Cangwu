# Source and verification

The release contains a complete offline application in [Cangwu.html](../Cangwu.html). It opens in Chrome and Edge without installing a package, starting a server or sending the input table to a remote host.

## Rebuild the standalone file

Use Node.js 24 in the repository root.

~~~text
node build.cjs
node --test tests/*.test.cjs
~~~

The build combines the HTML template, styles, inline illustration and six JavaScript modules. It also writes the blank input table and the deterministic synthetic study set. The command-line tests use Node's built-in test runner and standard library. The 50 tests cover data validation, matching, effect estimation, pooling, deletion fits, review decisions, output archives and numerical examples.

| Component | Responsibility |
|---|---|
| [Data](../src/data.js) | UTF-8 table parsing, cell validation, duplicate detection and CSV output |
| [Statistics](../src/stats.js) | Independent and paired estimates, finite-sample corrections and random effects |
| [Study model](../src/model.js) | Comparison days, endpoint matching, group eligibility, concordance and sensitivity |
| [Charts](../src/charts.js) | SVG response plane, immune course and forest plots |
| [Exports](../src/output.js) | Reports, saved projects, comparison tables and ZIP generation |
| [Workspace](../src/app.js) | Local import, linked selection, filters, review state and navigation |

## Browser checks

The optional checks use the Playwright library with locally installed Chrome and Microsoft Edge. Make Playwright available to Node in the development environment. None of these dependencies are required to use the released file.

~~~text
node tests/browser.cjs
node tests/chart-hit.cjs
node tests/real-data.cjs
~~~

The first script exercises import, filtering, review, restoring a project and exporting with the network disabled. Eleven viewport sizes are checked in each of five views per browser. The second script tests 117 chart targets, including 15 overlapping targets, and keyboard selection. The last script runs the two [published aggregate examples](Examples.md) in separate workspaces. It writes demonstration reports and project archives into the corresponding validation folders.

## Figure sources

Run `node tools/figures.cjs` with Chrome, Playwright and Times New Roman available. The script recomputes the synthetic example, checks text bounds and writes the workflow and sensitivity illustrations in vector and high-resolution raster formats. The figures use black text and linework on white. The [illustrated guide](../Cangwu-Guide.pdf) embeds both figures.

## Integrity

Download the checksum manifest from the [release](https://github.com/caoqianglab/Cangwu/releases/latest). In PowerShell, compare the printed value for the selected file with its entry in the manifest.

~~~powershell
Get-FileHash -Algorithm SHA256 -LiteralPath ".\Cangwu-Windows.zip"
~~~

The Windows archive contains a separate manifest for its individual files. Extract it into a new directory before opening the launcher.
