# CSC Dost V7 deployment notes

Apply on the V6 branch after checking the diff. Use Node 22.24 or a compatible newer runtime. Run npm ci on the build and deployment hosts because the server now uses cheerio and tough-cookie. Keep persistent data outside the build. No change to cron entries is needed. The updater forces draft-only decisions even if a legacy smart mode setting exists, and respects paused automation. Keep Draft Only selected in the dashboard.

## Verification in a disposable data directory

```bash
npm ci &&
npm run lint &&
CSC_DATA_DIR="$(mktemp -d)" node --import tsx scripts/test-autosync-regressions.ts &&
CSC_DATA_DIR="$(mktemp -d)" node --import tsx scripts/test-v7.ts &&
CSC_DATA_DIR="$(mktemp -d)" npm run build
```

## Seven areas to check

1. Army transport in dailyAutoUpdater.ts and scanDiagnostics.ts. Inspect latestRun.v7.army.trace in Export JSON after Dry Run. Compare status, redacted location, cookie names and sentCookies on successive hops. A 503 alone does not identify a WAF. Keep robots and TLS checks active. CSC_ARMY_BUDGET_MS defaults to 30000 for the primary session. CSC_ARMY_FAILURES defaults to 2 consecutive failures, CSC_ARMY_COOLDOWN_MIN to 60 and CSC_ARMY_FALLBACK to 1. Set the last to 0 to disable the configured alternate. A dry run may probe during cooldown.
2. RRB extraction in portalSources.ts and scanDiagnostics.ts. Inspect regionalSources for the request history, detected layouts and source. A regionalOnlyCandidates value of null means there was no central sample. Candidate comparison uses normalized titles and redacted URLs, so review matches against official PDFs. The directory used to check domains is https://www.rrbcdg.gov.in/uploads/202407/2024-07%20-%20CEN%20Min%20%26%20Iso.pdf . Bhopal retains its old host as an alternate.
3. PDF processing in pdfExtractor.ts and pageOcr.ts. CSC_OCR_PAGE_MS defaults to 60000 shared by two attempts on each of up to three pages. Poppler or Ghostscript is recommended for reliable page rendering. Embedded images alone cannot prove page order. The scanner streams into a bounded buffer. Above the normal cap the preview defaults to two pages up to 24 MiB. CSC_PDF_PREVIEW_MB accepts 10–32 and CSC_PDF_PREVIEW_PAGES accepts 1–3. Oversized items remain flagged. Check pdfs for method, elapsed time, counts, confidence and OCR attempts. Timings and recognition depend on host resources.
4. Classification in noticeClassification.ts preserves V6 SSC vacancy statements as general notices. The canonical typing_skill_test maps to date_sheet and exam_instructions to examination. Answer keys retain the answer_key stage.
5. Date evidence in noticeDates.ts uses IST calendar days. Inspect dates for ISO values, snippets and confidence. Scores are rule-based indicators, not calibrated probabilities. Existing post fields retain DD/MM/YYYY for compatibility. Blank deadlines require source review.
6. Alert comparison in scanDiagnostics.ts uses the previous full live run. Check suppressedAlertCount, active, changes and counts. The first full V7 run establishes a baseline. Dry runs and single-source retries do not notify on recurring health issues. Missing PDF checks do not prove recovery.
7. Draft repair in scripts/repair-drafts-v7.ts accepts an audit export for preview only. For a current preview, run the following on a private copy of the actual database. Never commit the JSON or backups to the repository.

```bash
node --import tsx scripts/repair-drafts-v7.ts --input /private/path/db.json
```

Review each field and source, especially expired exam events. The title-only audit preview cannot inspect omitted fields. A database preview can include stage, postType, noticeType and applyEnd. Only after explicit confirmation, with all other writers stopped, the script accepts --apply together with --offline and --reviewed followed by the current database preview snapshot. It creates and checks a timestamped sibling backup before replacing the database. Keep the backup private. Roll back offline by restoring the verified backup before restarting any writer. The script never publishes, merges or deletes a post.
