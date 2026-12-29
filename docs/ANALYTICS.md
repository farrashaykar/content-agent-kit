# Analytics import, review, and policy checklists

`tools/analytics.mjs` imports local aggregate exports, rejects personal-data columns, and compares only similar posts. It never logs in, scrapes, or calls a platform API. Templates for a human performance review and channel policy checklists live under `templates/en/` and `templates/id/`.

## Import aggregate exports

```text
node tools/analytics.mjs import export.csv --out normalized.json
node tools/analytics.mjs import export.json --json
node tools/analytics.mjs review normalized.json --out review.md
node tools/analytics.mjs review normalized.json --format text --json
```

CSV needs one header row. JSON can be an array of rows or an object with a `posts` array. Headers and keys are lowercased and trimmed. Quoted CSV fields, escaped double quotes, and CRLF line endings are supported. Blank lines are skipped; ragged rows fail with a row number.

## Clear-data rules

Only these aggregate columns are accepted:

```text
post_id, platform, format, published_at, collected_at,
impressions, reach, engagements, likes, comments, shares, saves,
clicks, views, watch_time_sec, followers, sample_size
```

- Any other column is rejected, not silently dropped. That includes names, emails, handles, customer ids, comment text, IP addresses, cookies, and other personal fields. Remove personal data from the export before importing.
- Values that look like email addresses are rejected even in `post_id`.
- `post_id`, `platform`, and `format` are required. `platform` and `format` are lowercased for grouping.
- `published_at` is required and must be an ISO date (`YYYY-MM-DD`) or ISO datetime. `collected_at` is optional and uses the same format.
- Metric values must be non-negative numbers. Empty cells are treated as missing. At least one aggregate metric other than `sample_size` is required per row.
- `sample_size` below 30 adds a warning and marks that row as a clue in reviews. It does not fail the import.

No data is fetched. `import` only reads the local file passed on the command line.

## Similar-post review

`review` groups rows by `platform` and `format`, so a short video is never ranked against a long article. For each post:

```text
engagement rate = engagements / reach       when reach > 0
                  engagements / impressions  when reach is missing or zero
```

If neither denominator is positive, the rate is `n/a`. Each group reports its post count, median engagement rate, per-post rate, denominator source, sample size, and difference from the group median.

A group is marked **clue only** when:

- it has fewer than 5 comparable posts (override with `--min-group-posts`), or
- any post has `sample_size` below 30 (override with `--min-sample`), or
- no post has a usable denominator.

Clues are prompts for a next test, not conclusions. The output marks clue reasons explicitly so small samples do not become policy.

`--format markdown` writes a review with tables; `--format text` prints a compact text version. `--json` returns the structured review.

## Performance review templates

Human review templates are available in English and Indonesian:

- `templates/en/analytics/performance-review.md`
- `templates/id/analytics/performance-review.md`

They ask for the decision question, similar-post groups with platform, format, date window, and denominator, small samples and missing data, facts separated from hypotheses, what the data does not show, and one next test with a primary metric and review date. They require a local export filename and date, not scraped data.

## Channel policy checklists

- `templates/en/publishing/channel-policy-checklist.md`
- `templates/id/publishing/channel-policy-checklist.md`

Each checklist lists all 11 channel keys and names, a review date, reviewer, next review date, source URLs, status, notes, and a change log. Use it when platform rules, limits, or safety guidance change, then update `skills/content-agent-kit/config/channels.json` and `docs/CHANNELS.md` together. The profile checklists stay in the channel profiles; the review template records when they were last verified and what changed.

## Privacy and limits

- Aggregate exports only. Do not paste comment text, user profiles, contact details, or identifiers into analytics files or review templates.
- The import rejects unknown columns and obvious email values, but it cannot detect every personal detail hidden inside an allowed field. Review exports before sharing.
- Engagement rate is one mechanical ratio. It does not prove quality, causation, or future performance. A small group, short window, or sample below 30 stays a clue.
- Platform metrics definitions and export formats change. Map them to the allowed columns and record the mapping outside the public repository.
- `tests/analytics.test.mjs` covers CSV/JSON parsing, clear-data rejection, small-sample warnings, similar-post grouping, clue flags, CLI output, and the bilingual templates.
