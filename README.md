# Union Next Steps hub

A dependency-free GitHub Pages hub with separate dashboards for Growth Track, Dream Team, Baptisms, First-Time Visitors, New Believers, and Member Lifecycle. It also includes weekly Growth Track attendance and a source guide.

Live site: https://falonmb.github.io/unionnextsteps/

## Run and verify

```sh
python3 -m http.server 8000 --directory dist
node scripts/verify.cjs
```

Open http://localhost:8000. No installation is required. Tests reconcile campus totals, reporting periods, and reviewed source controls; exercise prior-year and out-of-order step logic; and verify missing-data handling and aggregate CSV validation. GitHub Actions runs these checks before deploying `dist` on each push to `main`. GitHub Pages uses **GitHub Actions** as its source.

## Sources and definitions

| Dashboard | Source | Reporting basis |
| --- | --- | --- |
| Growth Track | `2026_GT_DT_Dashboard.xlsx`, reconciled Raw Data and detailed reporting tabs | Through Dec 29, 2026: 3,914 unique participants and 1,720 completions. The cover GT Summary retains older 3,910 / 1,717 totals. |
| Dream Team | Same workbook, top Dream Team Conversion table | Exact supplied monthly and YTD values. Month alignment intentionally runs one month behind. YTD 1,164 is retained separately and is not replaced by the sum of visible months. |
| First-Time Visitors / New Believers | `2026 weekend metrics-2.xlsx`, dated campus summary Totals rows | 2026 EOY through Dec 27: 4,937 recorded first-time visits and 4,902 salvation decisions. Every campus, monthly total and year total reconciles to YTD Totals!C2:C11 and B2:B11, including final and special services. Not deduped people. |
| Baptisms | `2026 weekend metrics-2.xlsx`, Baptism row beneath Totals | 1,606 in 2026; all eight campuses and twelve months match YTD Totals!D3:D11. Silver Spring November 3 and Columbia December 9 are included in this workbook and not added again. North Charlotte uses concordsummary2. |
| Weekly GT attendance | `2026 Growth Track Reporting.xlsx` | 7,987 visits across 47 Sundays with reported visits; source dates through Dec 27. Repeat attendance counts each time. |
| Member Lifecycle | `Union_Q1_2026_Report.pdf` | First-time guest cohorts with outcomes through Dec 17 and scheduling exports through Dec 21. Campus and timing detail are Q1 only. |

Growth Track participants have any valid step in the selected period. Completers have all four valid steps and are counted on their latest step date, including prior-year starters. Steps may be taken in any order. Dates before Jan 1, 2020 or after the cutoff are excluded to match the workbook rule. The known Flowers 2001-12-18 exception remains excluded from completion eligibility. Timing measures first to final recorded step. Campus means current assignment in the source. Monthly, quarterly, and YTD participant totals are independently deduped and must not be added together. Completion / participation is a same-period comparison, not cohort conversion.

Dream Team operational comparisons are preserved from the workbook. Quarter views combine reporting months; additions may include people on multiple teams or in multiple months. Missing months remain unreported.

Weekend counts use actual dated cells, including dated special-service columns. The dashboard shows campus source coverage; populated columns do not certify complete ministry reporting. New-believer counts represent recorded salvation decisions. Follow-up completion is not linked. Lifecycle Groups list matches do not confirm attendance; scheduled serving does not confirm first service. Later guest cohorts have shorter follow-up, with eligible 90-day outcomes shown separately.

Displayed percentages are rounded upward to whole numbers, including CSV summary percentages. Underlying ratios retain full precision. Growth Track visit figures and source are preserved unchanged as requested. Growth Track unique step counts, Dream Team additions (with their intentional lag), and lifecycle outcomes retain their existing source dates; weekend attendance data cannot establish these person-level measures.

## Update data

Browser **Update data** controls change only the open session. They do not save to GitHub or change the shared website. Growth Track accepts participant exports locally; the hub accepts aggregate summary CSVs for supported ministries and provides templates. Export buttons download aggregate summaries. Browser imports do not upload raw records to a server.

For a published update, reconcile source records outside this repository, regenerate the aggregate `dist/data.js` and/or `dist/hub-data.js`, review source dates and notes, run verification, and commit. Preserve the intentional Dream Team reporting lag and supplied YTD figures. Update source-control assertions only after verifying revised source totals.

For a reviewed, complete Growth Track participant CSV:

```sh
node scripts/refresh-data.cjs /absolute/path/to/participant-export.csv YYYY-MM-DD
node scripts/verify.cjs
```

This command replaces the Growth Track aggregate snapshot and applies the workbook's 2020 lower date bound. Include completion-only profiles when required to reproduce the reconciled workbook; an older participant-only export will not reproduce the current 3,914 / 1,720 control. The parser supports Campus and Campus Name, ISO and US dates, and rejects duplicate Person IDs for source review. Review changes before publishing.

The self-contained preview builder accepts an output path and optional page name:

```sh
node scripts/build-preview.cjs /outside/repo/hub-preview.html
node scripts/build-preview.cjs /outside/repo/gt-preview.html growth-track.html
```

These previews inline page assets. Links to other dashboard pages still require the served project.

## Public data boundary

The repository and site are public. Publish aggregate counts, durations, campus names, and reporting notes only. Do not commit raw workbooks, participant exports, personal identifiers, contact details, or record-level ministry information. Source files are kept outside the project. There are no third-party scripts, fonts, analytics, or live Planning Center calls. The site refreshes when reviewed aggregate files are committed and deployed.
