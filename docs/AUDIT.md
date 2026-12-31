# Repository audit and proposals

Audit date: 29 December 2026. Updated 31 December 2026 with P0/P1 execution, Cycles 4 to 8 results, and follow-up metadata and documentation fixes. Scope: public repository structure, documentation accuracy, evaluation evidence, automation, security boundaries, and market position. This is a self-audit, not an independent security assessment.

## Snapshot

- Latest verified CI run at audit time: `tests` success on Linux (Node 20, 22, 26) and Windows (Node 24).
- Public release/tag: `v0.1.0` exists; package version is `0.1.0`.
- Core surface: 16 format contracts (12 core plus 4 format-pack formats), 11 channel profiles, English and Indonesian core, Chinese workspace language pack, zero runtime dependencies.
- Evaluation surface: 96 practice cases (including all four format-pack formats, one Chinese article, and the rotated Cycle 2 to Cycle 7 official cases), 14 fresh Cycle 8 frozen official cases covering all 12 core formats and all 11 channels with lock, deterministic grader, eight published baseline cycles, raw runs, and an illustrative with-kit/without-kit practice comparison. Cycle 8 results: practice 90/96 first pass after one retried broken call, 94/96 after four practice aliases plus two prompt-clarification retests passing; official 12/14 raw (14/14 manual review, both misses confirmed exact-phrase false negatives); three passing official outputs had advisory `not-just-x` findings.
- Vendored upstream `not-just-x`: manifest commit `840945d` (95 files; manifest `syncedAt` 30 December 2026, merged 31 December 2026); at original audit time it was `513e978` while upstream main was `9bfe59a`. Sync runs every 6 hours and on manual dispatch.
- Market research: [`PEERS.md`](PEERS.md) records peer scope and a dated metric snapshot.

## Strengths

- Clear split between the core playbook, deterministic CLI, vendored anti-slop engine, optional adapters, and silent evaluation runner.
- Facts, source ledger, independent QA, and format contracts are treated as executable checks rather than prose advice.
- Zero dependencies and explicit host-model usage lower setup and lock-in risk.
- Strong automation hygiene: pinned Actions, minimal token permissions, artifact validation in the sync write job, read-only prepare job, updater with manifest hashes, and green CI gates.
- Honest evaluation culture: practice/test separation, frozen lock, broken runs counted as unfinished, failures published, negation-aware grader fix, and a baseline that reports advisory findings.
- Wide coverage of content work beyond text generation: visual export checks, design lint, licensed assets, Figma handoff, voiceover/subtitles, video plans/credits, draft publishing gate, analytics review, MCP, GitHub Action, and docs site.

## Findings

### 1. Evaluation evidence is honest but narrow (medium risk)

- Official baseline: one model (`vercel/deepseek/deepseek-v4.1-flash-1214`), one run per case, one day. Cycle 4 scored 11/13 by grader and 13/13 on manual review; both misses were exact-phrase false negatives. A single-cycle score is a snapshot, not a stable guarantee.
- Practice comparison: 4 cases, one run per condition. The kit changed a deterministic outcome only on the newsletter format case (bare failed required `##` sections); the other three cases passed without the kit. With-kit cost roughly 3x to 14x more because the prompt is larger.
- The four format-pack formats and Chinese output are now covered in practice: all four format-pack cases and `practice-zh-article` passed the Cycle 4 practice run. Official coverage still excludes them.
- Cycle 3 addressed earlier exposure (practice 23/23, official 11/13 grader, 12/13 manual review). Cycle 4 addressed it again: all 13 Cycle 3 official cases moved to practice, 13 fresh official cases were re-frozen and run once (practice 40/41 first pass, 41/41 after a practice alias; official 11/13 grader, 13/13 manual review). The two Cycle 4 official misses were `test-id-caption-facebook-bazar` ("Tiket masuk gratis" versus required `tidak membayar tiket`) and `test-id-policy-brief-museum` ("belum dihitung" versus required `belum menghitung`).
- Coverage audit correction: earlier README text said the 13-case official set covered all 12 core formats and 11 channels, but that set actually covered 10 core formats and 9 channels. Cycle 5 moved all 13 exposed Cycle 4 official cases to practice and expanded the official set to 14 fresh cases that genuinely cover all 12 core formats and all 11 channels. `tests/evals.test.mjs` now asserts both official format and channel coverage. Cycle 5 ran clean: practice 54/54, official 14/14; six passing official outputs had advisory `not-just-x` findings outside their case rules.
- Cycle 6 moved all 14 Cycle 5 official cases to practice as `practice-cycle5-*` (68 practice cases total), wrote 14 fresh official cases with the same full coverage, and re-froze the lock on vendor `50c450c`. Practice first pass was 65/68; all three failures passed targeted retests after practice prompt clarifications. Official ran once: 12/14 passed; both failures were genuine (missing record-count limit in a script and an `id-tail-clause` in a policy brief). Two passing official outputs had advisory findings.
- Cycle 7 moved all 14 Cycle 6 official cases to practice as `practice-cycle6-*` (82 practice cases total), wrote 14 fresh official cases with the same full coverage, and re-froze the lock on vendor `1eb3ae9`. Practice first pass was 80/82; two moved-practice paraphrase misses were handled with practice aliases and the same outputs regrade to 82/82. Official ran once: 12/14 grader passes, 14/14 on manual review; the two misses were confirmed grader bugs (a crate-rental service paraphrase failed exact wording, and the spelling checker treated Indonesian `teh` as `the`). The spelling false positive was fixed generically in `tools/spelling.mjs` with tests. Two passing official outputs had advisory findings.
- Cycle 8 moved all 14 Cycle 7 official cases to practice as `practice-cycle7-*` (96 practice cases total), wrote 14 fresh official cases with the same full coverage, and re-froze the lock on vendor `5a6443b`. Practice first pass was 90/96 after one retried broken call; four wording aliases regrade 94/96, and two prompt-clarification retests passed. Official ran once: 12/14 grader passes, 14/14 on manual review; both misses were confirmed exact-phrase false negatives (`were not surveyed` vs `did not survey`; `belum ada`/`belum menghitung` vs `belum mengukur`). Three passing official outputs had advisory findings. Cycle 8 raw outputs are now exposed, so Cycle 9 must rotate all 14 cases.
- Required-fact normalization now expands common English contractions, normalizes hyphens and ampersands, ignores whitespace adjacent to Han characters, ignores English auxiliary verbs while stemming common `-ed`/`-ing` inflections (`did not survey` accepts `were not surveyed`), and stems common Indonesian suffixes and active/passive prefixes such as `menghitung` and `dihitung`, all with unit tests. The case authoring test requires every required fact to have at least one wording present in its input. Synonym-level paraphrases such as "tiket masuk gratis" versus `tidak membayar tiket` or `belum mengukur` versus `belum menghitung` still need prepared accepted-wording aliases; do not patch locked official cases after seeing outputs.

Proposals:

1. Rotate all 14 exposed Cycle 8 official cases to practice and write fresh replacements before any Cycle 9 official claim.
2. Add synonym/qualifier equivalence support or prepare explicit accepted-wording aliases before freezing each official case; English active/passive inflection, contractions, hyphen, Han spacing, and Indonesian affix normalization are now covered by tests.
3. Run a small multi-run practice comparison (for example 3 runs, 2-3 models) when resources allow; publish cost, variance, and negative results.
4. Include one harder bare-vs-kit case where the format contract is not restated in the case prompt, so the comparison is less dependent on prompt wording.

### 2. Public repository metadata was stale (resolved during this audit)

- GitHub repository description previously said "across 12 formats and 11 channels" while the repository ships 16 formats (12 core plus 4 format-pack formats) and a Chinese workspace pack.
- Description and topics were updated on 30 December 2026 to the current 16-format scope, including Chinese, design lint, MCP, Figma, and GitHub Actions topics.

### 3. Install ergonomics trailed the largest peers (resolved during this audit)

- Leading skill repositories support one-command installs through `npx skills` and agent plugin marketplaces, and several ship browser demos or one-file local checks.
- Content Agent Kit already had `tools/install-skills.mjs`, a CLI, an Action, and MCP, but no documented skills-CLI install path.
- Verified `npx skills add farrashaykar/content-agent-kit --list` discovers both skills and an install with `--skill content-agent-kit --skill not-just-x --agent opencode --copy` copies both sibling skills and `skills-lock.json` into `.agents/skills`. README, README.id, and `docs/UPDATING.md` now document it as a skill-only install; CLI tools, templates, and the standalone updater remain in the clone or ClawHub package.

### 4. Main branch had no required checks (resolved during this audit)

- Workflows are pinned and least-privilege, but `main` previously had no branch protection or ruleset. Human pull requests could merge without green CI.
- Created the active `main-protection` ruleset on `refs/heads/main`: it blocks deletion and non-fast-forward updates, requires the four `tests` matrix checks `test (ubuntu-latest, 20)`, `test (ubuntu-latest, 22)`, `test (ubuntu-latest, 26)`, and `test (windows-latest, 24)` with `integration_id` 15368, and keeps an always bypass for the repository admin role so maintainers can still push directly.
- GitHub rejects the built-in GitHub Actions integration as a ruleset bypass actor on a personal repository (`HTTP 422: Actor GitHub Actions integration must be part of the ruleset source or owner organization`). The sync workflow was therefore changed: `test.yml` runs on every pull request including `automation/sync-not-just-x`, and `open-pr` opens the PR, approves the `action_required` `tests` run for the tested head commit, waits for the required checks, squash-merges pinned to the tested head commit, deletes the branch, and dispatches `tests` on merged `main`.
- Verified end to end with sync run `52589108710`: the preparation job passed, PR #5 was opened, its `action_required` test run was approved, all four matrix checks passed, PR #5 merged vendored `not-just-x` at `9c96772`, and `tests` was dispatched on the merged commit. Automatic approval via `actions: write` was then verified without any manual action in sync run `52675399027`: PR #6 opened, its `action_required` test run was approved by the workflow, all four matrix checks passed, and PR #6 merged vendored `not-just-x` at `bc345db`. The first sync attempt (`52588103323`) correctly refused to merge when one upstream performance test failed on a rerun-flaky threshold.

### 5. Docs site was generated locally but not deployed (resolved during this audit)

- `tools/docs-site.mjs` builds a script-free static site with internal link rewriting and safe output handling, but previously had no Pages workflow.
- Added `.github/workflows/pages.yml` with pinned full-SHA Actions, `contents: read`, `pages: write`, and `id-token: write`. Enabled repository Pages with `build_type: workflow`, deployed successfully from `main` (run `52583923599`), and verified [farrashaykar.github.io/content-agent-kit](https://farrashaykar.github.io/content-agent-kit/) returns the generated documentation home. The Markdown files remain the source of truth.

### 6. Peer comparison needs a refresh habit (low risk)

- `docs/PEERS.md` is dated 29 December 2026 and star counts change. README avoids stars and uses scope comparison only, which is safer.
- No automated peer metric refresh exists; this is acceptable for a small project but needs a reminder before release notes or public comparisons.

Proposal: add a quarterly (or release-triggered) checklist item to re-check peer links, licenses, and scope; never add a quality claim without a reproducible benchmark.

### 7. Vendor sync can lag or be delayed (low risk)

- The schedule runs every 6 hours, but GitHub may delay or drop scheduled runs. A manual dispatch and the read-only prepare job are the safe recovery path.
- Upstream `not-just-x` was ahead of the vendored manifest at audit time; the sync workflow is the intended path and should not be edited locally.

Proposal: keep the scheduled sync plus manual dispatch; add a short maintainer note to run `gh workflow run sync-not-just-x.yml --ref main` before a release when upstream has moved.

### 8. Test suite runtime grows with browser checks (low risk)

- Browser-backed design, render, template, and timeline tests are valuable and skip when no browser exists, but they make the CI matrix slower.
- Current tests are deterministic and zero-dependency. Keep them in CI; if runtime becomes painful, split static and browser jobs rather than deleting checks.

### 9. GitHub Action Marketplace metadata was invalid (resolved during follow-up audit)

- `action.yml` described the action in 131 characters, over the 125-character GitHub Marketplace limit, and used `branding.color: teal`, which is not an allowed Marketplace branding color.
- Fixed the description to 121 characters and set the branding color to `blue`. `tests/action.test.mjs` now enforces the name and description limits, a valid Feather icon name, and the allowed branding colors.
- Repository docs do not claim a GitHub Marketplace listing. `docs/ACTION.md` and both READMEs state that listing requires a maintainer to create a release in the GitHub web UI and tick the Marketplace checkbox; the listing is not real until that release is published and the page is live.

## Prioritized proposals

| Priority | Proposal | Why | Effort |
|---|---|---|---|
| P0 | Start Cycle 4 with unexposed replacement cases before any new official claim | Completed: practice 40/41 first pass (41/41 after alias), official 11/13 (13/13 manual review) | Done |
| P0 | Run Cycle 5 with an unexposed 14-case official set covering all 12 core formats and 11 channels | Completed: practice 54/54, official 14/14; six passing outputs had advisory findings | Done |
| P0 | Run Cycle 6 with 14 unexposed replacement cases covering all 12 core formats and 11 channels | Completed: practice 65/68 first pass, three target retests pass after practice prompt clarifications; official 12/14 (both genuine failures) | Done |
| P0 | Run Cycle 7 with 14 unexposed replacement cases before any new official claim | Completed: practice 80/82 first pass (82/82 after practice aliases); official 12/14 raw, 14/14 manual review; spelling false positive fixed | Done |
| P0 | Run Cycle 8 with 14 unexposed replacement cases before any new official claim | Completed: practice 90/96 first pass (94/96 aliases + 2 prompt retests); official 12/14 raw, 14/14 manual review | Done |
| P0 | Start Cycle 9 with 14 unexposed replacement cases before any new official claim | Cycle 8 official outputs are now published, so that set is no longer held out | Medium |
| P0 | Update GitHub description/topics to 16 formats and current adapter list | Completed during this audit | Done |
| P1 | Add `npx skills`-style install documentation or packaging | Skills CLI route verified and documented; skill-only scope is explicit | Done |
| P1 | Add branch/ruleset protection with automation pass-through | Ruleset active; PR #5 merged at `9c96772`; run `52675399027` auto-approved PR #6's checks and merged `bc345db` with no manual step | Done |
| P1 | Deploy `docs/_site` with a pinned Pages workflow | Live at farrashaykar.github.io/content-agent-kit; run `52583923599` succeeded | Done |
| P2 | Add format-pack and Chinese practice cases, then evaluate | Five practice cases added; all five passed in the Cycle 4 practice run after a wording alias fix | Done |
| P2 | Run multi-run, multi-model practice comparisons | Turns one-run examples into evidence | Open |
| P2 | Add a release checklist reminder to refresh peer metrics and sync upstream | Added to `CONTRIBUTING.md` and `docs/UPDATING.md` | Done |

## Done during this audit

- Added peer comparison to README/README.id and full market research in [`PEERS.md`](PEERS.md).
- Added `evals/compare.mjs` with practice-only dry-run, resume, retry-once, and paired grading.
- Published an illustrative with-kit/without-kit run for four practice cases in [`examples/comparison/`](../examples/comparison/README.md) and [`evals/RESULTS.md`](../evals/RESULTS.md), including the case where the bare prompt failed format sections and the cases where it passed.
- Reconciled docs, channel tables, banners, roadmap, and tests with 16 format contracts, the Chinese language pack, and release `v0.1.0`.
- Ran Cycle 3: moved all 13 exposed Cycle 2 official cases to practice, wrote 13 fresh official cases, re-froze the lock, passed practice 23/23, and ran the official set once (grader 11/13; 12/13 after manual review of the exact-phrase false negative).
- Updated GitHub repository description and topics to the current 16-format scope.
- Added README/README.id FAQ and recorded the with-kit/without-kit practice comparison.
- Expanded practice coverage to 28 cases, ran the expanded check (26/28 first pass, two grader equivalences fixed, 28/28 regraded), and added contraction, hyphen, ampersand, and Han-spacing normalization with tests.
- Verified and documented the Skills CLI install route; added and deployed the pinned Pages workflow; enabled the `main-protection` ruleset; updated the sync workflow to approve its automation PR test run, wait for required checks, merge, and dispatch `tests` on `main`; merged sync PR #5 to vendored `not-just-x` `9c96772`.
- Ran Cycle 4: rotated all 13 exposed Cycle 3 official cases to practice (41 practice cases total), wrote and froze 13 fresh official cases, ran practice first (40/41 first pass; 41/41 after a practice wording alias), and ran official once (11/13 grader; 13/13 manual review, both misses exact-phrase false negatives).
- Ran Cycle 5: rotated all 13 Cycle 4 official cases to practice (54 practice cases total), expanded the official set to 14 fresh cases covering all 12 core formats and all 11 channels, re-froze the lock, and added coverage assertions. Practice: 54/54. Official: 14/14. Six passing official outputs had advisory findings; raw runs are `evals/runs/2026-12-30-practice-cycle5.json` and `evals/runs/2026-12-30-test-cycle5.json`.
- Ran Cycle 6: rotated all 14 Cycle 5 official cases to practice (68 practice cases total), wrote 14 fresh official cases with full core format and channel coverage, re-froze the lock on vendor `50c450c`. Practice first pass: 65/68; three targeted retests passed after practice prompt clarifications. Official: 12/14; both failures genuine (missing record limit and forbidden `id-tail-clause`). Raw runs: `evals/runs/2026-12-30-practice-cycle6.json` and `evals/runs/2026-12-30-test-cycle6.json`.
- Ran Cycle 7: rotated all 14 Cycle 6 official cases to practice (82 practice cases total), wrote 14 fresh official cases with full core format and channel coverage, re-froze the lock on vendor `1eb3ae9`. Practice first pass: 80/82; two moved-practice paraphrase aliases make the same outputs regrade to 82/82. Official: 12/14 raw, 14/14 manual review; both raw misses were grader false negatives (crate-rental paraphrase and `teh` spelling false positive), and the spelling checker was fixed generically. Raw runs: `evals/runs/2026-12-30-practice-cycle7.json` and `evals/runs/2026-12-30-test-cycle7.json`.
- Ran Cycle 8: rotated all 14 Cycle 7 official cases to practice (96 practice cases total), wrote 14 fresh official cases with full core format and channel coverage, re-froze the lock on vendor `5a6443b`. Practice first pass: 90/96 after one retried broken call; four practice aliases regrade to 94/96 and two prompt-clarification retests pass. Official: 12/14 raw, 14/14 manual review; both raw misses were exact-phrase false negatives. Raw runs: `evals/runs/2026-12-30-practice-cycle8.json` and `evals/runs/2026-12-30-test-cycle8.json`.

## Follow-up audit (31 December 2026)

- Fixed `action.yml` Marketplace metadata (description under the 125-character limit, valid `blue` branding color) and added metadata-limit tests.
- Added honest Marketplace listing wording to `docs/ACTION.md`, `README.md`, `README.id.md`, and `CONTRIBUTING.md`; no Marketplace listing is claimed.
- Fixed the stale `tools/link.mjs` command in `.github/ISSUE_TEMPLATE/bug_report.yml`.
- Scoped `.github/workflows/pages.yml` permissions per job (`build`: `contents: read` and `pages: read`; `deploy`: `pages: write` and `id-token: write`) and disabled credential persistence in the `tests` checkout.
- Corrected stale documentation: `docs/id/README.md` practice and official counts plus phase status, `docs/ARCHITECTURE.md` baseline, legacy mapping, workflow, and network-path notes, `SECURITY.md` network and lint claims, `docs/MIGRATION.md` phase notes, `docs/ROADMAP.md` auto-merge history, `docs/SITE.md` Pages permissions, `CHANGELOG.md` vendor file count and auto-merge statement, and this snapshot.
- Hardened `tools/render.mjs` temporary browser-profile cleanup against Windows `EPERM`/`EBUSY`/`ENOTEMPTY` locks and widened its default headless browser timeout to 90 seconds to reduce parallel-test flakiness.
