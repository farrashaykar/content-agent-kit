# Contributing to content-agent-kit

Thanks for improving the kit. Good contributions are small, testable, and honest about what they change.

## Ways to help

- **Report a format or QA gap.** Include the format, language, channel, input, actual output, and why it fails. Use the bug report issue template.
- **Report a false positive.** Use the false positive issue template with the exact sentence, context, and rule or check name.
- **Improve a reference, template, or prompt.** Keep English instructions canonical and update Indonesian README, `docs/id/`, examples, or templates when behavior changes.
- **Propose a linter rule or format.** Give one valid example, one invalid example, the language, and the format. Hard checks belong in `skills/content-agent-kit/config/formats.json` plus tests.
- **Add an evaluation case.** Practice cases may be used for tuning. Official test cases are frozen; see the policy below.
- **Improve the vendored `not-just-x` engine.** Send anti-slop, humanizer, fact-guard, and voice fixes upstream to [farrashaykar/not-just-x](https://github.com/farrashaykar/not-just-x). This repository syncs them automatically.

## Before you open a pull request

1. Run `npm run lint` or `node tools/lint.mjs`. Syntax, JSON, encoding, newline, and whitespace checks must pass.
2. Run `npm test` or `node --test tests/*.test.mjs`. All tests must pass.
3. Run `node tools/links.mjs`. All local links, encoding, switchers, and README style checks must pass.
4. If you changed visuals or `docs/assets/demo.txt`, run `npm run visuals` and commit the regenerated SVGs.
5. If you changed templates, prompts, formats, channels, or examples, run `node tools/kit.mjs validate <workspace>` on every example workspace.
6. If you changed skill installation, updates, or workflow permissions, run `node tools/kit.mjs update --check` and read `docs/UPDATING.md`.
7. Keep commit messages short and specific: what changed and why.

## Skill structure

The core skill is self-contained under `skills/content-agent-kit/`. Its agents, workflows, prompts, references, and format/channel config live inside that folder, and paths inside the skill are relative to the skill folder. Put new agent, workflow, prompt, reference, or config files inside the skill and update `skills/content-agent-kit/SKILL.md` plus the tests. Do not recreate root-level `agents/`, `workflows/`, `prompts/`, or `config/` directories.

`tools/kit.mjs` and `tools/lib/formats.mjs` read prompts and config from the skill folder. When a path changes, update code, tests, README, AGENTS.md, and docs together. `tests/repo.test.mjs` guards the expected root layout.

## Vendored `not-just-x`

Do not edit files under `skills/not-just-x/` by hand. That folder is a byte-for-byte copy of `skills/not-just-x/` from upstream plus its `LICENSE`.

- Local refresh from a sibling checkout: `npm run sync:skill`
- Verify the manifest and local copy: `npm run sync:check`
- CI refresh: the `sync-not-just-x` workflow runs every 6 hours at 23 minutes past the hour and on manual dispatch. Its read-only `prepare` job runs upstream tests, syncs, tests the kit, and uploads only `skills/not-just-x` and `tools/vendor-manifest.json`. Its `open-pr` job has write access, rejects symlinks and unexpected paths, commits those two paths, opens a PR, approves the `action_required` `tests` run for the tested head commit, waits for those checks, squash-merges the PR pinned to the tested head commit, deletes the branch, and dispatches the `tests` workflow on merged `main`.
- The `main-protection` ruleset requires the four `tests` matrix checks on pull requests, blocks branch deletion and non-fast-forward updates, and keeps an admin-role bypass for direct maintainer pushes. GitHub Actions cannot be a ruleset bypass actor on a personal repository, so automation PRs pass the same required checks.
- If upstream content is unchanged, a sync keeps the previous date and creates no diff. If upstream tests or pull request checks fail, nothing merges and the PR stays open.
- Actions are pinned to full commit SHAs. Dependabot updates them weekly; do not replace pins with floating tags.
- Required repository settings are **Allow GitHub Actions to create and approve pull requests**. The default workflow token stays read-only; only the final job asks for write permissions. **Allow auto-merge** is optional and not used by the workflow.
- Upstream changes that add rules, references, scripts, or license files are copied automatically. Local kit logic must call the upstream scripts and exports instead of reimplementing their rules.

## User updates

Repository automation keeps `main` current. User-facing updates go through `tools/install-skills.mjs`, `tools/kit.mjs update`, and the installed `.content-agent-kit-update.mjs`. Changes to these scripts need tests in `tests/update.test.mjs` and documentation updates in `docs/UPDATING.md` and the READMEs. Never make update commands modify global agent configuration or overwrite locally edited managed files without `--force`.

## Practice and official test sets

`evals/cases/practice/` is for writing and tuning prompts. `evals/cases/test/` is the official held-out set.

- Never inspect or tune prompts, templates, or grading rules against the official test set.
- If a test case is exposed during tuning, move it to practice, write a replacement, and re-freeze with `node evals/freeze.mjs`.
- `tests/evals.test.mjs` verifies that `evals/test-lock.json` matches every test case. Any intentional change to the test set must update the lock and explain why in the pull request.
- Practice and test cases must use fictional or clearly licensed material with no personal data or real private sources.
- Model-backed baseline results are recorded honestly in `evals/RESULTS.md` and the raw JSON under `evals/runs/`. Failures are reported, not hidden. Do not tune prompts, templates, or rules against official test results.

## Data and privacy

- Examples, evaluation cases, and templates must use fictional people, organizations, or clearly licensed public material.
- Use reserved domains such as `.example` for fictional links and emails.
- Never commit real voice recordings, voice model weights, analytics exports, private client content, personal context files, API keys, or tokens.
- Automated tests reject common secret patterns, audio/video artifacts, and personal context folders.

## Linter and format rules

- Hard checks must be deterministic, explainable, and conservative enough for careful writers.
- Do not flag a single em dash, passive voice, formal register, or second-language English as a defect. `not-just-x` owns anti-slop judgments.
- Every format has an English and Indonesian template with matching headings.
- Update `docs/FORMATS.md` when a limit or required section changes.

## Language policy

The project uses **English canonical instructions plus a complete Indonesian layer**:

- `AGENTS.md`, skills, references, prompts, agent roles, code comments, and deep technical docs are written in English.
- `README.id.md`, `docs/id/README.md`, Indonesian templates, Indonesian examples, Indonesian editorial guidance, and the evaluation notes in Indonesian are written directly in Indonesian, not translated sentence by sentence.
- Every README must keep the language switcher links to every other root README. `docs/README.md` and `docs/id/README.md` link to each other.
- When behavior, commands, formats, or channels change, update the English docs and the Indonesian guide or README tables that describe them.

## Commits and releases

- Keep pull requests focused. Explain test-set changes and user-update changes clearly.
- Commits are short and specific: what changed and why.
- Releases and tags are created by maintainers only after checks and the changelog are ready. Merging a pull request does not create a release. If publishing the GitHub Action to Marketplace, tick the Marketplace checkbox in the GitHub release UI and verify the listing page before claiming it; otherwise describe the action as usable by repository reference only.
- Before a release, run `gh workflow run sync-not-just-x.yml --ref main` and confirm the vendored `not-just-x` manifest matches upstream. Refresh the dated metrics, links, licenses, and scope statements in `docs/PEERS.md` and `README.md`; do not reuse an exposed official evaluation set for a new official claim. Check that CI and the `pages` workflow are green on `main`, update `CHANGELOG.md` and any version references, and have a maintainer create the tag and release explicitly.

## Licensing

By contributing you agree your changes are released under the MIT license. Third-party material must keep its license and attribution in `CREDITS.md` or the relevant license file.
