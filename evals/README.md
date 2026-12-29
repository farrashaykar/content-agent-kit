# Evaluation

The evaluation checks whether an agent can follow the kit's workflow under facts, format, language, and style pressure. Every case is fictional and original.

| Set | Location | Cases | Use |
|---|---|---|---|
| Practice | `evals/cases/practice/` | 10 | Prompt and template tuning |
| Official test | `evals/cases/test/` | 13 | Held-out reporting only |

Together the cases cover all 12 core formats and all 11 channel profiles, both languages, and edit and write tasks. The four format-pack formats are outside the evaluation sets. Practice covers all seven core formats by itself. Test cases are frozen in `evals/test-lock.json`.

After the 28 December 2026 baseline, the exposed official cases `test-en-one-pager` and `test-en-report` moved to practice as `practice-en-one-pager` and `practice-en-report`. Their official slots are filled by fresh cases `test-en-one-pager-workshop` and `test-en-report-compost`.

## Run without a model

```text
node --test tests/*.test.mjs
node evals/freeze.mjs --check
node evals/score.mjs practice-en-caption-edit evals/fixtures/practice-en-caption-edit.good.md
node evals/score.mjs practice-en-caption-edit evals/fixtures/practice-en-caption-edit.bad.md --json
node evals/run.mjs --split practice --dry-run
node evals/run.mjs --list --split practice
```

`evals/grade.mjs` is deterministic. For each output it checks:

| Check | What fails |
|---|---|
| `format_contract` | Any hard lint error from `skills/content-agent-kit/config/formats.json` |
| `no_blockers` | Leftover chat wrapper or leftover placeholder rules from `not-just-x` |
| `no_gaps` | Any `[fill in: ...]` or `[isi: ...]` |
| `spelling` | Any pattern spelling finding for the language |
| `language` | Detected main language differs from the case language |
| `required_facts` | Any required fact is missing after normalization. Accepted wordings may be separated by `|`; number words match digits (`Four` matches `4`); simple plural or word-order variants pass when every token appears in one short output window |
| `excluded_claims` | Any banned fabrication is actively asserted. A mention inside the same clause as a negation cue (`no`, `not`, `without`, `tidak`, `belum`, and similar) is ignored |
| `forbidden_patterns` | Any case regex matches outside a negated clause. Negation scope ends at sentence punctuation, a colon or semicolon, a newline, or a contrast word such as `but`, `however`, `yet`, or `whereas` |
| `forbidden_rules` | Any listed `not-just-x` rule fires |
| `facts_unchanged` | Edit task changed a number, name, quote, link, citation, hedge, role, or negation |

`facts_unchanged` uses `compareFacts` from `tools/lib/workspace.mjs`. It ignores connector-only name boundary merges or splits when every name token already existed and the flagged name spans at least two names, such as `Oak Station to Riverside Clinic` becoming `Oak Station and Riverside Clinic`. Any new, missing, or replaced name token still fails.

An empty output scores zero. A broken model run is counted as unfinished, never as passed.

## Run with a model (optional)

The runner uses the default model in your OpenCode config (`~/.config/opencode/opencode.json` or `OPENCODE_CONFIG`). It does not modify global configuration, does not route to another agent or model, and never uses Claude Code.

```text
node evals/run.mjs --split practice
node evals/run.mjs --split practice --case practice-id-email --runs 2
node evals/run.mjs --split test --official
```

- `--split practice` is the default.
- `--split test` requires `--official`; even listing or dry-running the test set requires it. This guard exists so tuning does not casually read the held-out set.
- Scratch results go to `evals/results/<split>-<timestamp>.json` and are ignored by Git. Published baseline runs are copied to `evals/runs/` and summarized in [`RESULTS.md`](RESULTS.md).
- Each run is independent: a temporary OpenCode config denies all tools, the compiled prompt contains the core skill, the `not-just-x` skill, the language reference, the core and content references, the format contract, the channel profile, and the input. The model returns only the finished content.
- The runner reads whichever `not-just-x` reference layout is vendored: flat files or the newer `references/core.md`, `references/language/`, and `references/mediums/content/` layout, so a future upstream sync does not break evaluation.
- OpenCode is spawned without `shell: true`; on Windows the runner invokes `cmd.exe` explicitly to call the npm shim. This avoids Node DEP0190 and argument-injection risk through the shell.
- Stdout and stderr are collected as Buffers and decoded as UTF-8 once, so multi-byte characters split across chunks stay intact.
- The prompt asks for numbers, dates, times, and names to be kept exactly as written in the input. That makes the deterministic fact checks fair.
- Costs from `step_finish` events are recorded per case when the provider reports them.

Model-backed runs are not part of CI. The published baseline records the default OpenCode model, date, kit version, vendor commit (`tools/vendor-manifest.json`), costs, and every failure, including broken runs. Practice results are used for tuning. Official test results are reported once and never used for tuning.

## Practice and test are kept apart

- Tuning prompts, templates, or grading rules against `evals/cases/test/` is not allowed. Practice cases exist for that work.
- If a test case becomes known during tuning, move it to practice, write a replacement, and run `node evals/freeze.mjs` to update the lock.
- Any pull request that changes a test case or the lock should explain why the case was exposed or what requirement changed.
- `tests/evals.test.mjs` verifies the lock hash, split membership, disjointness of ids, titles, prompts, and inputs, schema, coverage, and grader behavior on fixtures.

## Case schema

```json
{
  "id": "practice-en-caption-edit",
  "split": "practice",
  "title": "Short name",
  "task": "edit",
  "language": "en",
  "format": "caption",
  "channel": "linkedin",
  "mode": "content",
  "prompt": "Task instruction for the model",
  "input": "Draft for edit, or notes for write",
  "must_include": ["exact fact strings", "accepted wording one|accepted wording two"],
  "must_exclude": ["banned phrases or fabrications"],
  "forbidden_rules": ["en-contrast-frame"],
  "forbidden_patterns": ["regex source"],
  "check_spelling": true,
  "notes": "What this case protects"
}
```

All fields are required. `task` is `edit` or `write`. `input` is the draft for edit and the notes for write. An entry in `must_include` may list accepted wordings separated by `|`; the fact passes when any wording matches after normalization. Use aliases only for equivalent wording, never to weaken a fact. Use fictional `.example` domains and no personal data.

## Fixtures

`evals/fixtures/practice-en-caption-edit.good.md` passes the practice caption case. `.bad.md` fails on a fabricated crowd claim and a forbidden pattern. They are grader test fixtures, not model outputs.

## Quality rubric

`evals/rubric.md` describes the human review rubric for cases and outputs where deterministic checks cannot judge taste. It is separate from the grader and does not produce a pass score.
