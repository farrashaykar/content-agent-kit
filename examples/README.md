# Examples

Two complete fictional campaigns show the full workspace contract in English and Indonesian. Every name, event, number, and source is invented for this repository and released under CC0-1.0 as example data. No real person or private workspace file is included.

| Workspace | Language | Primary output | Repurposed formats |
|---|---|---|---|
| [`en/community-repair`](en/community-repair/final.md) | English | Blog article | caption, thread, newsletter, email, script, carousel |
| [`id/balai-perbaikan`](id/balai-perbaikan/final.md) | Indonesian | Blog article | caption, thread, newsletter, email, script, carousel |

Both describe the same fictional Harbor Lane repair morning and contain the same numbers, translated and rewritten for each audience.

[`comparison/`](comparison/README.md) shows a paired practice run with and without Content Agent Kit's prompt: raw outputs, grader results, `not-just-x` scores, costs, and caveats. It is an illustrative comparison, not a benchmark.

## What each workspace contains

| File | What it shows |
|---|---|
| `content.json` | Machine-readable language, format, channel, register, and targets |
| `notes.md` | Raw fictional session notes |
| `brief.md` | Complete brief with all required sections |
| `sources.json` | One primary source and 12 traceable claims |
| `research.md` | Evidence grouped by claim, number definitions, limits, source check |
| `outline.md` | Structure mapped to claim ids |
| `draft.md` | A draft with all facts and several machine-shaped habits |
| `final.md` | A clean article that keeps every fact |
| `qa.md` | Independent QA report with a LULUS or PASS decision |
| `repurpose/*.md` | Six standalone outputs that pass their own format contracts |

## Check them yourself

```text
node tools/kit.mjs validate examples/en/community-repair
node tools/kit.mjs validate examples/id/balai-perbaikan
node tools/kit.mjs edit examples/en/community-repair/draft.md examples/en/community-repair/final.md --format article --mode content
node tools/kit.mjs edit examples/id/balai-perbaikan/draft.md examples/id/balai-perbaikan/final.md --format article --mode content
```

The edit commands show the `not-just-x` score drop to 0 and 0 changed facts. The terminal demo in the README is the real output of the English edit command.

## Using them as starting points

Copy one workspace, replace `notes.md`, `brief.md`, and `sources.json` with your own material, then run the pipeline. Do not reuse the fictional numbers in real content. The examples are test fixtures for the workflow, not templates for facts.
