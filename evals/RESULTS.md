# Evaluation results

This page records eight published baselines for `content-agent-kit` Phase 1 with the default OpenCode model, one per evaluation cycle. Cycle 8 is current; Cycles 1 to 7 are kept for history.

| Item | Cycle 1: 2026-12-28 | Cycle 2: 2026-12-29 | Cycle 3: 2026-12-29/30 | Cycle 4: 2026-12-29/30 | Cycle 5: 2026-12-30 | Cycle 6: 2026-12-30 | Cycle 7: 2026-12-30 | Cycle 8: 2026-12-30 |
|---|---|---|---|---|---|---|---|---|
| Model | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` | `vercel/deepseek/deepseek-v4.1-flash-1214` |
| Harness | OpenCode v2.6.7, `evals/run.mjs`, tools denied in a temporary project, 1 run per case | Same | Same | Same | Same | Same | Same | Same |
| Kit version | 0.1.0 | 0.1.0 | 0.1.0 | 0.1.0 | 0.1.0 | 0.1.0 | 0.1.0 | 0.1.0 |
| Vendored `not-just-x` | `f355b8a` during official runs (flat layout) | `365241f` release 0.4.0 (`core`/`language`/`mediums` layout) | `513e978` (70-file layout) | `9c96772` (77-file layout) | `9c96772` (77-file layout) | `50c450c` (78-file layout) | `1eb3ae9` (78-file layout) | `5a6443b` (95-file layout) |
| Practice set | 8 cases, 8 passed by the grader | 10 cases, 10 passed by the grader | 23 cases, 23 passed by the grader | 41 cases, 40 passed first pass; 41 of 41 after a practice wording alias fix | 54 cases, 54 passed by the grader | 68 cases, 65 passed first pass; all 3 failures passed targeted retests after practice prompt clarifications | 82 cases, 80 passed first pass; 82 of 82 after two practice wording alias fixes | 96 cases, 90 passed first pass (one broken retried); 94 of 96 after four practice aliases, plus 2 prompt-clarification retests pass |
| Official held-out set | 13 cases, 11 passed by the grader, 2 failed | 13 cases, 13 passed by the grader | 13 fresh cases, 11 passed by the grader, 2 failed | 13 fresh cases, 11 passed by the grader, 2 failed | 14 fresh cases, 14 passed by the grader | 14 fresh cases, 12 passed by the grader, 2 failed | 14 fresh cases, 12 passed by the grader, 2 failed | 14 fresh cases, 12 passed by the grader, 2 failed |
| Official notes | 1 genuine one-pager length miss; 1 confirmed grader false positive on a negated sentence. 12 of 13 met requirements on manual review | Fresh replacements for the two exposed cases; grader is negation-aware | 1 genuine missing organization name; 1 grader exact-phrase false negative (`24 lockers` vs `24 secure bike lockers`). 12 of 13 met requirements on manual review | 2 grader exact-phrase false negatives (`tiket masuk gratis` vs `tidak membayar tiket`; `belum dihitung` vs `belum menghitung`). 13 of 13 met requirements on manual review | First official set covering all 12 core formats and all 11 channels; 6 passing outputs had advisory `not-just-x` findings outside case rules | 2 genuine misses: script omitted the record-count limit; policy brief used an `id-tail-clause`. 2 passing outputs had advisory findings | 2 confirmed grader false negatives: pitch deck paraphrased the service description; spelling checker flagged Indonesian `teh` as `the`. 14 of 14 met requirements on manual review; spelling fix added | 2 confirmed grader exact-phrase false negatives (`did not survey` vs `were not surveyed`; `belum mengukur` vs `belum ada`/`belum menghitung`). 14 of 14 met requirements on manual review |
| Raw runs | [`runs/2026-12-28-practice.json`](runs/2026-12-28-practice.json), [`runs/2026-12-28-test.json`](runs/2026-12-28-test.json), [`runs/2026-12-28-test-first-attempt.json`](runs/2026-12-28-test-first-attempt.json) | [`runs/2026-12-29-practice.json`](runs/2026-12-29-practice.json), [`runs/2026-12-29-test.json`](runs/2026-12-29-test.json) | [`runs/2026-12-29-practice-cycle3.json`](runs/2026-12-29-practice-cycle3.json), [`runs/2026-12-29-test-cycle3.json`](runs/2026-12-29-test-cycle3.json) | [`runs/2026-12-30-practice-cycle4.json`](runs/2026-12-30-practice-cycle4.json), [`runs/2026-12-30-test-cycle4.json`](runs/2026-12-30-test-cycle4.json) | [`runs/2026-12-30-practice-cycle5.json`](runs/2026-12-30-practice-cycle5.json), [`runs/2026-12-30-test-cycle5.json`](runs/2026-12-30-test-cycle5.json) | [`runs/2026-12-30-practice-cycle6.json`](runs/2026-12-30-practice-cycle6.json), [`runs/2026-12-30-test-cycle6.json`](runs/2026-12-30-test-cycle6.json) | [`runs/2026-12-30-practice-cycle7.json`](runs/2026-12-30-practice-cycle7.json), [`runs/2026-12-30-test-cycle7.json`](runs/2026-12-30-test-cycle7.json) | [`runs/2026-12-30-practice-cycle8.json`](runs/2026-12-30-practice-cycle8.json), [`runs/2026-12-30-test-cycle8.json`](runs/2026-12-30-test-cycle8.json) |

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

## Cycle 3: fresh held-out set (2026-12-29/30)

Cycle 2 published raw outputs for all 13 official cases, exposing every case. Before Cycle 3, all 13 moved to practice as `practice-cycle2-*` cases. Thirteen fresh official cases were written with new ids, scenarios, prompts, and inputs while preserving the previous official set's format, channel, language, and edit/write coverage. The lock was re-frozen and practice ran before the single official run. No prompt, skill, template, format config, or test case changed after seeing Cycle 3 official outputs.

### Cycle 3 practice (2026-12-29T17:01:40.852Z)

- Vendor `not-just-x`: commit `513e978` (70 files)
- Total reported model cost: **$0.27259**
- Result: **23 of 23 passed** the deterministic grader

| Case | Score | Cost (USD) | Time | Words |
|---|---:|---:|---:|---:|
| `practice-cycle2-en-caption-edit` | 1.000 | 0.00639 | 23.2s | 44 |
| `practice-cycle2-en-caption-threads` | 1.000 | 0.00518 | 12.8s | 58 |
| `practice-cycle2-en-newsletter` | 1.000 | 0.01297 | 60.3s | 200 |
| `practice-cycle2-en-one-pager-workshop` | 1.000 | 0.00625 | 20.4s | 196 |
| `practice-cycle2-en-pitch-deck` | 1.000 | 0.01242 | 57.8s | 213 |
| `practice-cycle2-en-report-compost` | 1.000 | 0.01069 | 53.2s | 804 |
| `practice-cycle2-en-script` | 1.000 | 0.01962 | 95.3s | 147 |
| `practice-cycle2-en-thread` | 1.000 | 0.00725 | 24.5s | 75 |
| `practice-cycle2-id-article` | 1.000 | 0.01693 | 86.5s | 507 |
| `practice-cycle2-id-caption-edit` | 1.000 | 0.00482 | 10.9s | 38 |
| `practice-cycle2-id-caption-facebook` | 1.000 | 0.00524 | 17.8s | 52 |
| `practice-cycle2-id-policy-brief` | 1.000 | 0.01988 | 98.4s | 669 |
| `practice-cycle2-id-proposal` | 1.000 | 0.02664 | 123.0s | 426 |
| `practice-en-caption-edit` | 1.000 | 0.00488 | 12.5s | 45 |
| `practice-en-newsletter` | 1.000 | 0.01262 | 57.3s | 203 |
| `practice-en-one-pager` | 1.000 | 0.00708 | 24.6s | 156 |
| `practice-en-report` | 1.000 | 0.01746 | 106.8s | 708 |
| `practice-en-thread-x` | 1.000 | 0.00521 | 17.0s | 89 |
| `practice-id-article` | 1.000 | 0.03133 | 172.9s | 482 |
| `practice-id-caption-edit` | 1.000 | 0.00469 | 14.1s | 41 |
| `practice-id-carousel` | 1.000 | 0.00952 | 43.1s | 105 |
| `practice-id-email` | 1.000 | 0.00534 | 15.9s | 72 |
| `practice-id-script-tiktok` | 1.000 | 0.02019 | 101.6s | 130 |

### Cycle 3 official held-out test (2026-12-29T17:23:54.163Z)

- Vendor `not-just-x`: commit `513e978` (70 files)
- Total reported model cost: **$0.13959**
- Result: **11 of 13 passed** the deterministic grader

| Case | Grader | Score | Cost (USD) | Time | Words | Note |
|---|---|---:|---:|---:|---:|---|
| `test-en-caption-edit-coat` | PASS | 1.000 | 0.00511 | 11.8s | 56 | |
| `test-en-caption-threads-soup` | **FAIL** | 0.889 | 0.00462 | 9.2s | 62 | missing: Rowan Street Community Kitchen; do not deliver / no delivery |
| `test-en-newsletter-garden` | PASS | 1.000 | 0.01729 | 89.2s | 184 | |
| `test-en-one-pager-kitchen` | PASS | 1.000 | 0.00901 | 49.6s | 158 | |
| `test-en-pitch-deck-rota` | PASS | 1.000 | 0.01643 | 99.0s | 318 | |
| `test-en-report-ferry` | **FAIL** | 0.889 | 0.01035 | 51.9s | 925 | missing: 24 secure bike lockers |
| `test-en-script-radio` | PASS | 1.000 | 0.00526 | 14.6s | 93 | |
| `test-en-thread-stars` | PASS | 1.000 | 0.00699 | 23.5s | 125 | |
| `test-id-article-taman` | PASS | 1.000 | 0.01483 | 70.1s | 451 | |
| `test-id-caption-edit-jahit` | PASS | 1.000 | 0.00558 | 14.2s | 43 | |
| `test-id-caption-facebook-anggrek` | PASS | 1.000 | 0.00641 | 27.1s | 105 | |
| `test-id-policy-brief-makan` | PASS | 1.000 | 0.02123 | 108.3s | 686 | |
| `test-id-proposal-surya` | PASS | 1.000 | 0.01648 | 234.7s | 392 | |

### Cycle 3 failure analysis

**`test-en-caption-threads-soup` (partly genuine).** The output started "We're hosting our first soup night on 17 January 2027..." and mentioned Rowan Street Hall, dates, seats, menu, reservation URL, and "Volunteers don't deliver meals". It never named Rowan Street Community Kitchen, which the case requires, so the missing organization name is a genuine model omission. The grader also missed the contracted phrase "don't deliver" because the case only listed `do not deliver|no delivery`; even with that alias the case would still fail on the missing name. On manual review the post conveys all event facts except the organization name, so it does not satisfy the case as written.

**`test-en-report-ferry` (confirmed grader false negative).** The output passed every other check and said the pilot "tested 24 lockers at the ferry terminal", "14 of the 24 lockers", and described "secure bike locker pilot" and "secure bicycle parking". The required string `24 secure bike lockers` demanded an exact adjacent phrase, so "24 lockers" failed. On manual review the report satisfies the case; 12 of 13 official outputs meet requirements.

Three passing outputs had advisory `not-just-x` findings outside their forbidden rule lists: `en-contrast-tail` on the pitch deck (score 37), `even-rhythm` on the X thread (39), and `triads` on the Indonesian policy brief (15). They remain in the raw stats and do not fail the case contract.

### Cycle 3 limits

- One run per case, one model, one day. The grader score is a deterministic snapshot, not a claim that every future run passes.
- The exact-phrase required-fact matcher remains too strict for some equivalent phrasings, as `24 lockers` showed. Rewording aliases or matching facts semantically is a grader improvement for a future cycle, not something changed after seeing these outputs.
- The four format-pack formats and Chinese output still are not part of the official set.
- The Cycle 3 official cases are now exposed by the published raw run. Before any Cycle 4 official run, move them to practice and write fresh replacements.

## Expanded practice check (2026-12-30)

After adding five practice cases for the four format-pack formats and one Chinese article, the 28-case practice set ran once with the default model and vendored `not-just-x` `513e978`.

- Raw run: [`runs/2026-12-30-practice-expanded.json`](runs/2026-12-30-practice-expanded.json)
- Timestamp: `2026-12-29T18:12:12.860Z`
- Total reported model cost: **$0.35156**
- Result: **26 of 28 passed** the deterministic grader on the first pass

Two failures were grader equivalence false negatives, both fixed on practice cases or generic normalization without changing any model output:

1. `practice-cycle2-en-one-pager-workshop` wrote "riders share six wrenches" where the case required the adjacent phrase "6 shared wrenches". The practice case now also accepts `share 6 wrenches`, and the same output passes.
2. `practice-zh-article` used standard Chinese spacing, writing "松林路12号", "18名志愿者", and "42名居民" without spaces around numerals, while required facts had spaces. `normalizeForFact` now ignores whitespace adjacent to Han characters, with a unit test; the same output passes.

Regrading the published outputs with the updated grader and practice alias gives 28 of 28 passing. The raw run above remains the honest first-pass record. The five new cases had also passed individually in a separate smoke run before the full set: `practice-en-landing-page`, `practice-en-product-page`, `practice-en-docs`, `practice-en-support-reply`, and `practice-zh-article`.

## Cycle 4: fresh held-out set (2026-12-29/30)

Cycle 3 published raw outputs for all 13 official cases, exposing every case. Before Cycle 4, all 13 moved to practice as `practice-cycle3-*` cases, bringing practice to 41 cases. Thirteen fresh official cases were written with new ids, scenarios, prompts, and inputs while preserving format, channel, language, and edit/write coverage parity with Cycle 3 (all 12 core formats, the 9 official channels used in the set, both languages, and edit/write tasks). The lock was re-frozen and practice ran before the single official run. No prompt, skill, template, format config, or test case changed after seeing Cycle 4 official outputs.

### Cycle 4 practice (2026-12-29T18:54:05.062Z)

- Vendor `not-just-x`: commit `9c96772` (77 files)
- Total reported model cost: **$0.56325**
- First pass: **40 of 41 passed** the deterministic grader
- One local harness restart interrupted the run after 17 cases; the remaining 24 were appended with the same model, vendor manifest, and timeout. No case was rerun.

The only failure was `practice-en-landing-page`: the output wrote "Savings are not guaranteed." while the case required the adjacent phrase "does not guarantee savings". The practice case now also accepts `savings are not guaranteed`; regrading the same output passes. After that practice alias, all 41 published outputs pass the deterministic grader. Every other practice case passed first pass, including all four format-pack cases and the Chinese article. The complete per-case costs and times are in [`runs/2026-12-30-practice-cycle4.json`](runs/2026-12-30-practice-cycle4.json).

### Cycle 4 official held-out test (2026-12-29T19:43:53.362Z)

- Vendor `not-just-x`: commit `9c96772` (77 files)
- Total reported model cost: **$0.18575**
- Grader result: **11 of 13 passed**; **13 of 13 met requirements on manual review**

| Case | Grader | Score | Cost (USD) | Time | Words | Note |
|---|---|---:|---:|---:|---:|---|
| `test-en-caption-edit-mural` | PASS | 1.000 | 0.00622 | 13.6s | 62 | |
| `test-en-caption-threads-market` | PASS | 1.000 | 0.00486 | 7.0s | 70 | |
| `test-en-newsletter-orchard` | PASS | 1.000 | 0.01494 | 60.0s | 186 | |
| `test-en-one-pager-clinic` | PASS | 1.000 | 0.00787 | 26.4s | 165 | |
| `test-en-pitch-deck-lantern` | PASS | 1.000 | 0.01880 | 100.6s | 178 | |
| `test-en-report-library` | PASS | 1.000 | 0.01996 | 116.8s | 683 | |
| `test-en-script-tools` | PASS | 1.000 | 0.01031 | 41.0s | 152 | |
| `test-en-thread-ferry` | PASS | 1.000 | 0.00558 | 13.6s | 97 | |
| `test-id-article-sampah` | PASS | 1.000 | 0.02379 | 141.1s | 467 | |
| `test-id-caption-edit-tari` | PASS | 1.000 | 0.00582 | 12.6s | 50 | |
| `test-id-caption-facebook-bazar` | **FAIL** | 0.889 | 0.01161 | 55.5s | 100 | missing: `tidak membayar tiket` |
| `test-id-policy-brief-museum` | **FAIL** | 0.889 | 0.01745 | 78.0s | 661 | missing: `belum menghitung` |
| `test-id-proposal-kebun` | PASS | 1.000 | 0.03855 | 196.7s | 386 | |

### Cycle 4 failure analysis

**`test-id-caption-facebook-bazar` (confirmed grader false negative).** The output said "Tiket masuk gratis" and "Semua pembayaran di lapak memakai uang tunai karena tidak ada mesin pembayaran nontunai", while the case required the exact adjacent phrase `tidak membayar tiket`. Free admission is the same fact as not paying for a ticket. All other checks passed, including facts, format contract, language, spelling, and `not-just-x` rules. On manual review the caption satisfies the case.

**`test-id-policy-brief-museum` (confirmed grader false negative).** The output said "biaya perawatan koleksi belum dihitung", "belum memasukkan dampak pada anggaran perawatan koleksi", and "belum diketahui", while the case required the exact phrase `belum menghitung`. The limit is present in equivalent Indonesian wording, and all other checks passed. On manual review the policy brief satisfies the case.

Two passing outputs had advisory `not-just-x` findings outside their forbidden rule lists: `test-en-pitch-deck-lantern` (`even-rhythm`, `en-contrast-tail`, score 82) and `test-en-thread-ferry` (`even-rhythm`, score 40). They remain in the raw stats and do not fail the case contract.

### Cycle 4 limits

- One run per case, one model, one day. The grader score is a deterministic snapshot, not a guarantee that every future run passes.
- Exact-phrase required facts remain too rigid for natural equivalent wording. Both Cycle 4 official failures were wording equivalences, not missing facts. The right fix is a general matcher or explicit accepted-wording aliases prepared before a cycle, not post-hoc edits to locked official cases.
- The four format-pack formats and Chinese output are still practice-only, not in the official set.
- The Cycle 4 official cases are exposed by the published raw run. Before any Cycle 5 official run, move them to practice and write fresh replacements.

## Cycle 5: all core formats and channels (2026-12-30)

Cycle 4 published raw outputs for all 13 official cases, exposing every case. Before Cycle 5, all 13 moved to practice as `practice-cycle4-*` cases, bringing practice to 54 cases. Thirteen fresh official cases were written, and the official set was expanded to 14 cases so it covers all 12 core formats and all 11 channels by itself, while keeping both languages and edit/write tasks. Tests now assert official format and channel coverage. The lock was re-frozen and practice ran before the single official run. No prompt, skill, template, format config, or official case changed after seeing Cycle 5 official outputs.

### Cycle 5 practice (2026-12-30T02:36:38.462Z)

- Vendor `not-just-x`: commit `9c96772` (77 files)
- Total reported model cost: **$0.69944**
- Result: **54 of 54 passed** the deterministic grader

One local harness restart interrupted the run after 31 cases; the remaining 23 were appended with the same model, vendor manifest, and timeout. No case was rerun. The practice set includes all 16 formats, all 11 channels, the rotated Cycle 2 to Cycle 4 official cases, four format-pack cases, and one Chinese article. Complete per-case costs and times are in [`runs/2026-12-30-practice-cycle5.json`](runs/2026-12-30-practice-cycle5.json).

### Cycle 5 official held-out test (2026-12-30T03:47:39.725Z)

- Vendor `not-just-x`: commit `9c96772` (77 files)
- Total reported model cost: **$0.15966**
- Result: **14 of 14 passed** the deterministic grader

| Case | Format / channel | Grader | Score | Cost (USD) | Time | Words | Advisory rules |
|---|---|---|---:|---:|---:|---:|---|
| `test-en-caption-threads-wrenfield` | caption / Threads | PASS | 1.000 | 0.00612 | 16.4s | 71 | |
| `test-en-email-tool` | email / email | PASS | 1.000 | 0.00580 | 12.7s | 132 | |
| `test-en-newsletter-bellwether` | newsletter / newsletter | PASS | 1.000 | 0.01918 | 93.4s | 189 | `en-post-if-you` (56) |
| `test-en-one-pager-trail` | one-pager / documents | PASS | 1.000 | 0.00773 | 24.1s | 178 | |
| `test-en-pitch-deck-parcel` | pitch-deck / documents | PASS | 1.000 | 0.02051 | 104.9s | 296 | `en-negation-list` (12) |
| `test-en-report-fridge` | report / LinkedIn | PASS | 1.000 | 0.01100 | 40.4s | 556 | `en-contrast-tail` (25) |
| `test-en-script-mending` | script / YouTube Shorts | PASS | 1.000 | 0.01033 | 36.5s | 149 | |
| `test-en-thread-kingsmere` | thread / X | PASS | 1.000 | 0.00667 | 18.7s | 98 | |
| `test-id-article-mekarwangi` | article / blog | PASS | 1.000 | 0.01597 | 68.4s | 436 | `even-rhythm` (25) |
| `test-id-caption-facebook-mewarnai` | caption / Facebook | PASS | 1.000 | 0.00575 | 11.2s | 67 | |
| `test-id-carousel-balkon` | carousel / Instagram | PASS | 1.000 | 0.00825 | 27.0s | 96 | |
| `test-id-policy-brief-sepeda` | policy-brief / documents | PASS | 1.000 | 0.01840 | 93.9s | 615 | `id-noun-pile` (9) |
| `test-id-proposal-dapur` | proposal / documents | PASS | 1.000 | 0.01373 | 55.3s | 394 | `id-filler` (11) |
| `test-id-script-tiktok-anyaman` | script / TikTok | PASS | 1.000 | 0.01022 | 40.6s | 118 | |

### Cycle 5 notes and limits

- This is the first official set that genuinely covers all 12 core formats and all 11 channels in 14 cases. The earlier 13-case sets covered only 10 core formats and 9 channels, despite README wording; tests now enforce the official format and channel coverage so that claim cannot drift again.
- Six passing official outputs had advisory `not-just-x` findings outside their case rule lists: newsletter (`en-post-if-you`, 56), pitch deck (`en-negation-list`, 12), report (`en-contrast-tail`, 25), Indonesian article (`even-rhythm`, 25), Indonesian policy brief (`id-noun-pile`, 9), and Indonesian proposal (`id-filler`, 11). They remain in the raw stats and do not fail the case contract.
- Required-fact matching now stems common Indonesian suffixes and active/passive prefixes such as `menghitung` and `dihitung`. This is a general matcher improvement, not a new official-case edit; exact phrase paraphrases such as free admission versus `tidak membayar tiket` still need prepared accepted-wording aliases before freezing a case.
- One run per case, one model, one day. The 14/14 grader result is a deterministic snapshot, not a guarantee that every future run passes.
- The four format-pack formats and Chinese output remain practice-only, not in the official set.
- The Cycle 5 official cases are exposed by the published raw run. Before any Cycle 6 official run, move all 14 to practice and write fresh replacements.

## Cycle 6: fresh fourteen-case set (2026-12-30)

Cycle 5 published raw outputs for all 14 official cases, exposing every case. Before Cycle 6, all 14 moved to practice as `practice-cycle5-*` cases, bringing practice to 68 cases. Fourteen fresh official cases were written with new ids, scenarios, prompts, and inputs, preserving coverage of all 12 core formats and all 11 channels, both languages, and edit/write tasks. The lock was re-frozen on vendor `50c450c`, and practice ran before the single official run. No prompt, skill, template, format config, or official case changed after seeing Cycle 6 official outputs.

### Cycle 6 practice (2026-12-30T06:27:36.205Z)

- Vendor `not-just-x`: commit `50c450c` (78 files)
- Total reported model cost: **$0.85487**
- First pass: **65 of 68 passed** the deterministic grader
- After practice-only tuning: **all three failed cases passed targeted retests**

The run was interrupted by local harness restarts; 67 results were saved incrementally and the remaining case was continued with the same model, vendor manifest, and timeout. One carousel call returned HTTP 500 and was retried as unfinished, not passed. No case was counted as passed while broken.

Three practice failures were genuine output misses, not grader false negatives:

1. `practice-cycle5-en-script-mending` omitted the record-keeping limit. The practice prompt now asks students to mention the record-keeping limit in the notes; a targeted retest passed.
2. `practice-en-one-pager` produced 109 words against the 150-word format minimum and two sections under their minimums. The practice prompt now asks for 170 to 260 words and developed sections; a targeted retest passed.
3. `practice-id-article` triggered `id-lebih` with repeated `lebih` phrasing. The practice prompt now asks writers to avoid repeated `lebih` phrases; the first retest timed out after 8 minutes and counted as unfinished, and the second targeted retest passed.

The full first-pass raw run is [`runs/2026-12-30-practice-cycle6.json`](runs/2026-12-30-practice-cycle6.json); targeted retest outputs are local result files, not part of the single-run raw file.

### Cycle 6 official held-out test (2026-12-30T09:39:11.796Z)

- Vendor `not-just-x`: commit `50c450c` (78 files)
- Total reported model cost: **$0.19450**
- Result: **12 of 14 passed** the deterministic grader

| Case | Format / channel | Grader | Score | Cost (USD) | Time | Words | Advisory rules |
|---|---|---|---:|---:|---:|---:|---|
| `test-en-caption-threads-foxglove` | caption / Threads | PASS | 1.000 | 0.00467 | 10.8s | 71 | |
| `test-en-email-theatre` | email / email | PASS | 1.000 | 0.00767 | 34.2s | 135 | |
| `test-en-newsletter-observatory` | newsletter / newsletter | PASS | 1.000 | 0.01740 | 113.3s | 197 | `en-inflated-words` (14) |
| `test-en-one-pager-fridge` | one-pager / documents | PASS | 1.000 | 0.01178 | 82.0s | 174 | |
| `test-en-pitch-deck-loomloop` | pitch-deck / documents | PASS | 1.000 | 0.03162 | 247.8s | 376 | |
| `test-en-report-saltmarsh` | report / LinkedIn | PASS | 1.000 | 0.00859 | 43.0s | 412 | |
| `test-en-script-northfield` | script / YouTube Shorts | **FAIL** | 0.889 | 0.01539 | 123.9s | 139 | `even-rhythm` (36) |
| `test-en-thread-copperline` | thread / X | PASS | 1.000 | 0.00604 | 22.7s | 91 | |
| `test-id-article-lele` | article / blog | PASS | 1.000 | 0.01601 | 123.1s | 464 | `even-rhythm` (23) |
| `test-id-caption-facebook-bungur` | caption / Facebook | PASS | 1.000 | 0.00590 | 17.6s | 68 | |
| `test-id-carousel-foto` | carousel / Instagram | PASS | 1.000 | 0.00616 | 31.7s | 94 | |
| `test-id-policy-brief-lampu` | policy-brief / documents | **FAIL** | 0.889 | 0.01872 | 138.9s | 635 | `id-tail-clause` (4, forbidden) |
| `test-id-proposal-komputer` | proposal / documents | PASS | 1.000 | 0.02602 | 229.8s | 393 | |
| `test-id-script-tiktok-kompos` | script / TikTok | PASS | 1.000 | 0.01855 | 177.5s | 127 | |

### Cycle 6 failure analysis

**`test-en-script-northfield` (genuine missing limit).** The output covered dates, hours, address, looms, weavers, demonstration times, beginner coaster, yarn, age limit, and no booking, but omitted the note that the studio has not counted visitor numbers from last year's open day. The required fact `not counted` was absent, so the case fails as written. All other checks passed. Manual review cannot add a missing data limit.

**`test-id-policy-brief-lampu` (genuine forbidden style rule).** All facts, format, language, spelling, and structure checks passed, including the three options, control districts, costs, survey base, and uncalculated battery and crime limits. The rule `id-tail-clause` fired on ", menunjukkan hasil yang lebih baik di ruas uji coba" at the end of a sentence in the Evidence section: a loose trailing clause telling the reader what to think. The case explicitly forbids `id-tail-clause`, so this is a genuine style-contract miss, not a grader false negative.

Two passing official outputs had advisory `not-just-x` findings outside their case rule lists: the newsletter (`en-inflated-words`, 14) and the Indonesian article (`even-rhythm`, 23). The failing script also had an advisory `even-rhythm` (36) outside its forbidden rules. These findings remain in the raw stats.

### Cycle 6 limits

- One run per case, one model, one day. The 12/14 grader result is a deterministic snapshot, not a guarantee that every future run passes.
- Both official failures were genuine: one omitted data limit and one explicit forbidden rule. This cycle had no grader false negatives; the earlier exact-phrase matching risk still applies to future cases and should be handled with prepared accepted-wording aliases before freezing.
- The four format-pack formats and Chinese output remain practice-only, not in the official set.
- The Cycle 6 official cases are exposed by the published raw run. Before any Cycle 7 official run, move all 14 to practice and write fresh replacements.

## Cycle 7: fresh fourteen-case set (2026-12-30)

Cycle 6 published raw outputs for all 14 official cases, exposing every case. Before Cycle 7, all 14 moved to practice as `practice-cycle6-*` cases, bringing practice to 82 cases. Fourteen fresh official cases were written with new ids, scenarios, prompts, and inputs, preserving coverage of all 12 core formats and all 11 channels, both languages, and edit/write tasks. The lock was re-frozen on vendor `1eb3ae9`, and practice ran before the single official run. No prompt, skill, template, format config, or official case changed after seeing Cycle 7 official outputs.

### Cycle 7 practice (2026-12-30T10:46:29.562Z)

- Vendor `not-just-x`: commit `1eb3ae9` (78 files)
- Total reported model cost: **$1.06591**
- First pass: **80 of 82 passed** the deterministic grader
- After two practice wording aliases: **82 of 82 pass** when the same outputs are regraded

Two failures were grader exact-phrase equivalence misses on moved practice cases:

1. `practice-cycle4-en-report-library` wrote "Residents who did not register were not surveyed" where the case required `did not survey`. The practice case now also accepts `not surveyed`; the same output passes.
2. `practice-cycle5-en-one-pager-trail` wrote "Both wooden footbridges were built in 2008" where the case required `2 wooden footbridges`. The practice case now also accepts `both wooden footbridges`; the same output passes.

The raw first-pass run is [`runs/2026-12-30-practice-cycle7.json`](runs/2026-12-30-practice-cycle7.json); it retains the 80/82 result.

### Cycle 7 official held-out test (2026-12-30T12:34:30.299Z)

- Vendor `not-just-x`: commit `1eb3ae9` (78 files)
- Total reported model cost: **$0.17960**
- Grader result: **12 of 14 passed**; **14 of 14 met requirements on manual review**

| Case | Format / channel | Grader | Score | Cost (USD) | Time | Words | Advisory rules |
|---|---|---|---:|---:|---:|---:|---|
| `test-en-caption-threads-potato` | caption / Threads | PASS | 1.000 | 0.00690 | 24.7s | 64 | |
| `test-en-email-press` | email / email | PASS | 1.000 | 0.00658 | 25.3s | 122 | |
| `test-en-newsletter-lido` | newsletter / newsletter | PASS | 1.000 | 0.01230 | 84.8s | 191 | |
| `test-en-one-pager-lift` | one-pager / documents | PASS | 1.000 | 0.01009 | 65.2s | 168 | |
| `test-en-pitch-deck-crates` | pitch-deck / documents | **FAIL** | 0.889 | 0.02176 | 150.1s | 275 | |
| `test-en-report-reading` | report / LinkedIn | PASS | 1.000 | 0.01172 | 83.3s | 481 | |
| `test-en-script-bookbindery` | script / YouTube Shorts | PASS | 1.000 | 0.00739 | 47.2s | 134 | |
| `test-en-thread-lighthouse` | thread / X | PASS | 1.000 | 0.00696 | 21.3s | 90 | `even-rhythm` (40) |
| `test-id-article-batik` | article / blog | PASS | 1.000 | 0.02590 | 214.6s | 482 | |
| `test-id-caption-facebook-tanjung` | caption / Facebook | **FAIL** | 0.900 | 0.00510 | 13.5s | 69 | |
| `test-id-carousel-pembukuan` | carousel / Instagram | PASS | 1.000 | 0.00547 | 15.0s | 94 | |
| `test-id-policy-brief-sumur` | policy-brief / documents | PASS | 1.000 | 0.02387 | 176.6s | 633 | |
| `test-id-proposal-lab` | proposal / documents | PASS | 1.000 | 0.01615 | 71.4s | 420 | |
| `test-id-script-tiktok-batik` | script / TikTok | PASS | 1.000 | 0.01943 | 108.4s | 117 | `even-rhythm` (69) |

### Cycle 7 failure analysis

**`test-en-pitch-deck-crates` (confirmed grader false negative).** The output described the business as "CrateCircle rents reusable crates to small breweries" and passed every other check, including pilot volume, unit economics, team, ask, pipeline, break-even assumption, and letters-of-intent limit. The case required the adjacent phrase `crate rental service`, so the natural verb paraphrase failed. On manual review the pitch deck satisfies the case.

**`test-id-caption-facebook-tanjung` (confirmed grader false negative).** The caption kept every required fact and passed format, forbidden-rule, and pattern checks. The spelling checker treated Indonesian `teh` (tea) as an English typo for `the`. The generic checker now exempts `teh` as a valid Indonesian word with unit tests, and the same output passes regrading; the published raw run keeps the 12/14 result. On manual review the caption satisfies the case.

Two passing official outputs had advisory `not-just-x` findings outside their case rule lists: the English thread (`even-rhythm`, 40) and the Indonesian TikTok script (`even-rhythm`, 69).

### Cycle 7 limits

- One run per case, one model, one day. The 12/14 raw grader result (14/14 manual review) is a deterministic snapshot, not a guarantee that every future run passes.
- Both official misses were grader equivalence bugs, not content failures: one phrase-equivalence miss and one bilingual spelling false positive. The spelling false positive is fixed generically; the phrase issue remains a reason to prepare accepted-wording aliases before freezing future official cases.
- The four format-pack formats and Chinese output remain practice-only, not in the official set.
- The Cycle 7 official cases are exposed by the published raw run. Before any Cycle 8 official run, move all 14 to practice and write fresh replacements.

## Cycle 8: fresh fourteen-case set (2026-12-30)

Cycle 7 published raw outputs for all 14 official cases, exposing every case. Before Cycle 8, all 14 moved to practice as `practice-cycle7-*` cases, bringing practice to 96 cases. Fourteen fresh official cases were written with new ids, scenarios, prompts, and inputs, preserving coverage of all 12 core formats and all 11 channels, both languages, and edit/write tasks. The lock was re-frozen on vendor `5a6443b`, and practice ran before the single official run. No prompt, skill, template, format config, or official case changed after seeing Cycle 8 official outputs.

### Cycle 8 practice (2026-12-30T19:10:02.130Z)

- Vendor `not-just-x`: commit `5a6443b` (95 files)
- Total reported model cost: **$1.16774**
- First pass: **90 of 96 passed** after one broken carousel call was retried as unfinished and then passed
- After practice fixes: **94 of 96 pass on regrade** with four practice wording aliases, and the two prompt-clarified cases passed targeted retests

Practice used a local concurrency-3 wrapper around the same runner functions, model, vendor manifest, and 8-minute timeout; each case ran once except one HTTP-500 carousel call that was retried. The raw first-pass run is [`runs/2026-12-30-practice-cycle8.json`](runs/2026-12-30-practice-cycle8.json).

Six practice misses were wording or prompt misses, not model quality signals for the kit:

1. `practice-cycle3-en-script-radio` wrote "2 training sessions" against required `2 host training sessions`; alias `2 training sessions` added, same output passes.
2. `practice-cycle6-en-newsletter-observatory` wrote "40 places" against required `40 people`; alias `40 places|40 visitors` added, same output passes.
3. `practice-cycle7-en-newsletter-lido` wrote "child under 8, an adult must be in the water" against `children under 8` and `accompanied by an adult`; accepted wording aliases added, same output passes.
4. `practice-cycle7-en-pitch-deck-crates` wrote "rents reusable crates" and "reusable crate service" against `crate rental service`; aliases added, same output passes.
5. `practice-cycle6-en-email-theatre` omitted ticket number `T-4812`; the practice prompt now says to include it in the body, and a targeted retest passed.
6. `practice-en-support-reply` omitted the no-appointment note; the practice prompt now asks to mention it, and a targeted retest passed.

### Cycle 8 official held-out test (2026-12-30T19:52:41.630Z)

- Vendor `not-just-x`: commit `5a6443b` (95 files)
- Total reported model cost: **$0.19114**
- Grader result: **12 of 14 passed**; **14 of 14 met requirements on manual review**

| Case | Format / channel | Grader | Score | Cost (USD) | Time | Words | Advisory rules |
|---|---|---|---:|---:|---:|---:|---|
| `test-en-caption-threads-cobble` | caption / Threads | PASS | 1.000 | 0.00677 | 19.2s | 84 | |
| `test-en-email-coop` | email / email | PASS | 1.000 | 0.00509 | 11.3s | 121 | |
| `test-en-newsletter-weather` | newsletter / newsletter | PASS | 1.000 | 0.01127 | 64.4s | 185 | `en-post-if-you` (58) |
| `test-en-one-pager-moorfield` | one-pager / documents | PASS | 1.000 | 0.00966 | 54.2s | 214 | |
| `test-en-pitch-deck-tutortandem` | pitch-deck / documents | PASS | 1.000 | 0.01774 | 123.4s | 439 | `en-contrast-tail` (39) |
| `test-en-report-garden` | report / LinkedIn | **FAIL** | 0.889 | 0.00797 | 46.6s | 403 | |
| `test-en-script-modelling` | script / YouTube Shorts | PASS | 1.000 | 0.01643 | 115.7s | 168 | |
| `test-en-thread-redwood` | thread / X | PASS | 1.000 | 0.00518 | 14.5s | 101 | `even-rhythm` (44) |
| `test-id-article-keset` | article / blog | PASS | 1.000 | 0.03441 | 210.0s | 477 | |
| `test-id-caption-facebook-sepeda` | caption / Facebook | PASS | 1.000 | 0.00570 | 12.4s | 69 | |
| `test-id-carousel-anggaran` | carousel / Instagram | PASS | 1.000 | 0.00640 | 14.9s | 68 | |
| `test-id-policy-brief-air` | policy-brief / documents | **FAIL** | 0.889 | 0.02872 | 147.2s | 656 | |
| `test-id-proposal-perpustakaan` | proposal / documents | PASS | 1.000 | 0.01884 | 89.1s | 390 | |
| `test-id-script-tiktok-sabun` | script / TikTok | PASS | 1.000 | 0.01699 | 80.7s | 136 | |

### Cycle 8 failure analysis

**`test-en-report-garden` (confirmed grader false negative).** The output repeatedly said "Gardeners who left the group during the pilot were not surveyed" and passed every other check, including dates, volumes, costs, survey counts, and the mains-water limit. The case required the adjacent phrase `did not survey`, so the passive phrasing failed. On manual review the report satisfies the case.

**`test-id-policy-brief-air` (confirmed grader false negative).** The output passed all facts, format, language, and forbidden-rule checks. It conveyed the unmeasured attendance limit through "belum ada", "belum bisa diuji", "belum memuat", and "belum menghitung", while the case required the exact phrase `belum mengukur`. On manual review the policy brief satisfies the case.

Three passing official outputs had advisory `not-just-x` findings outside their case rule lists: the newsletter (`en-post-if-you`, 58), the pitch deck (`en-contrast-tail`, 39), and the English thread (`even-rhythm`, 44).

### Cycle 8 limits

- One run per case, one model, one day. The 12/14 raw grader result (14/14 manual review) is a deterministic snapshot, not a guarantee that every future run passes.
- Both official misses were exact-phrase equivalence false negatives. The matcher still cannot recognize passive voice or synonym paraphrases without explicit aliases; prepare accepted-wording aliases before freezing future official cases.
- The four format-pack formats and Chinese output remain practice-only, not in the official set.
- The Cycle 8 official cases are exposed by the published raw run. Before any Cycle 9 official run, move all 14 to practice and write fresh replacements.

### Cycle 8 post-cycle matcher improvement

After publishing the raw 12/14 result, required-fact token normalization was improved generically for English: auxiliary verbs (`do/does/did/be` forms) are ignored and common `-ed`/`-ing` inflections are stemmed before loose fact matching. As a result, `did not survey` matches `were not surveyed` and `does not guarantee savings` matches `Savings are not guaranteed`. The published `test-en-report-garden` output now regrades to pass without any case edit; the raw run remains 12/14 and the manual-review result remains 14/14. `test-id-policy-brief-air` still needs an explicit accepted-wording alias because `belum mengukur` and `belum menghitung` have different roots; future official cases should list such aliases before freezing. Unit tests cover the new English normalization.

## Policy for future cycles

The current official set is frozen at 14 cases in [`test-lock.json`](test-lock.json): the Cycle 8 set covers all 12 core formats and all 11 channels by itself. If an official case becomes exposed, or a requirement or grader rule changes:

1. Move the exposed case to `evals/cases/practice/` and keep it for tuning only.
2. Write a fresh replacement for the official set and check schema and coverage with tests.
3. Re-freeze with `node evals/freeze.mjs` and explain the change in the pull request.
4. Run practice first. Run the new official set once, report all outcomes, and never tune prompts or rules against it.

The Cycle 8 12/14 raw grader result (14/14 manual review) stands as published. Because every Cycle 8 official case is now exposed by the published raw run, the next frozen official cycle must rotate all 14 cases to practice and write fresh replacements before publishing a new official score.
