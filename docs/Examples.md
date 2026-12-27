# Interpreting the evidence in Cangwu

## One study day, three outcome domains

Open **Explore a synthetic study set**. In **Response plane**, choose **SIM-16 / MM-D · Day 28 · Simulated D vs reference**. Follow the same comparison into **Immune course**. The example uses continuous scores and reverses the signs of the two outcomes for which lower values favor the study arm.

| Readout | Hedges’ *g* | 95% CI |
|---|---:|---:|
| Host defense | 0.556 | 0.209 to 0.902 |
| Injury restraint | 0.229 | −0.112 to 0.570 |
| Myeloma control | 0.805 | 0.452 to 1.159 |
| Macrophage response | 0.875 | 0.519 to 1.231 |
| Adaptive immunity | 0.706 | 0.356 to 1.056 |

The injury interval spans zero. The other four intervals lie above it. The three outcome domains therefore form an unresolved triad on day 28. Neither the macrophage score nor the adaptive readout substitutes for the missing precision of the injury estimate.

Select the **Host defense** estimate and choose **View group**. The group comprises SIM-04, SIM-10 and SIM-16. The full estimate and the three deletion estimates correspond to the [second figure](figures/sensitivity.svg).

| Study omitted | Studies retained | Pooled *g* | Modified Knapp–Hartung 95% CI |
|---|---:|---:|---:|
| None | 3 | 0.600 | 0.124 to 1.076 |
| SIM-04 | 2 | 0.652 | −0.908 to 2.212 |
| SIM-10 | 2 | 0.497 | −1.347 to 2.342 |
| SIM-16 | 2 | 0.608 | −1.626 to 2.842 |

The small number of studies matters. Each refit uses one degree of freedom for the interval. The effect changes little when SIM-16 is omitted, yet the uncertainty widens substantially. This illustration concerns the behavior of the estimator. All five readouts and all three study identifiers are simulated.

## Matched measurements in human macrophages

[Open the aggregate CSV](../Validation/GSE122160-macrophage.csv) · [GEO series GSE122160](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE122160) · [Platform GPL16686](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GPL16686)

The GEO series contains ten arrays from monocyte-derived macrophages from three healthy donors studied in myeloma-associated contexts. The donor identifier determines which measurements belong together. Different contrasts have different sets of complete pairs.

For this numerical check, an expression summary was calculated from the existing human [defense response to fungus annotation](https://www.ebi.ac.uk/QuickGO/term/GO%3A0050832). The source annotation yielded 51 unique symbols after removal of negated entries. Exact matching of platform RefSeq accessions to [approved HGNC symbols](https://www.genenames.org/help/statistics-and-downloads/) retained 16 symbols, each represented by one probe in the expression matrix. The summary is the unweighted mean of their RMA expression values. Unmatched symbols were omitted. The measured endpoint is an expression summary. Infection status is recorded as **unmeasured**.

| Original comparison | Donor pairs | Mean difference | Paired 95% CI |
|---|---:|---:|---:|
| MM + stroma versus MM | 3 | −0.0582 | −0.2051 to 0.0888 |
| MM versus reference | 2 | −0.2104 | −1.9202 to 1.4994 |
| MM + stroma versus stroma | 2 | −0.0637 | −1.0267 to 0.8992 |

Open the first estimate to see both arm means and the SD of the matched differences. The three contrasts share donors and remain separate. Each interval includes zero. The sign follows the recorded measurement order. It carries no assigned direction of therapeutic benefit.

## A functional readout in circulating monocytes

[Open the aggregate CSV](../Validation/MM-monocyte.csv) · [Mainwaring et al., 1999](https://pubmed.ncbi.nlm.nih.gov/10554805/) · [Table I, p. 950](https://onlinelibrary.wiley.com/doi/pdfdirect/10.1046/j.1365-2141.1999.01455.x#page=3)

Table I lists 26 patients across diagnoses. The mean and SD of the antifungal killing measurement recomputed across those rows were 21.9% and 7.0%, respectively, at the precision of the table. The corresponding source checks for chemotaxis and uptake differed from their printed summaries. The example uses the verified readout and restricts the patient arm to the 19 rows identified as multiple myeloma.

| Group | *n* | Mean | SD |
|---|---:|---:|---:|
| Multiple myeloma subgroup | 19 | 21.21% | 7.02 percentage points |
| Published control group | 21 | 58.50% | 2.30 percentage points |

The unadjusted difference is −37.29 percentage points. In an independent-group approximation, Cangwu reports Hedges’ *g* of −7.150 with a large-sample 95% interval of −8.835 to −5.465. The arm SDs differ appreciably, so the raw difference conveys information that the standardized estimate alone cannot supply. The control data are available in aggregate. This subgroup calculation concerns circulating monocyte function and does not estimate the clinical incidence of infection.

## Numerical checks

The two public examples use day 0 as a cross-sectional index. Open their files separately. Neither example contributes a pooled estimate. Each aggregate row can be checked in **Source ledger**, held out, restored and saved for a later session.

[Detailed comparison](../Validation/Browser-vs-SciPy.csv) · [Numerical summary](../Validation/check-summary.json) · [Browser workflow](../Validation/browser-run.json)

The comparison table contains 11 quantities for each of three matched contrasts and 10 for the independent-group contrast. The reference calculations used NumPy and SciPy, including paired *t* limits and an independent evaluation of the gamma correction for Hedges’ *g*. The maximum absolute discrepancy across 43 entries was 2.62 × 10⁻¹⁴. This verifies numerical agreement for the supplied examples.

The distributed files contain aggregate inputs. The numerical checks can be repeated with [the source tests](Build.md). See [Statistical methods](Statistics.md) for the definitions of the estimators and confidence intervals.
