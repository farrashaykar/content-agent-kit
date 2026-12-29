# Repository audit and proposals

Audit date: 29 December 2026. Scope: public repository structure, documentation accuracy, evaluation evidence, automation, security boundaries, and market position. This is a self-audit, not an independent security assessment.

## Snapshot

- Latest verified CI run at audit time: `tests` success on Linux (Node 20, 22, 26) and Windows (Node 24).
- Public release/tag: `v0.1.0` exists; package version is `0.1.0`.
- Core surface: 16 format contracts (12 core plus 4 format-pack formats), 11 channel profiles, English and Indonesian core, Chinese workspace language pack, zero runtime dependencies.
- Evaluation surface: 28 practice cases (including all four format-pack formats and one Chinese article), 13 fresh Cycle 3 frozen official cases with lock, deterministic grader, three published baseline cycles, raw runs, and an illustrative with-kit/without-kit practice comparison. Cycle 3 passed practice 23/23 and official 11/13 (12/13 after manual review).
- Vendored upstream `not-just-x`: manifest commit `513e978`; upstream main was `9bfe59a` at audit time and sync runs every 6 hours when GitHub delivers the schedule.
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

- Official baseline: one model (`vercel/deepseek/deepseek-v4.1-flash-1214`), one run per case, one day. A 13/13 result is a snapshot, not a stable guarantee.
- Practice comparison: 4 cases, one run per condition. The kit changed a deterministic outcome only on the newsletter format case (bare failed required `##` sections); the other three cases passed without the kit. With-kit cost roughly 3x to 14x more because the prompt is larger.
- The four format-pack formats and Chinese output were not covered by evaluation cases. Practice now has one case for each format-pack format and `practice-zh-article`; official coverage still excludes them.
- Cycle 3 addressed earlier exposure: all 13 Cycle 2 official cases moved to practice and 13 fresh official cases were written, re-frozen, and run once (practice 23/23, official 11/13; 12/13 after manual review). Two findings remain for the next cycle: a genuine missing organization name in `test-en-caption-threads-soup`, and an exact-phrase grader false negative in `test-en-report-ferry` (`24 lockers` did not match required `24 secure bike lockers`). Cycle 3 outputs are now exposed too, so Cycle 4 must rotate the set again.
- Required-fact normalization now expands common English contractions and normalizes hyphens and ampersands, with unit tests. The case authoring test also requires every required-fact alternative to appear in its input. Dropped qualifiers such as `24 lockers` versus `24 secure bike lockers` still need explicit accepted wording aliases or a smarter matcher; do not patch official cases after seeing outputs.

Proposals:

1. Start Cycle 4 before the next official claim: move the 13 exposed Cycle 3 official cases to practice and write fresh replacements.
2. Add explicit accepted-wording aliases or generic phrase matching for qualifiers where equivalent wording is legitimate, and keep contractions/hyphen normalization covered by tests.
3. Run a practice baseline that includes the five new format-pack and Chinese practice cases before adding them to any official set.
4. Run a small multi-run practice comparison (for example 3 runs, 2-3 models) when resources allow; publish cost, variance, and negative results.
5. Include one harder bare-vs-kit case where the format contract is not restated in the case prompt, so the comparison is less dependent on prompt wording.

### 2. Public repository metadata was stale (resolved during this audit)

- GitHub repository description previously said "across 12 formats and 11 channels" while the repository ships 16 formats (12 core plus 4 format-pack formats) and a Chinese workspace pack.
- Description and topics were updated on 30 December 2026 to the current 16-format scope, including Chinese, design lint, MCP, Figma, and GitHub Actions topics.

### 3. Install ergonomics trail the largest peers (medium adoption risk)

- Leading skill repositories support one-command installs through `npx skills` and agent plugin marketplaces, and several ship browser demos or one-file local checks.
- Content Agent Kit has `tools/install-skills.mjs`, a CLI, an Action, and MCP, but no registry/skills-CLI install path is documented or tested.

Proposal: document and test an `npx skills` or skills.sh-compatible install route, or add a small install guide that copies `skills/content-agent-kit` and `skills/not-just-x` into common host folders. Keep it optional and zero-config.

### 4. Main branch has no required checks (medium security/process risk)

- Workflows are pinned and least-privilege, but `main` has no branch protection or ruleset. Human pull requests can merge without green CI.
- Auto-sync deliberately falls back to direct merge because auto-merge requires branch protection; keep that path working.

Proposal: add a ruleset that requires the `tests` workflow for human pull requests while allowing the automation actor to bypass or dispatch tests on the merge commit. Verify the sync workflow after enabling it.

### 5. Docs site is generated locally but not deployed (low risk)

- `tools/docs-site.mjs` builds a script-free static site with internal link rewriting and safe output handling, but there is no Pages workflow.

Proposal: add an optional GitHub Pages workflow pinned to full SHAs, building `docs/_site` on `main` and uploading the artifact. Keep the Markdown files as source of truth.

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

## Prioritized proposals

| Priority | Proposal | Why | Effort |
|---|---|---|---|
| P0 | Start Cycle 4 with unexposed replacement cases before any new official claim | Cycle 3 official outputs are now published, so that set is no longer held out | Medium |
| P0 | Update GitHub description/topics to 16 formats and current adapter list | Completed during this audit | Done |
| P1 | Add `npx skills`-style install documentation or packaging | Peer benchmark shows install friction matters | Small |
| P1 | Add branch/ruleset protection with automation bypass | Protects `main` while keeping auto-sync working | Medium |
| P1 | Deploy `docs/_site` with a pinned Pages workflow | Makes the documentation site discoverable | Small |
| P2 | Add format-pack and Chinese practice cases, then evaluate | Coverage aligns with shipped features | Medium |
| P2 | Run multi-run, multi-model practice comparisons | Turns one-run examples into evidence | Medium |
| P2 | Add a release checklist reminder to refresh peer metrics and sync upstream | Keeps comparison and vendored engine current | Small |

## Done during this audit

- Added peer comparison to README/README.id and full market research in [`PEERS.md`](PEERS.md).
- Added `evals/compare.mjs` with practice-only dry-run, resume, retry-once, and paired grading.
- Published an illustrative with-kit/without-kit run for four practice cases in [`examples/comparison/`](../examples/comparison/README.md) and [`evals/RESULTS.md`](../evals/RESULTS.md), including the case where the bare prompt failed format sections and the cases where it passed.
- Reconciled docs, channel tables, banners, roadmap, and tests with 16 format contracts, the Chinese language pack, and release `v0.1.0`.
- Ran Cycle 3: moved all 13 exposed Cycle 2 official cases to practice, wrote 13 fresh official cases, re-froze the lock, passed practice 23/23, and ran the official set once (grader 11/13; 12/13 after manual review of the exact-phrase false negative).
- Updated GitHub repository description and topics to the current 16-format scope.
- Added README/README.id FAQ and recorded the with-kit/without-kit practice comparison.
