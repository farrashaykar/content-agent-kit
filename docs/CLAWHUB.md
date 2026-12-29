# ClawHub standalone skill package

ClawHub installs one folder as one skill, so `skills/content-agent-kit/` alone is not enough: it refers to the vendored `not-just-x` engine, the CLI, and workspace templates that live elsewhere in the repository. `tools/build-clawhub.mjs` assembles a standalone package from the repository sources without duplicating tracked files.

## Build

```text
node tools/build-clawhub.mjs
```

Default output: `dist/clawhub/content-agent-kit/`. Use `--out <dir>` to write somewhere else.

The package contains:

- Root `SKILL.md`, `agents/`, `config/`, `prompts/`, `references/`, and `workflows/` copied from `skills/content-agent-kit/`.
- `skills/not-just-x/` (the vendored engine) plus a repo-layout copy under `skills/content-agent-kit/` and a small set of CLI files under `tools/`.
- `templates/`, `LICENSE`, and `docs/UPDATING.md`.

The build rewrites references in the root skill instructions from `../not-just-x/` to `skills/not-just-x/` and adjusts the update step so standalone installs know there is no Git remote to update. The repo-layout copy under `skills/content-agent-kit/` keeps its original relative paths because the bundled CLI runs from the package root.

## Publish

```text
clawhub publish dist/clawhub/content-agent-kit --slug content-agent-kit --name "content-agent-kit" \
  --version <version> --changelog "<summary>" \
  --source-repo https://github.com/farrashaykar/content-agent-kit \
  --source-commit <git-sha> --source-ref main --source-path skills/content-agent-kit
```

ClawHub assigns its platform skill license (`MIT-0`) to skill listings; the source repository remains MIT. After publishing, check the security audit page and wait for the scan before promoting the new version.

## Checks

`node --test tests/clawhub.test.mjs` verifies the bundle layout, rewritten references, standalone CLI `init`/`prompt`, and non-Git `update` behavior. Run `node tools/lint.mjs`, `node tools/links.mjs`, and the full test suite before publishing a new version.
