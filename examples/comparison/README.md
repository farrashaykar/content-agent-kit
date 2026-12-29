# With Content Agent Kit and without it: practice comparison

Run date: 29 December 2026. Model: `vercel/deepseek/deepseek-v4.1-flash-1214` (the default OpenCode model at run time). One run per case per condition, bare first (not counterbalanced). These are **practice cases only**; the frozen official test set was not used. This is an illustrative walkthrough, not a multi-run or multi-model benchmark.

The bare prompt receives only the case task instruction and input. The with-kit prompt is the normal evaluation prompt: it adds the core skill, `not-just-x`, language and medium references, the format contract, and the channel profile. Both outputs are graded by the same deterministic grader.

## Results

| Case | Bare | With kit | Grader (bare → kit) | Words (bare → kit) | not-just-x score (bare → kit) | Cost USD (bare → kit) |
|---|---|---|---|---|---|---:|---|
| `practice-en-newsletter` | [newsletter-bare.md](newsletter-bare.md) | [newsletter-with-kit.md](newsletter-with-kit.md) | **FAIL 0.889 → PASS 1.000** | 145 → 197 | 18 → 0 | 0.00115 → 0.01655 |
| `practice-en-report` | [report-bare.md](report-bare.md) | [report-with-kit.md](report-with-kit.md) | PASS 1.000 → PASS 1.000 | 454 → 822 | 0 → 31 | 0.00543 → 0.01624 |
| `practice-id-article` | [article-bare.md](article-bare.md) | [article-with-kit.md](article-with-kit.md) | PASS 1.000 → PASS 1.000 | 461 → 468 | 47 → 0 | 0.00521 → 0.05068 |
| `practice-id-email` | [email-bare.md](email-bare.md) | [email-with-kit.md](email-with-kit.md) | PASS 1.000 → PASS 1.000 | 73 → 67 | 0 → 0 | 0.00065 → 0.00541 |

Totals: bare passed 3 of 4, with-kit passed 4 of 4. Reported model cost: bare $0.01244, with-kit $0.08888.

## What changed in the newsletter case

The bare output used bold labels and plain text instead of the required level 2 Markdown sections. The grader failed it with `Missing section "## subject".; Missing section "## preview".; Missing section "## body".` It was also shorter and had an `not-just-x` score of 18 (`bold-title`). The with-kit output used `## Subject`, `## Preview`, and `## Body`, stayed within the word limit, and scored 0 on `not-just-x`.

Bare opening:

```text
**MAPLE STREET FOOD BANK**
**Monthly Newsletter | March 2026**

Hello,
```

With-kit opening:

```text
## Subject

Maple Street Food Bank: March update and 4 April distribution

## Preview

We supported 82 households in March. Bring reusable bags to our next pickup.
```

## What the other three cases show

- **Report (English):** both passed the grader. With-kit produced a longer, more detailed report (822 vs 454 words) and cost more. It also had one advisory `not-just-x` finding (`en-contrast-tail`, score 31) that is not a forbidden rule for this case. The bare output had score 0.
- **Article (Indonesian):** both passed. Bare had an advisory `id-connectors` finding (score 47); with-kit had score 0 and similar length.
- **Email (Indonesian):** both passed with score 0. With-kit was shorter and about eight times more expensive because its prompt is much larger. Completing this easy task did not need the full kit.

## What this does and does not show

- The kit's deterministic value appeared clearly when a format contract was easy to miss (the newsletter headings). On three easy or already well-specified practice tasks, the bare model passed too.
- A larger prompt costs more. Here the with-kit model cost was roughly 3x to 14x the bare cost depending on the case.
- One run per case cannot separate skill from variance. A model can pass or fail the same case on another day.
- Case prompts vary in how much guidance they already contain. The bare prompt is not a fully naive user prompt.
- No claim that the kit writes better prose than any peer. It checks contracts, facts, spelling, blockers, gaps, and style signals deterministically.

## Reproduce

```text
node evals/compare.mjs --cases practice-en-newsletter,practice-en-report,practice-id-article --runs 1 --dry-run
node evals/compare.mjs --cases practice-en-newsletter --runs 1 --timeout 8 --out evals/results/newsletter-compare.json
```

Raw runs saved with this page:

- [`evals/runs/2026-12-29-compare-report-article.json`](../../evals/runs/2026-12-29-compare-report-article.json)
- [`evals/runs/2026-12-29-compare-email.json`](../../evals/runs/2026-12-29-compare-email.json)
- [`evals/runs/2026-12-29-compare-newsletter.json`](../../evals/runs/2026-12-29-compare-newsletter.json)

The case definitions and prompts are in [`evals/cases/practice/`](../../evals/cases/practice). Cost is provider-reported and excludes earlier broken attempts that were retried or rerun.
