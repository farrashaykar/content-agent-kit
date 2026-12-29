# Evaluation results

This page records two published baselines for `content-agent-kit` Phase 1 with the default OpenCode model, one per evaluation cycle. Cycle 2 is current; Cycle 1 is kept for history.

| Item | Cycle 1: 2026-12-28 | Cycle 2: 2026-12-29 |
|---|---|---|
| Model | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` |
| Harness | OpenCode v2.6.7, `evals/run.mjs`, tools denied in a temporary project, 1 run per case | Same |
| Kit version | 0.1.0 | 0.1.0 |
| Vendored `not-just-x` | `f355b8a` during official runs (flat layout) | `365241f` release 0.4.0 (`core`/`language`/`mediums` layout) |
| Practice set | 8 cases, 8 passed by the grader | 10 cases, 10 passed by the grader |
| Official held-out set | 13 cases, 11 passed by the grader, 2 failed | 13 cases, 13 passed by the grader |
| Official notes | 1 genuine one-pager length miss; 1 confirmed grader false positive on a negated sentence. 12 of 13 met requirements on manual review | Fresh replacements for the two exposed cases; grader is negation-aware |
| Raw runs | [`runs/2026-12-28-practice.json`](runs/2026-12-28-practice.json), [`runs/2026-12-28-test.json`](runs/2026-12-28-test.json), [`runs/2026-12-28-test-first-attempt.json`](runs/2026-12-28-test-first-attempt.json) | [`runs/2026-12-29-practice.json`](runs/2026-12-29-practice.json), [`runs/2026-12-29-test.json`](runs/2026-12-29-test.json) |

## Cycle 1: practice baseline (2026-12-28)

Tuning is allowed on this set. The clean run below happened after the practice iterations described in the changelog (heading-level guidance for `newsletter`, email exception, accepted wording aliases, and the `compareFacts` boundary fix).

- Timestamp: `2026-12-28T16:01:03.711Z`
- Vendor `not-just-x`: commit `3783956` (skill tree `e60b064`; the same skill tree was vendored at `f355b8a` during the official runs)
- Total reported model cost: **$0.06448**

| Case | Task | Format / channel | Result | Score | Cost (USD) | Time |
|---|---|---|---|---|---|---:|---:|
| `practice-en-caption-edit` | edit | caption / linkedin | PASS | 1.000 | 0.00364 | 12.4s |
| `practice-en-newsletter` | write | newsletter / newsletter | PASS | 1.000 | 0.01125 | 65.0s |
| `practice-en-thread-x` | write | thread / x | PASS | 1.000 | 0.00439 | 14.8s |
| `practice-id-article` | write | article / blog | PASS | 1.000 | 0.01712 | 101.8s |
| `practice-id-caption-edit` | edit | caption / instagram | PASS | 1.000 | 0.00365 | 10.8s |
| `practice-id-carousel` | write | carousel / instagram | PASS | 1.000 | 0.00709 | 39.2s |
| `practice-id-email` | write | email / email | PASS | 1.000 | 0.00377 | 14.9s |
| `practice-id-script-tiktok` | write | script / tiktok | PASS | 1.000 | 0.01356 | 84.5s |

Practice iterations that led to this run (all on practice data only):

| Case | First observation | Kit change | Rerun |
|---|---|---|---|
| `practice-en-newsletter` | One run used `# Subject` and `# Body` instead of `##` | Config, prompts, format docs, and evaluation prompt now state required section headings must be level 2 Markdown | PASS |
| `practice-id-email` | One run used `## Subject` and `## Body` | Guidance now states the email exception explicitly: plain `Subject:` or `Subjek:` first line, no Markdown headings | PASS |
| `practice-id-article` | Required string `380 pengunjung` missed wording `380 orang` | Added accepted-wording syntax with `|`; case accepts `720 pengunjung|720 orang` and `380 pengunjung|380 orang` | PASS |

Provider HTTP 500 errors occurred intermittently during practice runs. Broken runs were counted as unfinished and the affected cases were rerun; the clean run above has no broken cases.

## Cycle 1: official held-out test (2026-12-28)

This set is frozen in [`test-lock.json`](test-lock.json). No prompt, skill, template, format config, or test case was changed after seeing official outputs. The run below used the evaluator after the fixes described in the next section.

- Timestamp: `2026-12-28T16:21:24.016Z`
- Vendor `not-just-x`: commit `f355b8a` (skill tree `e60b064`, flat reference layout)
- Total reported model cost: **$0.11833**

| Case | Task | Format / channel | Grader | Score | Cost (USD) | Time | Note |
|---|---|---|---|---|---|---:|---:|---|
| `test-en-caption-edit` | edit | caption / linkedin | PASS | 1.000 | 0.00458 | 15.1s | |
| `test-en-caption-threads` | write | caption / threads | PASS | 1.000 | 0.00391 | 10.8s | |
| `test-en-newsletter` | write | newsletter / newsletter | PASS | 1.000 | 0.01024 | 46.6s | |
| `test-en-one-pager` | write | one-pager / documents | **FAIL** | 0.889 | 0.00524 | 27.6s | Genuine: 143 body words, minimum is 150 |
| `test-en-pitch-deck` | write | pitch-deck / documents | PASS | 1.000 | 0.01125 | 58.4s | |
| `test-en-report` | write | report / documents | **FAIL** | 0.778 | 0.00640 | 38.3s | Grader false positive: see below |
| `test-en-script` | write | script / youtube-shorts | PASS | 1.000 | 0.01643 | 105.7s | |
| `test-en-thread` | write | thread / x | PASS | 1.000 | 0.00683 | 27.8s | |
| `test-id-article` | write | article / blog | PASS | 1.000 | 0.01669 | 87.1s | |
| `test-id-caption-edit` | edit | caption / instagram | PASS | 1.000 | 0.00379 | 7.2s | |
| `test-id-caption-facebook` | write | caption / facebook | PASS | 1.000 | 0.00498 | 16.3s | |
| `test-id-policy-brief` | write | policy-brief / documents | PASS | 1.000 | 0.01040 | 60.0s | |
| `test-id-proposal` | write | proposal / documents | PASS | 1.000 | 0.01759 | 95.3s | |

### Failure analysis

**`test-en-one-pager` (genuine model failure).** The output passed facts, forbidden rules, language, spelling, gaps, and style checks, but the linter counted 143 body words against the format contract minimum of 150. The contract is explicit in the config, template, guide, and evaluation prompt. This is a real instruction-following miss on a concise task.

**`test-en-report` (confirmed grader false positive).** The output passed facts, language, spelling, blockers, gaps, format, and style checks. It failed `excluded_claims` and `forbidden_patterns` because it contained the phrase `reduced emergency visits` inside a negated limitations sentence: "no evidence that it improved health outcomes, reduced emergency visits or cost less than voicemail." The case intends to ban unsupported claims that the line reduced emergency visits; a negated statement saying there is no evidence for that is the opposite of an overclaim. The deterministic phrase check is not negation-aware. It was not changed after seeing this output. On manual review, the report meets the case requirements.

No other official output failed. The official grader result is **11/13**; after discounting the confirmed grader false positive on `test-en-report`, **12/13** satisfy the requirements.

## First official attempt and evaluator changes

The first official execution (`2026-12-28T16:09:37.965Z`, kept at [`runs/2026-12-28-test-first-attempt.json`](runs/2026-12-28-test-first-attempt.json), cost $0.13718) produced **11/13** grader passes. Both failures were evaluator false negatives, not content failures:

| Case | Grader message | Actual output | Evaluator fix |
|---|---|---|---|
| `test-en-report` | missing `4 nurses` | wrote `Four nurses` | Grader now compares number words and digits by value |
| `test-en-script` | missing `7 adult volunteers` | wrote `7 adults volunteer` | Grader now accepts simple plural and word-order variants when all required tokens appear in one short output window |

Those fixes were generic and covered by unit tests. No prompt, skill, template, format config, or test case changed. The official set was then run once more; the second run is the one reported above. The runner also changed stdout/stderr to Buffer collection with one UTF-8 decode at the end; this is a robustness fix and did not alter any expected pass/fail.

After the official runs, upstream `not-just-x` released 0.4.0 (`365241f`) with a new reference layout (`references/core.md`, `references/language/`, `references/mediums/`). The kit synced to that release and all 80 model-free tests pass with the new layout. The evaluation runner now reads either layout. The model baseline above was not rerun on 0.4.0; treat it as the Phase 1 baseline on the 0.3-era flat reference layout.

## What this does and does not show

- One run per case, one model, one day. Model outputs vary; `test-en-one-pager` passed in the first attempt and failed the length limit in the second. Do not read a single pass or fail as a stable property.
- The grader is strict and deterministic. It catches real contract failures, and this run exposed two false negatives and one false positive, all documented above.
- The model followed facts, forbidden patterns, language, spelling, and `not-just-x` rules in every official output after the evaluator fixes. The only substantive miss was the one-pager length.
- No detector score, human preference, or cross-model comparison is claimed.
- Costs are provider-reported from `step_finish` events and exclude the ad-hoc smoke tests and practice reruns.

## Cycle 2: fresh set and negation-aware grader (2026-12-29)

Before this cycle started, the two exposed official cases were handled as planned:

- `test-en-one-pager` became `practice-en-one-pager` and `test-en-report` became `practice-en-report`.
- Two fresh official cases replaced them: `test-en-one-pager-workshop` (Harborview bike workshop) and `test-en-report-compost` (Ellery Street garden compost trial).
- `evals/grade.mjs` now ignores a banned phrase or excluded claim when it appears in the same clause as a negation cue such as `no`, `not`, `without`, `tidak`, or `belum`. Clause scope ends at sentence punctuation, a colon or semicolon, a newline, or a contrast word such as `but`, `however`, `yet`, or `whereas`. Idioms such as `not only` and `no doubt` are not treated as negation. Unit tests cover English and Indonesian, clause boundaries, contrasts, and idioms.
- Re-grading the exposed Cycle 1 report output against `practice-en-report` now passes every check, confirming the false positive is fixed. The Cycle 1 one-pager output still fails the 150-word minimum.
- The official set was re-frozen with `node evals/freeze.mjs` on 2026-12-29 and kept at 13 cases.

No prompt, skill, template, format config, or test case was changed after seeing Cycle 2 official outputs. Practice ran first and passed 10 of 10 with no tuning after that run; the official set then ran once.

### Cycle 2 practice (2026-12-29)

- Timestamp: `2026-12-29T00:49:27.016Z`
- Vendor `not-just-x`: commit `365241f` (0.4.0 layout, tree `daca65447ee5...`)
- Total reported model cost: **$0.08350**

| Case | Task | Format / channel | Result | Score | Cost (USD) | Time |
|---|---|---|---|---|---|---:|---:|
| `practice-en-caption-edit` | edit | caption / linkedin | PASS | 1.000 | 0.00459 | 10.4s |
| `practice-en-newsletter` | write | newsletter / newsletter | PASS | 1.000 | 0.01367 | 61.6s |
| `practice-en-one-pager` | write | one-pager / documents | PASS | 1.000 | 0.01282 | 62.0s |
| `practice-en-report` | write | report / documents | PASS | 1.000 | 0.00770 | 30.2s |
| `practice-en-thread-x` | write | thread / x | PASS | 1.000 | 0.00647 | 19.5s |
| `practice-id-article` | write | article / blog | PASS | 1.000 | 0.01181 | 39.1s |
| `practice-id-caption-edit` | edit | caption / instagram | PASS | 1.000 | 0.00455 | 7.3s |
| `practice-id-carousel` | write | carousel / instagram | PASS | 1.000 | 0.01048 | 37.3s |
| `practice-id-email` | write | email / email | PASS | 1.000 | 0.00495 | 9.4s |
| `practice-id-script-tiktok` | write | script / tiktok | PASS | 1.000 | 0.00647 | 17.6s |

The moved one-pager produced 156 words against the 150-word minimum. The moved report did not use any banned phrase in this run, so the negation-aware path is verified by unit tests and by re-grading the Cycle 1 output rather than by this sample.

### Cycle 2 official held-out test (2026-12-29)

- Timestamp: `2026-12-29T00:55:30.357Z`
- Vendor `not-just-x`: commit `365241f` (0.4.0 layout, tree `daca65447ee5...`)
- Total reported model cost: **$0.15079**

| Case | Task | Format / channel | Grader | Score | Cost (USD) | Time | Words |
|---|---|---|---|---|---|---:|---:|---:|
| `test-en-caption-edit` | edit | caption / linkedin | PASS | 1.000 | 0.00516 | 28.0s | 44 |
| `test-en-caption-threads` | write | caption / threads | PASS | 1.000 | 0.00468 | 10.7s | 49 |
| `test-en-newsletter` | write | newsletter / newsletter | PASS | 1.000 | 0.01057 | 34.9s | 190 |
| `test-en-one-pager-workshop` | write | one-pager / documents | PASS | 1.000 | 0.00807 | 27.3s | 154 |
| `test-en-pitch-deck` | write | pitch-deck / documents | PASS | 1.000 | 0.01028 | 38.1s | 516 |
| `test-en-report-compost` | write | report / documents | PASS | 1.000 | 0.00860 | 31.0s | 788 |
| `test-en-script` | write | script / youtube-shorts | PASS | 1.000 | 0.00963 | 44.1s | 129 |
| `test-en-thread` | write | thread / x | PASS | 1.000 | 0.00421 | 7.8s | 77 |
| `test-id-article` | write | article / blog | PASS | 1.000 | 0.02719 | 126.5s | 466 |
| `test-id-caption-edit` | edit | caption / instagram | PASS | 1.000 | 0.00463 | 10.7s | 37 |
| `test-id-caption-facebook` | write | caption / facebook | PASS | 1.000 | 0.00555 | 17.7s | 53 |
| `test-id-policy-brief` | write | policy-brief / documents | PASS | 1.000 | 0.02224 | 96.7s | 672 |
| `test-id-proposal` | write | proposal / documents | PASS | 1.000 | 0.02996 | 142.1s | 448 |

Every deterministic check passed in all 13 outputs. The raw stats still record advisory `not-just-x` findings outside each case's forbidden rule list in 4 outputs: `en-contrast-tail` on the pitch deck, `triads` on the report and proposal, and `en-plain-adjectives` on the thread. Those rules are not part of the case contract, so they do not fail the grader, but they are visible in `runs/2026-12-29-test.json`.

## What Cycle 2 does and does not show

- One run per case, one model, one day. A 13/13 result is a snapshot of that run, not evidence that future runs always pass. The Cycle 1 one-pager passed in the first attempt, failed the length limit in the second, and passed again in Cycle 2 practice at 156 words.
- The new one-pager passed at 154 words, only 4 words above the minimum, so the length requirement remains sensitive for concise tasks.
- The negation-aware check is a deterministic clause heuristic, not a language model. It handles the tested English and Indonesian cues and clause boundaries, but unusual phrasing can still cause a false positive or false negative. Unit tests document the accepted cases.
- Three of the four outputs with advisory `not-just-x` findings did not trigger a forbidden rule for those findings. Clean `not-just-x` style remains a separate quality goal, tracked by the rubric, not by the pass score.
- No detector score, human preference, or cross-model comparison is claimed.
- Costs are provider-reported from `step_finish` events. Cycle 2 totals are $0.08350 for practice and $0.15079 for official runs.

## Illustrative comparison: with kit vs without kit (2026-12-29)

`evals/compare.mjs` ran a paired practice-only comparison with the default OpenCode model (`vercel/deepseek/deepseek-v4.1-flash-1214`). The bare prompt received only the case task and input. The with-kit prompt received the normal evaluation prompt with the core skill, `not-just-x`, language and medium references, format contract, and channel profile. One run per case per condition, bare first. No official test case was used.

| Case | Bare | With kit | Grader (bare → kit) | Words | `not-just-x` score | Cost USD (bare → kit) |
|---|---|---|---|---|---:|---|
| `practice-en-newsletter` | [bare](../examples/comparison/newsletter-bare.md) | [kit](../examples/comparison/newsletter-with-kit.md) | FAIL 0.889 → PASS 1.000 | 145 → 197 | 18 → 0 | 0.00115 → 0.01655 |
| `practice-en-report` | [bare](../examples/comparison/report-bare.md) | [kit](../examples/comparison/report-with-kit.md) | PASS 1.000 → PASS 1.000 | 454 → 822 | 0 → 31 | 0.00543 → 0.01624 |
| `practice-id-article` | [bare](../examples/comparison/article-bare.md) | [kit](../examples/comparison/article-with-kit.md) | PASS 1.000 → PASS 1.000 | 461 → 468 | 47 → 0 | 0.00521 → 0.05068 |
| `practice-id-email` | [bare](../examples/comparison/email-bare.md) | [kit](../examples/comparison/email-with-kit.md) | PASS 1.000 → PASS 1.000 | 73 → 67 | 0 → 0 | 0.00065 → 0.00541 |

Totals: bare passed 3 of 4 (cost $0.01244); with kit passed 4 of 4 (cost $0.08888).

The newsletter case is the clear deterministic difference: the bare output used bold labels and plain lines instead of required level 2 sections (`Missing section "## subject".; Missing section "## preview".; Missing section "## body".`), while the kit output used `## Subject`, `## Preview`, and `## Body`, passed the contract, and scored 0 on `not-just-x`. On the other three easy or already specified cases both conditions passed. The kit improved the Indonesian article's `not-just-x` score (47 to 0) but introduced an advisory `en-contrast-tail` finding in the English report (0 to 31, not a forbidden rule), and cost roughly 3x to 14x more because the prompt is larger.

Caveats: one run per case, one model, bare first, no statistical confidence; case prompts differ in how much guidance they already give. This is a practice walkthrough, not a benchmark against peers or proof that the kit always improves output. Raw runs: [`runs/2026-12-29-compare-report-article.json`](runs/2026-12-29-compare-report-article.json), [`runs/2026-12-29-compare-email.json`](runs/2026-12-29-compare-email.json), [`runs/2026-12-29-compare-newsletter.json`](runs/2026-12-29-compare-newsletter.json). Full outputs and explanation: [`examples/comparison/`](../examples/comparison/README.md).

## Policy for future cycles

The current official set is frozen at 13 cases in [`test-lock.json`](test-lock.json). If an official case becomes exposed, or a requirement or grader rule changes:

1. Move the exposed case to `evals/cases/practice/` and keep it for tuning only.
2. Write a fresh replacement for the official set and check schema and coverage with tests.
3. Re-freeze with `node evals/freeze.mjs` and explain the change in the pull request.
4. Run practice first. Run the new official set once, report all outcomes, and never tune prompts or rules against it.

The 13/13 grader result in Cycle 2 stands as published until the next frozen cycle.
