# Evaluation results

This is the published baseline for `content-agent-kit` Phase 1, run on **2026-12-28** with the default OpenCode model.

| Item | Value |
|---|---|
| Model | `vercel/deepseek/deepseek-v4.1-flash-1214` (OpenCode default at run time) |
| Harness | OpenCode v2.6.7, `evals/run.mjs`, tools denied in a temporary project, 1 run per case |
| Kit version | 0.1.0 |
| Practice set | 8 cases, 8 passed by the grader |
| Official held-out set | 13 cases, 11 passed by the grader, 2 failed |
| Official failures | 1 genuine format failure (`test-en-one-pager`, 143 words against a 150-word minimum) and 1 confirmed grader false positive (`test-en-report`, banned phrase used in a negated sentence) |
| Adjudicated official outcome | 12 of 13 outputs satisfy the content, fact, style, and format requirements on manual review; `test-en-one-pager` does not |
| Raw runs | [`runs/2026-12-28-practice.json`](runs/2026-12-28-practice.json), [`runs/2026-12-28-test.json`](runs/2026-12-28-test.json), [`runs/2026-12-28-test-first-attempt.json`](runs/2026-12-28-test-first-attempt.json) |

## Practice baseline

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

## Official held-out test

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

## Policy for the next cycle

The official test cases `test-en-one-pager` and `test-en-report` are now exposed. Before any future official run:

1. Move both cases to `evals/cases/practice/`.
2. Write fresh replacement cases for the official set.
3. Make excluded-phrase checks negation-aware or rewrite the report case so the ban cannot fire on "no evidence that ...".
4. Re-freeze with `node evals/freeze.mjs` and explain the change in the pull request.
5. Run practice first. Run the new official set once, report all outcomes, and never tune prompts or rules against it.

Until then, the official set stays frozen at 13 cases and the 11/13 grader result above stands as published.
