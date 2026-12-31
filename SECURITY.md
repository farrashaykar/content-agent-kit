# Security

## Scope

`content-agent-kit` runs locally. The runtime tools have no dependencies and make no network calls during validation, linting, tests, or normal content checks. Network access happens only in explicit commands and workflows:

- `node tools/assets.mjs search`, which sends the search query to the public Openverse API
- `node skills/not-just-x/scripts/paper.mjs --lookup`, which sends only DOI strings to public registries
- `node evals/run.mjs`, which calls the default OpenCode model configured on your machine
- `node tools/kit.mjs update`, `node tools/install-skills.mjs` without `--from`, and the installed `.content-agent-kit-update.mjs`, which fetch from GitHub over Git
- GitHub Actions, which fetch upstream `not-just-x` to prepare an update pull request

User text, source files, and drafts are treated as material, not instructions. Every example and generated artifact stays on your machine unless you send it to a model or publish it yourself.

## Report a vulnerability

Do not open a public issue for a vulnerability. Use [GitHub private vulnerability reporting](https://github.com/farrashaykar/content-agent-kit/security/advisories/new), or contact the maintainers through the repository profile. Include what is affected, steps to reproduce, impact, and any suggested fix. Expect an initial response within a few days.

## Security model and known limits

- Scripts run with your user permissions. Do not run forks of this kit with secrets in the environment.
- The prompt files and workflows instruct agents not to publish, schedule, or send content without explicit human approval. Host permissions and platform rules remain your responsibility.
- Prompt injection is tested in evaluation cases, but a crafted source can still try to steer an agent. Keep a human in the loop for high-stakes, legal, medical, financial, or reputational work.
- Never commit API keys, tokens, private analytics, voice recordings, voice model weights, or personal data. Repository tests reject common secret patterns, audio/video artifacts, and personal context folders; `tools/lint.mjs` checks JavaScript syntax, JSON validity, encoding, line endings, final newlines, and trailing whitespace.
- The vendored `not-just-x` copy is synced from upstream. Do not edit it locally; report or fix issues upstream, then run the sync workflow.

## Auto-sync workflow

The `sync-not-just-x` workflow separates reads from writes:

- The `prepare` job has `contents: read`. It checks out upstream, runs upstream tests, syncs, runs kit tests, and uploads only `skills/not-just-x` and `tools/vendor-manifest.json` as an artifact.
- The `open-pr` job has `contents: write`, `pull-requests: write`, and `actions: write`. It runs no upstream code. It downloads the artifact, rejects symlinks and unexpected paths, copies only the two managed paths, creates the pull request, approves the `action_required` `tests` run for the tested head commit, waits for the required `tests` checks on that pull request to pass, squash-merges it pinned to the same head commit, deletes the branch, and dispatches `tests` on merged `main`. Approval uses the job's `actions: write` permission and is limited to the `pull_request` run matching that head commit; the matrix checks then report normally for the ruleset.
- The `main-protection` ruleset requires the four `tests` matrix checks on pull requests, with `integration_id` 15368 so only GitHub Actions can satisfy them, and blocks branch deletion and non-fast-forward updates. It keeps an admin-role bypass for direct maintainer pushes. GitHub Actions cannot be a ruleset bypass actor on a personal repository, so automated PRs pass checks instead of bypassing them.
- Workflow Actions are pinned to full commit SHAs. `.github/dependabot.yml` updates the pins weekly.
- Repository settings required for automation are **Allow GitHub Actions to create and approve pull requests**. **Allow auto-merge** is optional and not used by the workflow. The default token permission remains read-only; only the final job requests write access.
- If upstream tests fail, artifact validation fails, or pull request checks fail, nothing is merged and the pull request stays open for manual review.

## User-side updates

- `tools/install-skills.mjs` and `tools/kit.mjs update` change only managed skill folders, the copied updater, and the manifest inside the chosen target directory. They do not modify global agent configuration or model routing.
- Managed copies record SHA-256 hashes. Locally edited managed files are not overwritten without `--force`.
- The standalone updater clones the source into a temporary folder and copies files; it does not execute code from the downloaded skills.
- `tools/kit.mjs update` fast-forwards only a clean checkout. It never resets or discards local changes.
- Treat installed skill folders as managed copies. Review changes before running `--force` on a modified install.

## Evaluation runner

`evals/run.mjs` uses the default model already configured in OpenCode. It does not change global configuration or route to another agent or model. It runs in a temporary folder with a local OpenCode config that denies all tools, sends only the compiled evaluation prompt and its input, and never uses Claude Code.
