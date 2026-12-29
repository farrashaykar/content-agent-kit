# GitHub Action for content checks

`action.yml` at the repository root is a composite GitHub Action that checks changed Markdown content files in a pull request with the kit's format contract, spelling, blockers, gaps, and `not-just-x` findings. It runs locally on the runner with Node and makes no network calls of its own.

## Example workflow

```yaml
name: content check
on:
  pull_request:
    paths:
      - "content/**/*.md"

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v7
        with:
          node-version: 20
      - uses: farrashaykar/content-agent-kit@main
        with:
          format: article
          channel: blog
          paths: content/
          strict: "false"
```

Pin third-party actions in your own workflow to a full commit SHA when your policy requires it. The example uses version tags for readability.

## Inputs

| Input | Required | Meaning |
|---|---|---|
| `format` | yes | Format key such as `article`, `caption`, `landing-page`, or `support-reply` |
| `files` | no | Comma or newline separated files to check explicitly. When empty, the action checks changed Markdown files |
| `channel` | no | Channel key such as `blog`, `linkedin`, or `email` |
| `mode` | no | `not-just-x` mode; defaults to `content` |
| `strict` | no | `true` fails on any `not-just-x` finding or spelling finding |
| `paths` | no | Comma separated path prefixes used to filter changed Markdown files, such as `content/,posts/` |
| `base-sha`, `head-sha` | no | Override the git diff endpoints. Defaults to the pull request base and head SHAs |

The action needs `actions/checkout` first, and `fetch-depth: 0` is recommended so the base commit is available for `git diff`. If no Markdown file changed under the selected paths, the check succeeds with zero files checked. It only checks files that still exist and were added, copied, modified, or renamed.

## Local use

The same logic is available without GitHub:

```text
node tools/action.mjs --files examples/en/community-repair/final.md --format article --channel blog
node tools/action.mjs --format caption --files content/caption.md --strict --json
node tools/action.mjs --format article --paths content/ --base-sha origin/main --head-sha HEAD
```

Without `--files`, pass `--base-sha` and `--head-sha` or run in a pull request context so `git diff` can list changed Markdown files.

## Safety and limits

- The action does not download content, call external services, commit, comment on pull requests, or require write permissions. It reads files and exits with status 1 on failure.
- One invocation checks one format. If a pull request changes files in different formats, add separate steps with different `format` and `paths` values.
- The action checks shape and style, not factual accuracy. Keep `tools/kit.mjs validate` and human QA for source-ledger and claim checks.
- `tests/action.test.mjs` covers `action.yml` structure, explicit file checks, failure on format errors, changed-file detection in a temporary git repository, path filters, and environment-variable inputs.
