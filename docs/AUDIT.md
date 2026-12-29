# Repository audit and proposals

Audit date: 29 December 2026. Scope: public repository structure, documentation accuracy, evaluation evidence, automation, security boundaries, and market position. This is a self-audit, not an independent security assessment.

## Snapshot

- Latest verified CI run at audit time: `tests` success on Linux (Node 20, 22, 26) and Windows (Node 24).
- Public release/tag: `v0.1.0` exists; package version is `0.1.0`.
- Core surface: 16 format contracts (12 core plus 4 format-pack formats), 11 channel profiles, English and Indonesian core, Chinese workspace language pack, zero runtime dependencies.
- Evaluation surface: 10 practice cases, 13 frozen official cases with lock, deterministic grader, two published baselines, raw runs, and an illustrative with-kit/without-kit practice comparison.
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
- The four format-pack formats and Chinese output are not covered by evaluation cases.
- The Cycle 2 raw run includes full outputs for all 13 official cases, so those cases are now exposed for future tuning even though the lock still protects accidental edits. The policy in `evals/RESULTS.md` already says the next cycle should replace exposed cases and make excluded-phrase checks negation-aware; keep that policy.

Proposals:

1. Before the next official benchmark, move current exposed official cases into practice, write fresh official replacements, and create a new held-out cycle.
2. Add practice cases for the four format-pack formats and at least one Chinese workspace output before adding them to any official set.
3. Run a small multi-run practice comparison (for example 3 runs, 2-3 models) when resources allow; publish cost, variance, and negative results.
4. Include one harder bare-vs-kit case where the format contract is not restated in the case prompt, so the comparison is less dependent on prompt wording.

### 2. Public repository metadata is stale (low risk, easy fix)

- GitHub repository description still says "across 12 formats and 11 channels" while the repository now ships 16 formats (12 core plus 4 format-pack formats) and a Chinese workspace pack.
- Topics do not mention Chinese, design lint, MCP, or GitHub Action.

Proposal: update the GitHub description and topics to match the current README; keep the release notes checked against the changelog.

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
| P0 | Start a fresh official evaluation cycle with unexposed replacement cases before any new official claim | Current official outputs are published, so the set is no longer held out | Medium |
| P0 | Update GitHub description/topics to 16 formats and current adapter list | Public metadata is inconsistent with README | Small |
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
