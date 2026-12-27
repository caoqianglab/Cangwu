# Cangwu 1.1.0 user guide

When a study reports better infection control in multiple myeloma, what does it report about inflammatory injury and myeloma burden on the same day? Cangwu links these three outcomes to the macrophage and adaptive immune measurements available for the same comparison. Each estimate leads back to the arm summaries and source from which it was calculated.

Extract the distribution and open [Cangwu.html](../Cangwu.html) in Chrome or Microsoft Edge. On Windows, `Start Cangwu.cmd` opens the same file in the default browser. All calculations run locally. The opening screen starts empty. **Save** downloads a project file that preserves the current work beyond the browser session.

## Follow one comparison through the analysis

Choose **Explore a synthetic study set**. The same simulated observations are available in [Synthetic example.csv](../Data/Synthetic%20example.csv). The example contains **18 studies, 18 comparisons, 234 readouts and 53 comparison days**. One readout is one outcome row. A comparison day comprises all rows with the same study, cohort, contrast and numeric day.

### Read three outcomes together

In **Response plane**, leave **Horizontal axis** on **Host defense** and **Vertical axis** on **Injury restraint**. Under **Selected day**, choose **SIM-01 / MM-A · Day 7 · Simulated A vs reference**. Select each estimate in **Matched readouts** to see the source, arm sizes, means, standard deviations and direction.

| Day 7 outcome | Arm 1 mean | Reference mean | Hedges’ *g* [95% CI] |
|---|---:|---:|---:|
| Intracellular infection control score | 54.33 | 50.00 | 0.48 [0.14, 0.81] |
| Inflammatory injury score | 49.74 | 50.00 | 0.02 [−0.31, 0.35] |
| Clonal plasma cell fraction | 44.98 | 50.00 | 0.53 [0.19, 0.86] |

The denominators are 69 and 72 for each row. A higher infection control score favors arm 1. Lower injury scores and clonal fractions favor it, so Cangwu reverses the sign of those two standardized differences. The defense and myeloma intervals lie above zero. The injury interval includes zero, leaving its direction unresolved despite a positive point estimate.

The selected point has separate horizontal and vertical 95% confidence intervals. Its central symbol describes the interval for the third outcome, here **Myeloma control**. A filled circle means entirely above zero, a diamond includes zero, an inverted triangle lies entirely below zero and an open circle marks an absent selected reading. A dashed path connects the available points for this comparison. Each interval is marginal. The aggregate rows supply no covariance for a joint confidence region.

### Establish the measurement schedule

Choose **Course** to open **Immune course** for SIM-01. Under **First reported measurements**, macrophage response first appears on day 7 and adaptive immunity on day 28. The 21-day difference describes the reporting schedule. The data leave the biological onset of each response unknown.

The first complete **triad** of defense, injury and myeloma measurements occurs on day 7. All five tracks are present on two of the three days, days 28 and 84. A cross marks a missing selected reading. Each track has its own vertical scale. Use **Within-comparison record** to inspect values at each day, especially when denominators change during follow-up.

### Explain the difference between 39 and 46 days

Return to **Response plane**. Of the 53 comparison days, 46 report both defense and injury under some definition. Only 39 match the selected definitions. Of these, 33 include the selected myeloma outcome. The seven additional pairs use a binary infection control event in place of the continuous score. You can locate them directly.

1. Open **Myeloma matrix** with **Rows** set to **Myeloma setting** and **Columns** to **Infection class**. Find **After autologous transplant** in the **fungal** column. The cell reads **0 / 8** with **7 any definition**. Its five bars show the share of those eight days reporting each selected endpoint.
2. Select the cell. Cangwu opens the plane with the current endpoint choices fixed. The three studies contribute 36 readouts, yet no day contains the selected defense score. **Different endpoint definition** indicates that another outcome exists on that axis. **Not reported** means the axis has no row that day.
3. Open **Scope & endpoints**. Under **Linked endpoint definitions**, set **Host defense** to **Infection control event · log OR · higher favorable** and choose **Apply selection**. Seven pairs now appear, all with complete triads. The horizontal scale is the log odds ratio. The eighth day still lacks a pair.
4. Choose **Reset scope**. This clears filters and manual definitions while retaining review decisions.

By default **Most reported in scope** selects the most frequent combination of endpoint name, direction and type among retained rows on each axis. File order resolves ties. Filters and exclusions can change that choice. Fix a definition manually before comparing subsets to keep the measurement scale constant.

### Count one day per comparison

In **Myeloma matrix**, the coverage table counts each reported day. **Host defense and myeloma concordance** counts each comparison once. With **Latest complete day** selected, the 18 comparisons yield 2 with opposing intervals, 12 unresolved and 4 without a complete day. Select a nonzero count to see the contributing days, then select a comparison to inspect its course.

Switch to **Earliest complete day**. SIM-16, in **After BCMA-directed therapy**, has three intervals above zero on day 7. Its latest complete day, day 84, is unresolved. Record the day rule with any count you report.

The concordance table assigns **Opposing intervals** whenever one interval lies above zero and another below, even if the third includes zero. Otherwise, any interval touching or spanning zero yields **Unresolved**. The remaining complete triads have all three intervals above or all three below zero. Paired differences retain their raw signs in these categories.

### Trace a review decision into the pooled estimate

1. Open **Source ledger** and enter `SIM-01` in **Find in records**. Select the day 7 infection control score estimate, then **View group**. **Study synthesis** includes all endpoint definitions in the retained scope. In the full example, 83 of 84 groups meet the numerical criteria for pooling.
2. Under **Group members**, verify SIM-01, SIM-07 and SIM-13. Their pooled *g* is **0.16 [−0.79, 1.11]**. Under **Leave one study out**, omitting SIM-01 gives **−0.02 [−3.18, 3.13]**. The interval widens substantially with only two studies. This calculation leaves review decisions unchanged.
3. Select **Review** beside SIM-01. Enter `Synthetic sensitivity exercise` in **Reason or annotation**, check **Hold out of every analysis** and choose **Save decision**. The hold removes all 14 readings across three days of this comparison. The heading now shows **220 readouts and 50 comparison days**.
4. Under **Impact of review decisions**, find the same day 7 score. The shift is **−0.186**, calculated as the retained estimate minus the original estimate before rounding. A shift is available only when both groups yield pooled estimates.
5. To restore the comparison, open **Source ledger**, set **Review status** to **Held out**, select **Held out** on a SIM-01 row, clear the checkbox and choose **Save decision**. Return **Review status** to **All in scope** and clear the search. The heading returns to 234 readouts.

## Prepare an extraction table

Use [Blank template.csv](../Data/Blank%20template.csv) or select **Guide** → **Data dictionary** → **Blank template**. Enter de-identified aggregate summaries. Keep one row per endpoint, axis, comparison and day. A missing outcome needs no row. A measured zero belongs in its numeric field.

### Identify the comparison and outcome

| Fields | Extraction rule |
|---|---|
| `study`, `cohort`, `contrast` | Together these identify a comparison. Use a common study ID for related reports. Give each cohort a non-identifying code. Name arm 1, reference arm 0 and the follow-up origin in the contrast. Preserve that order throughout. |
| `day` | Elapsed days from the declared origin, including zero or fractional days. Values `7` and `7.0` match. Day `7.01` remains separate. |
| `setting`, `compartment`, `origin` | Record the myeloma disease or treatment setting, specimen compartment and macrophage origin. Distinguish separate specimen groups in the cohort code. |
| `infection` | Choose `bacterial`, `fungal`, `parasitic` or `unmeasured`. The last value records absence of a measurement. Infection status remains unknown. |
| `strategy`, `pathway` | Enter the reported intervention class and host pathway. |
| `mm_therapy`, `infection_detail`, `host_node` | Optional treatment background, specific infection label and host receptor or signaling node. Leave unavailable details blank. |
| `axis` | Use `defense` for host defense, `injury` for injury restraint, `myeloma` for myeloma control, `innate` for macrophage response or `adaptive` for adaptive immunity. |
| `endpoint` | Specify the measure, scale and units, including the event definition for binary data. Distinct endpoints may share an axis and day. Each endpoint name may occur only once there for that comparison. |
| `source` | Optional citation or accession with a table, figure or page locator. This can vary by readout. |

Keep the six context fields from `setting` through `pathway` and the three optional context fields consistent across all rows of a comparison. A blank optional field and a named value define separate synthesis groups.

### Choose the design for each row

Enter whole numbers in `n1` and `n0` for the units contributing to that outcome. Verify that each reported measure of dispersion is a sample standard deviation (SD) before filling an SD field. Leave unused numeric cells blank. For independent arms, set `direction` to `higher` or `lower` according to which raw mean or event probability is favorable. A positive oriented estimate then favors arm 1.

| `type` | Required summaries | Estimate |
|---|---|---|
| `continuous` | At least two independent units per arm. Supply `mean1`, `sd1`, `mean0`, `sd0` on the same scale. Use nonnegative sample standard deviations with at least one positive SD. | Hedges’ *g* in pooled SD units |
| `binary` | At least one unit per arm. Enter `events1` and `events0` as whole counts from zero through the arm size. Count each unit with an event once. | Natural log odds ratio |
| `paired` | Set `direction` to `as_reported`. Both counts equal the number of complete pairs, at least two. Calculate the four mean and SD fields on these same pairs and supply `sd_diff`. | Raw mean difference, condition 1 minus condition 0, with a Student *t* interval |

**Two meanings of pairing.** The plane links outcomes reported for the same comparison day, even when their denominators differ. The `paired` design describes a single outcome measured on the same participants or specimens under two conditions or at two times. It requires the positive sample SD of the within-pair differences. This SD must lie between the absolute difference and the sum of the two condition SDs. The marginal SDs alone cannot recover it.

For a separate worked example, choose **Workspace** → **Paste table** from the active project. Paste both lines below, choose **Validate table**, then **Open workspace**. The nine synthetic pairs give a mean difference of 2.00 points, standard error 1.00 and 95% interval [−0.31, 4.31]. Find the estimate in **Immune course** on the macrophage track. A single reported axis is sufficient for this view.

~~~csv
study,cohort,setting,compartment,origin,infection,strategy,pathway,contrast,day,axis,endpoint,direction,type,n1,n0,mean1,sd1,mean0,sd0,sd_diff,source
SIM-P,MM-P,Newly diagnosed,Bone marrow,Resident,unmeasured,Observation,Immune signaling,Follow-up vs baseline from enrollment,7,innate,Macrophage score (points),as_reported,paired,9,9,14,4,12,3,3,Synthetic demonstration
~~~

### Import and verify

1. Save as UTF-8 text with comma, tab or semicolon delimiters. The file limit for a text table is 24 MiB and the row limit is 25,000 outcomes. Include a single header. You may reorder columns and omit optional or entirely unused measurement columns. Use a decimal point, quote cells containing delimiters or line breaks and double any internal quotation marks.
2. Select **Choose a file or drop it here**. For copied cells include the header and select **Paste table** → **Validate table**. From an active project use **Workspace** → **Open file** or **Paste table**.
3. In **Confirm workspace**, check the study and comparison counts, missing sources and continuity corrections. **Open workspace** replaces the current project. Use **Save current** first to retain an existing project.
4. In **Source ledger**, use **Review status** to inspect **No source** and **Continuity correction**. For an estimable binary table containing a zero cell, Cangwu adds 0.5 to all four cells. If neither arm has events or both arms have only events, the odds ratio is undefined and import flags the row.

### Decide whether to interpret a pooled group

Check the original reports for common time origins, comparable measurements, distinct participants and shared controls. A group matches on axis, endpoint, direction, type, day, contrast and all nine context fields. Pooling requires at least two independent studies. A repeated study ID, checked after Unicode normalization, trimming and lowercasing, blocks the entire group. Paired summaries remain individual estimates.

The forest diamond shows the random-effects mean and its 95% confidence interval. The panel reports study count *k*, between-study variance τ² and heterogeneity *I*². The interval describes uncertainty in the mean across studies. See [Statistical methods](Statistics.md) for the Paule–Mandel variance estimate, modified Knapp–Hartung interval and assumptions.

## Save, export and check the record

**Save** preserves the full input, filters, endpoint choices, selected views, holds and annotations in JSON. Use **Open project** on the opening screen to resume. For an analysis archive, first verify the selected day, comparison, concordance rule and synthesis group, then choose **Export** → **Download ZIP**.

| Archive contents | What to check |
|---|---|
| `Reopen.json`, `Original-fields.csv`, `Review.csv` | Complete project, normalized input and current decisions for every comparison, including held and out-of-scope records. |
| `Report.html` | Printable results in the retained scope plus the full project review record, including notes and sources. |
| `Retained-effects.csv`, `Synthesis.csv` | Individual estimates and group status across all retained endpoint definitions. |
| `Linked-days.csv`, `Measurement-timing.csv` | Selected readings per comparison day, first reported days, adaptive minus innate lag, first complete triad and number of days with all five tracks. |
| `Concordance.csv`, `Review-shifts.csv` | One classification per comparison and the changes in affected groups before and after holds within scope. |
| `Paired-effects.svg`, `Immune-course.svg`, `Forest.svg` | Available figures for the current plane, comparison and synthesis group. `Leave-one-out.csv` accompanies a selected pooled group of 3–120 studies. Its `study` column identifies the omitted study. |

For a narrower handoff, **Export** → **Report only** includes retained estimates and sources in scope and omits review notes. **Retained rows** downloads the corresponding input rows across all definitions. **Source ledger** → **Matching rows** uses the ledger search and review status across all pages. That selection can include held records.

## Troubleshooting

| Observation | Check |
|---|---|
| **Check the input table** appears | **All issues** downloads the complete list beyond the first 80 displayed. Correct the indicated lines in the source table and import again. A failed import leaves the active workspace intact. |
| Two rows fail to link | Compare study, cohort, contrast and day. Headers and controlled choices ignore case. Free text matches exactly after trimming. Check the selected endpoint, direction and type on each axis. |
| A matrix dimension is unavailable | Some comparisons lack that field. Choose a reported category in **Scope & endpoints** or select a dimension present throughout the scope. Narrow large grids using the same filters. |
| Points overlap | Use **Selected day** or tab into the chart, move with the arrow keys and confirm with Enter or Space. |
| No observations remain after resetting the scope | Check **Source ledger** → **Review status** → **Held out**. Clear any ledger search before restoring comparisons. |
