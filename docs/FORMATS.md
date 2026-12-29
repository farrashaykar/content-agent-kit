# Formats

`skills/content-agent-kit/config/formats.json` is the source of truth. `tools/lib/formats.mjs` enforces these checks, and `tests/formats.test.mjs` verifies valid and invalid samples. Limits are conservative baselines, not platform rules.

| Format | Group | Typical channels | Hard checks |
|---|---|---|---|
| caption | social | LinkedIn, X, Threads, Instagram, Facebook | 20 to 2200 characters, 0 to 3 hashtags, no Markdown headings |
| thread | social | X, Threads | 2 to 15 parts separated by `---`, each part 280 characters or fewer |
| carousel | social | LinkedIn, Instagram, Facebook | 3 to 12 slides separated by `---`, slide 1 200 characters or fewer, each slide 600 or fewer |
| script | audio-video | TikTok, YouTube Shorts, Instagram, Facebook, LinkedIn | Required Hook, Body, CTA sections, 40 to 450 spoken words, hook up to 45, body 25 to 340, CTA up to 45; `[bracketed]` visual notes are ignored |
| newsletter | long-form | Newsletter, blog | `## Subject` 5 to 70 characters, `## Preview` 10 to 140, `## Body` 150 to 1500 words |
| article | long-form | Blog and SEO, LinkedIn | One H1, 400 to 4000 body words, at least 2 H2 sections, title 120 characters or fewer |
| email | direct | Email | First line `Subject:` or `Subjek:` with 5 to 80 characters, body 30 to 350 words, no Markdown headings |
| report | business | Business documents, blog | One H1, 300 to 4000 words, at least 4 H2 sections, title 140 characters or fewer |
| pitch-deck | business | Business documents, LinkedIn | 8 to 15 slides separated by `---`, each starts with a claim heading, 80 body words or fewer, 700 characters or fewer |
| one-pager | business | Business documents, email, blog | One H1, 150 to 700 words, at least 4 H2 sections, title 120 characters or fewer |
| proposal | business | Business documents, email | One H1, 250 to 2500 words, at least 6 H2 sections, title 140 characters or fewer |
| policy-brief | business | Business documents, blog | One H1, 400 to 1800 words, at least 6 H2 sections, title 140 characters or fewer |
| landing-page | product | Blog, LinkedIn, business documents | One H1, 180 to 2500 body words, at least 5 H2 sections: Problem, Offer, Proof, Objections, Next step |
| product-page | product | Blog, LinkedIn, business documents | One H1, 160 to 2500 body words, at least 5 H2 sections: Overview, Features, Proof, Pricing, Next step |
| docs | product | Blog, business documents | One H1, 140 to 3000 body words, at least 4 H2 sections: Overview, Steps, Troubleshooting, Limits |
| support-reply | support | Email, blog, business documents | Required H2 sections Answer, Reason, Next step with per-section word limits |

All formats ignore HTML comments for content checks, except that empty or placeholder-only content fails. Character counts are code points. Word counts use Unicode letters and numbers. Section aliases are case-insensitive. Required section headings must be level 2 Markdown (`## Subject`, not `# Subject`, a bold label, or a plain line). Email is the exception: it starts with a plain `Subject:` or `Subjek:` line and contains no Markdown headings at all.

## Required sections and aliases

| Format | Required sections (English aliases) | Indonesian aliases accepted |
|---|---|---|
| newsletter | Subject, Preview, Body | Subjek, Pratinjau, Isi |
| script | Hook, Body, CTA (also "Call to action") | Pembuka, Isi, Penutup |
| report | Executive summary (or Summary), Findings, Risks and limits (or Risks, Limitations), Sources (or References) | Ringkasan eksekutif, Ringkasan, Temuan, Risiko dan batas, Risiko, Keterbatasan, Sumber, Referensi |
| one-pager | Problem, Proposal, Evidence, Next step | Masalah, Usulan, Bukti, Langkah berikutnya |
| proposal | Summary, Need, Scope, Timeline, Budget, Next step | Ringkasan, Kebutuhan, Lingkup, Jadwal, Anggaran, Langkah berikutnya |
| policy-brief | Summary, Problem, Evidence, Options, Recommendation, Sources | Ringkasan, Masalah, Bukti, Opsi, Rekomendasi, Sumber, Referensi |
| landing-page | Problem, Offer, Proof, Objections, Next step | Masalah, Solusi, Bukti, Keberatan, Langkah berikutnya (plus Chinese aliases) |
| product-page | Overview, Features, Proof, Pricing, Next step | Ringkasan, Fitur, Bukti, Harga, Langkah berikutnya (plus Chinese aliases) |
| docs | Overview, Steps, Troubleshooting, Limits | Ringkasan, Langkah, Masalah umum, Batasan (plus Chinese aliases) |
| support-reply | Answer, Reason, Next step | Jawaban, Alasan, Langkah berikutnya (plus Chinese aliases) |

Section minimum and maximum word or character counts are listed in `skills/content-agent-kit/config/formats.json`. For example, a report executive summary must be 20 to 350 words, findings 80 to 3200 words, risks and limits 25 to 800 words, and sources at least 3 words.

## Template headings

English templates live in `templates/en/formats/` and Indonesian templates in `templates/id/formats/`. The Indonesian templates use the Indonesian aliases above, except `email`, which accepts both `Subject:` and `Subjek:` as a plain first line.

## Linter output

`node tools/kit.mjs lint <format> <file> [--channel <channel>] [--json]` returns:

| Field | Meaning |
|---|---|
| `ok` | True when there are no hard errors |
| `errors` | Objects with `code` and `message`; any error fails the check |
| `warnings` | Advisory notes such as literal bold markers in captions or duplicate matching sections |
| `stats` | Measured counts such as characters, words, parts, headings, title length |

`node tools/kit.mjs check` adds `not-just-x` inspection, spelling findings, blockers, and gaps. `not-just-x` findings are advisory in `check`; use `--strict` to fail on them. `validate` treats blockers, unresolved gaps, spelling findings, changed facts, and format errors as errors.

## Writing guidance

Format guidance lives in the skill references:

- `skills/content-agent-kit/references/formats-social.md`: caption, thread, carousel, script
- `skills/content-agent-kit/references/formats-longform.md`: newsletter, article, email, SEO notes
- `skills/content-agent-kit/references/formats-business.md`: report, pitch deck, one-pager, proposal, policy brief

Sentence-level style belongs to `skills/not-just-x/references/`. Do not duplicate its rules here.

## Adding or changing a format

1. Update `skills/content-agent-kit/config/formats.json`.
2. Implement or adjust the linter in `tools/lib/formats.mjs`.
3. Add both templates and update the guide.
4. Add a valid and an invalid test in `tests/formats.test.mjs`.
5. Update this file, `docs/CHANNELS.md`, and the README format tables.
6. Add at least one practice case, then decide whether a held-out test case is needed. Any test change must be frozen with `node evals/freeze.mjs`.
