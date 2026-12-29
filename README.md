# Union Church Growth Track dashboard

A dependency-free dashboard prepared for GitHub Pages. The initial snapshot covers January 1–December 29, 2026.

## Included

- Church-wide and campus filters, with YTD, quarter, and month selection.
- Monthly participation/completion trend and detailed step counts.
- Campus comparison and exportable CSV summaries.
- Completion/participation rate, progression, remaining steps, and completion timing.
- Browser-only CSV refresh, including early-year and prior-year step dates.
- Responsive layout and a reporting guide that explains every metric.
- An automated GitHub Pages deployment workflow and calculation checks.

## Open locally

Open the separate `Growth_Track_Dashboard.html` companion file for an immediate offline preview. To serve this source project, run `python3 -m http.server 8000 --directory dist`, then open `http://localhost:8000`. There are no dependencies to install.

## Publish using GitHub

1. Create or choose the GitHub repository authorized for this dashboard.
2. Add this project's tracked files at the repository root. Include the `.github/workflows/pages.yml` file.
3. Use `main` as the default branch (or change the workflow branch to match).
4. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build/deployment source.
5. Push the files to `main`, or run **Deploy Growth Track dashboard** from the Actions tab.
6. The successful deployment job displays the actual Pages URL. Check the repository and site audience before sharing that URL. A private repository does not by itself establish a private Pages website.

Repository: https://github.com/falonmb/unionnextsteps. The deployment workflow publishes the dashboard after GitHub Pages is configured to use GitHub Actions. The package works at repository subpaths without changing asset URLs.

## Refresh the published data

Keep the original Planning Center CSV outside this repository. Run:

```sh
node scripts/refresh-data.cjs /absolute/path/to/participant-export.csv 2026-12-29
node scripts/verify.cjs
```

Commit `dist/data.js` and push. The action publishes the updated aggregate snapshot. The refresh tool supports the expanded export with `Campus Name` and the smaller export with `Campus`, and both ISO and US step date formats. Duplicate Person IDs are rejected for source review. Use an explicit date cutoff matching the export.

The dashboard's **Update data** button reads a CSV locally and changes the open browser session only. It does not commit to GitHub or save an updated public snapshot. Download buttons export aggregate summary CSVs.

## Data definitions

- Participation: unique Person IDs with any step dated inside the selected reporting period.
- Completion: all four steps recorded, credited to the latest step date, including prior-year starters. Steps need not be completed in numerical order.
- Completion / participation: a same-period output comparison, not cohort conversion.
- Quarterly and YTD participation: independently deduped; do not sum month totals.
- Step counts: unique people completing each specific step in the period. These can exceed unique participants in total.
- Progression: average recorded steps divided by four among selected-period participants, counting earlier-year dates up to that period's end.
- Timing: duration from first recorded step to final step among selected-period completers. Same-day Fast Track has a duration of zero.
- Campus: current assignment in the export; refreshed assignments can change historical campus totals.

The known Flowers `2001-12-18` step-date exception remains excluded from completion eligibility. Its valid participation remains included. This matches the reviewed report of 3,910 participants and 1,717 completions. Once the source is corrected, the exception no longer matches. Other historical dates, including 2016, are retained. The pathway's recorded-step counts may include this held record's four date fields; completion eligibility excludes it.

## Privacy and maintenance

Only aggregate counts, durations, reporting dates, and campus names are shipped in `dist/data.js`. No participant names, Person IDs, contact details, birthdays, medical fields, or prayer information are written to the dashboard. Raw CSVs are excluded by `.gitignore`. The site makes no API calls, loads no third-party scripts/fonts, and has no tracking or live Planning Center integration.

The GitHub action runs source controls and calculation checks before publishing. For reports after the initial snapshot, verify the new totals against the export before committing. Branch controls and repository/site access remain managed in GitHub.
