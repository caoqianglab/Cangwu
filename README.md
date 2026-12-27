# Cangwu

**Macrophage immunity and host defense in multiple myeloma**

[**Download for Windows**](https://github.com/caoqianglab/Cangwu/releases/latest/download/Cangwu-Windows.zip)　·　[**Single HTML file**](https://github.com/caoqianglab/Cangwu/releases/latest/download/Cangwu.html)　·　[**Illustrated guide (PDF)**](https://github.com/caoqianglab/Cangwu/releases/latest/download/Cangwu-Guide.pdf)　·　[Read online](docs/Guide.md)

A study may report better control of infection at one visit, less inflammatory injury at another, and a marrow response at a third. Each observation is informative. Read together, they raise a more demanding question. **Which outcomes did the investigators actually observe together?**

Cangwu aligns reported effects by study, cohort, comparison and day. It places host defense and inflammatory injury on the same plane and shows how the corresponding myeloma estimate relates to zero. A linked time course brings macrophage and adaptive immune measurements into view. Selecting an estimate reveals the arm summaries, effect scale and source from which it was derived.

## What a point represents

![Cangwu workflow from reported summaries through endpoint alignment, immune measurements and evidence review](docs/figures/workflow.png)

*Figure 1. From study records to joint interpretation.* The central panel follows one synthetic comparison over three days. Four of the five day 28 intervals lie above zero. The interval for injury restraint includes zero.

In the **Response plane**, each point represents two effects from the same comparison on the same day. Its symbol describes the interval for the third outcome. The horizontal and vertical whiskers are separate 95% confidence intervals. An open symbol identifies a missing third reading.

This distinction matters in myeloma, where the [marrow macrophage compartment](https://pubmed.ncbi.nlm.nih.gov/33404860/) and the [burden of infection](https://pubmed.ncbi.nlm.nih.gov/25344526/) have often been examined at different levels of observation. Cangwu preserves the compartment, cell origin, myeloma treatment background, infection context and reported host pathway. A reviewer can trace a macrophage readout to its source while keeping the evidence for infection control and plasma cell response separate.

The **Myeloma matrix** makes the denominator explicit. In the supplied synthetic example, 40 of 53 comparison-days contain all three outcome domains. Requiring the same selected definition on each axis leaves 33 complete triads. The seven additional days use a binary infection-control event in place of a continuous score. Both measurements remain available in the ledger and enter separate analyses.

## How much does a conclusion depend on one study?

![Worked sensitivity analysis with synthetic observations and leave-one-study-out estimates](docs/figures/sensitivity.png)

*Figure 2. Study influence in a synthetic comparison.* For the day 28 host-defense score in cohort MM-D, the pooled Hedges’ *g* is 0.60 (95% CI 0.12 to 1.08). Removing one study at a time leaves all three estimates above zero. Each two-study interval includes zero.

The example separates two properties of the evidence. The **direction** persists across the three omissions. The **precision** depends on retaining the full group. Cangwu exposes both changes, from a single decision in the source ledger to the re-estimated mean, interval and heterogeneity. A decision applies to every reported day of the selected comparison, and the original records remain available for review.

## Start an analysis

1. **Open Cangwu.** Extract the [Windows package](https://github.com/caoqianglab/Cangwu/releases/latest/download/Cangwu-Windows.zip) and double-click **Start Cangwu.cmd**, or open **Cangwu.html** in Chrome or Edge. All calculations run locally. The initial workspace is empty.
2. **Choose the evidence.** Select **Explore a synthetic study set** for a guided first analysis. For your own work, fill the [blank table](Data/Blank%20template.csv) with de-identified summaries. Drag in a UTF-8 CSV or TSV, or paste the table with headers.
3. **Define the comparison.** Open **Scope & endpoints**. Select the clinical setting and the definition of each outcome. Keep these definitions fixed when comparing subgroups. In **Response plane**, choose two axes and select a point to inspect its source.
4. **Read across time.** In **Immune course**, select the study, cohort and comparison. Examine the five tracks and the first recorded day of each immune readout. In **Myeloma matrix**, compare the earliest and latest complete days, with each comparison counted once in each view.
5. **Assess influence.** In **Study synthesis**, choose the endpoint, contrast and day. Inspect the contributing cohorts. In **Source ledger**, record a reason for a hold, then return to the synthesis to compare estimates before and after the decision.
6. **Preserve the analysis.** **Save** writes a project that reopens with its definitions and review decisions. **Export** assembles an HTML report, SVG figures, CSV results and a project file. Use **Report only** for retained results and sources. The full archive includes excluded observations and notes.

## Evidence and calculation

Two public examples illustrate why the unit of analysis matters. The [GSE122160 macrophage summaries](Validation/GSE122160-macrophage.csv) preserve donor pairing across myeloma-associated expression profiles. The [clinical summaries](Validation/MM-monocyte.csv) describe antifungal activity in circulating monocytes from a published myeloma subgroup and controls. The first example measures expression, the second measures function. The [worked analysis](docs/Examples.md) documents each contrast, the sample counts and the numerical checks.

Across the four contrasts, **43 input and output values** agreed with independent calculations to within 2.63 × 10⁻¹⁴ in absolute terms. The [comparison table](Validation/Browser-vs-SciPy.csv) includes the individual differences.

| Research task | Where to begin |
|---|---|
| Prepare a table or reopen a project | [User guide and field definitions](docs/Guide.md) |
| Distinguish independent groups from donor pairs | [Examples from public studies](docs/Examples.md) |
| Examine effect sizes, interval estimates and pooling | [Statistical methods](docs/Statistics.md) |
| Reproduce the illustrated comparison | [Synthetic table](Data/Synthetic%20example.csv) · [Numerical checks](tests/examples.test.cjs) |
| Build and verify the application | [Source and verification guide](docs/Build.md) · [Releases](https://github.com/caoqianglab/Cangwu/releases) |

The workflow diagrams are also available as scalable vectors for close reading. [Figure 1](docs/figures/workflow.svg) · [Figure 2](docs/figures/sensitivity.svg)

## License and citation

Cangwu is distributed under the [MIT License](LICENSE). Commercial use, modification and redistribution are permitted. Copies or substantial portions of the software must retain the copyright and permission notices. The publications and data described in [Examples from public studies](docs/Examples.md) retain their original terms.

If you use Cangwu in research, we welcome a citation to the version you used. Citation is voluntary. [Citation metadata](CITATION.cff) is available for reference managers.

> caoqianglab. (2026). *Cangwu* (Version 1.1.0) [Computer software]. GitHub. https://github.com/caoqianglab/Cangwu/releases/tag/v1.1.0
