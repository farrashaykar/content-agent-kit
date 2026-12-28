# Keeping the kit and installed skills current

`content-agent-kit` has two update paths: the repository itself updates automatically on GitHub, and users update clones or installed skill copies with one command.

## What updates automatically

| What | How | Who does it |
|---|---|---|
| Vendored `not-just-x` skill | GitHub Actions `sync-not-just-x` runs daily at 02:23 UTC and on manual dispatch. It tests upstream in a read-only job, syncs the skill, tests the kit, uploads only `skills/not-just-x` and `tools/vendor-manifest.json`, then opens a PR in a write-only job and asks for auto-merge | Repository automation |
| Repository `main` | Auto-merge and squash merge are enabled. Every merged change runs the `tests` workflow on Linux and Windows | Repository automation |
| Your clone | `node tools/kit.mjs update` fetches `origin/main` and fast-forwards a clean checkout | You, your agent, or a scheduler |
| Installed skill copies | `node tools/kit.mjs update --install <skills-dir>` updates the clone and the managed copies. The installed `.content-agent-kit-update.mjs` updates them directly from GitHub without a clone | You, your agent, or a scheduler |

The required GitHub repository settings are:

- **Allow auto-merge** so the sync workflow can merge its tested pull request.
- **Allow GitHub Actions to create and approve pull requests** so the workflow token can open the PR. The workflow keeps the default token read-only; only the final write job receives `contents: write` and `pull-requests: write`.

## Use a clone

Check for updates without changing anything:

```text
node tools/kit.mjs update --check
```

Update a clean clone, and refresh any managed skill install at the same time:

```text
node tools/kit.mjs update
node tools/kit.mjs update --install .opencode/skills
node tools/kit.mjs update --install .opencode/skills --check
```

Rules for the git step:

- The clone must be on `main` tracking `origin`. A detached HEAD, diverged branch, or dirty working tree stops the update instead of risking local work. Commit or stash local changes first.
- `--check` exits 1 when commits or skill files are behind, so scripts and CI can use it.
- `--quiet` prints only the result line. `--json` returns structured data.
- The clone update uses `git fetch` and `git pull --ff-only`. It never resets or deletes local commits.

### Schedule it

Linux or macOS cron example, daily at 03:17:

```cron
17 3 * * * cd /path/to/content-agent-kit && node tools/kit.mjs update --quiet >> "$HOME/.content-agent-kit-update.log" 2>&1
```

Windows Task Scheduler: create a daily task whose action is `node` with arguments `tools\kit.mjs update --quiet` and start-in set to the clone folder.

An agent working in the clone can run the same command at the start of a session when the working tree is clean. `AGENTS.md` and the core skill include that instruction for clones and managed installs; agents skip it when offline or when the tree is dirty.

## Install or update skill copies in an agent host

From a clone, install the two skills into your agent's skills directory, for example `.opencode/skills`, `.claude/skills`, or `.agents/skills`:

```text
node tools/install-skills.mjs install --target .opencode/skills
```

The installer writes:

| Path | Contents |
|---|---|
| `<target>/content-agent-kit/` | Self-contained workflow skill: references, agents, workflows, prompts, config |
| `<target>/not-just-x/` | Vendored anti-slop skill and its license |
| `<target>/.content-agent-kit-update.mjs` | Standalone updater for this install |
| `<target>/.content-agent-kit-manifest.json` | Source commit, sync time, and SHA-256 of every managed file |

Update the copies later from the clone:

```text
node tools/install-skills.mjs update --target .opencode/skills
node tools/install-skills.mjs update --target .opencode/skills --check
```

Or update them without a clone, using the copied updater. It clones the latest `main` from GitHub into a temporary folder, then replaces the managed files:

```text
node .opencode/skills/.content-agent-kit-update.mjs
node .opencode/skills/.content-agent-kit-update.mjs --check
node .opencode/skills/.content-agent-kit-update.mjs --quiet
```

Schedule that command the same way as the clone update if you want zero-touch refresh of installed copies without a clone.

`--from <local-repo-or-url>` makes the installer and updater use another checkout or Git URL instead of GitHub main. This is useful offline, in forks, and in tests.

## Local edits and safety

- Installed managed files are replaced on update. If you changed a managed file inside `content-agent-kit/`, `not-just-x/`, or `.content-agent-kit-update.mjs`, update refuses and lists the files. Pass `--force` only when you mean to discard those edits.
- Unrelated skills in the same target directory are never touched.
- The installer and updater do not change global agent configuration, model routing, or shell profiles.
- Remote updates require `git` and network access to GitHub. `--from` with a local path works without network.
- The updater does not execute code from the downloaded skills. It clones or reads the source, copies the two managed skill folders, and records hashes.

## Upstream `not-just-x` changes

Do not edit `skills/not-just-x/` by hand. Upstream changes arrive through the repository workflow, then reach your clone or installed copy through the commands above. If upstream tests fail, the workflow stops and nothing merges.
