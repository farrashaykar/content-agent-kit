<p align="center">
  <img src="docs/assets/banner.svg" alt="content-agent-kit: from brief to every channel, without the slop" width="100%">
</p>

<p align="center">
  <a href="https://github.com/farrashaykar/content-agent-kit/actions/workflows/test.yml"><img src="https://github.com/farrashaykar/content-agent-kit/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="package.json"><img src="https://img.shields.io/github/package-json/v/farrashaykar/content-agent-kit?label=version&color=0f172a" alt="package.json version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="License: MIT"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%E2%89%A520-339933.svg" alt="Node.js 20 or newer"></a>
  <img src="https://img.shields.io/badge/dependencies-0-blue.svg" alt="Zero dependencies">
  <img src="https://img.shields.io/badge/languages-EN%20%7C%20ID-7c3aed.svg" alt="English and Indonesian">
</p>

<p align="center">
  <a href="https://farrashaykar.github.io/content-agent-kit/"><img src="https://img.shields.io/badge/docs-site-0f172a.svg" alt="Documentation site"></a>
  <a href="https://clawhub.ai/farrashaykar/skills/content-agent-kit"><img src="https://img.shields.io/badge/ClawHub-listed-ff6a3d.svg" alt="ClawHub"></a>
  <a href="https://toolindex.org/tools/content-agent-kit/"><img src="https://toolindex.org/badges/content-agent-kit.svg" alt="Listed in ToolIndex" height="20" width="156"></a>
  <a href="https://skills.sh/farrashaykar/content-agent-kit"><img src="https://skills.sh/b/farrashaykar/content-agent-kit" alt="skills.sh installs" height="20"></a>
</p>

<p align="center">
  <strong>English</strong> &middot; <a href="README.id.md">Bahasa Indonesia</a>
</p>

# content-agent-kit

Content Agent Kit EN/ID is a content workflow kit for AI agents. It carries one idea from brief and research to outline, draft, humanizing, fact-check, QA, and repurposing across social, long-form, email, and business formats in English and Indonesian, with a Simplified Chinese workspace language pack.

It is an English and Indonesian playbook with an executable quality layer: one self-contained skill folder, a zero-dependency CLI, evidence and QA gates, and an evaluation harness.

The anti-slop, humanizer, voice, and fact-guard engine is the MIT-licensed [`not-just-x`](https://github.com/farrashaykar/not-just-x) skill, vendored without changes to its logic and kept current by an automated sync workflow. This kit adds the workflow, source ledger, format contracts, channel profiles, prompts, templates, examples, and evaluation harness around it.

## See it on a real edit

<img src="docs/assets/demo.svg" alt="Real terminal output of kit edit comparing draft.md and final.md: format article ok, spelling ok, slop score 98 to 0, words 330 to 419, no new patterns, facts 0 changed and 1 check, Result PASS." width="100%">

The output above is a real run on [`examples/en/community-repair`](examples/en/community-repair/final.md), captured in [`docs/assets/demo.txt`](docs/assets/demo.txt). The draft contains all the facts and several machine-shaped habits. The final keeps every fact and number, and `not-just-x` drops the score from 98 to 0. The same workspace exists in Indonesian at [`examples/id/balai-perbaikan`](examples/id/balai-perbaikan/final.md).

## What you get

| Stage | Agent | Output | Gate |
|---|---|---|---|
| Brief | `content-director` | `brief.md` | One audience, one core message, available evidence known |
| Research | `research-analyst` | `sources.json`, `research.md` | Every claim verified or user-provided, no unopened source cited |
| Outline | `outline-architect` | `outline.md` | Every section mapped to a claim id or first-hand note |
| Draft | `draft-writer` | `draft.md` | Format contract passes, gaps marked, no invented facts |
| Edit | `humanizer-editor` | `final.md` | `not-just-x` edit check passes, changed facts explained or undone |
| QA | `qa-editor` | `qa.md` | Independent decision: PASS, REVISE, or BLOCKED |
| Repurpose | `repurposer` | `repurpose/<format>.md` | Each piece stands alone and passes its own format check |

The kit also includes five workflow guides in [`skills/content-agent-kit/workflows/`](skills/content-agent-kit/workflows/full-pipeline.md), seven stage prompts in [`skills/content-agent-kit/prompts/01-brief.md`](skills/content-agent-kit/prompts/01-brief.md), seven agent roles in [`skills/content-agent-kit/agents/content-director.md`](skills/content-agent-kit/agents/content-director.md), and bilingual templates in [`templates/`](templates/en/brief.md).

## Formats

| Group | Formats | What the linter checks |
|---|---|---|
| Social | caption, thread, carousel | Character limits, part limits, hashtag cap, first-slide length, no Markdown headings in captions |
| Audio and video | script | Hook, body, and CTA sections, spoken word count, stage directions excluded |
| Long-form | article, newsletter | H1 and section structure, word range, subject and preview limits, required headings |
| Direct | email | Subject line, body word range, no Markdown headings |
| Business | report, pitch deck, one-pager, proposal, policy brief | Answer-first sections, slide count and word cap, risk and source sections, word ranges |
| Product and support | landing page, product page, documentation, support reply | Conversion sections, product and pricing sections, docs steps and limits, support answer and next step |

Every format has a machine-readable contract in [`skills/content-agent-kit/config/formats.json`](skills/content-agent-kit/config/formats.json), a guide in [`docs/FORMATS.md`](docs/FORMATS.md), and English and Indonesian templates. Hard checks live in [`tools/lib/formats.mjs`](tools/lib/formats.mjs) and are tested without a model.

## Channels

| Channel | Default format | Also supports |
|---|---|---|
| LinkedIn | caption | thread, carousel, article, report, pitch deck, script, landing page, product page |
| X | thread | caption |
| Threads | caption | thread |
| Instagram | caption | carousel, script |
| TikTok | script | caption |
| YouTube Shorts | script | caption |
| Facebook | caption | carousel, script |
| Blog and SEO | article | report, one-pager, policy brief, landing page, product page, docs, support reply |
| Newsletter | newsletter | article |
| Email | email | one-pager, support reply |
| Business documents | report | pitch deck, one-pager, proposal, policy brief, article, landing page, product page, docs, support reply |

Channel profiles live in [`skills/content-agent-kit/config/channels.json`](skills/content-agent-kit/config/channels.json) and [`docs/CHANNELS.md`](docs/CHANNELS.md). They carry limits, checklists, and traps such as first lines before "see more", standalone thread parts, alt text notes, and no engagement bait. Platform limits change, so verify them before publishing.

## How it compares

Open-source peers overlap with parts of this kit rather than the whole workflow. This is a scope comparison dated 29 December 2026, not a quality ranking. Snapshot metrics, evaluation-framework peers (promptfoo and Inspect AI), sources, and market notes are in [`docs/PEERS.md`](docs/PEERS.md).

| Project | Main focus | License | How Content Agent Kit differs |
|---|---|---|---|
| [blader/humanizer](https://github.com/blader/humanizer) | Agent skill that rewrites English prose to remove AI-writing patterns | MIT | Adds the workflow around the text: source ledger, 16 format contracts, 11 channel profiles, QA gates, CLI, and a practice/test evaluation harness. The anti-slop engine itself is vendored from `not-just-x`. |
| [conorbronsdon/avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing) | Audit and rewrite skill with a deterministic detector CLI, GitHub Action, and companion MCP | MIT | Focuses on de-AI-ing prose. Content Agent Kit connects anti-slop editing to brief, research, format contracts, fact-change checks, repurposing, and evaluation, with English, Indonesian, and a Chinese workspace pack. |
| [Aboudjem/humanizer-skill](https://github.com/Aboudjem/humanizer-skill) | 55-pattern skill with a score and fact-check CLI | MIT | A rewriting and scoring tool. Content Agent Kit is a multi-format production workspace with channel profiles, deterministic grading, frozen test cases, and published raw runs. |
| [danielmiessler/Fabric](https://github.com/danielmiessler/Fabric) | Crowdsourced prompt patterns and a Go CLI for general tasks | MIT | A broad prompt framework. Content Agent Kit ships content-specific contracts, evidence and QA gates, bilingual workspaces, and offline verification tools. |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | Large marketing skill library covering copywriting, CRO, SEO, and growth | MIT | Broader marketing advice. Content Agent Kit focuses on content production quality with machine-readable formats, deterministic lint, source checks, and evaluation. |

No head-to-head quality benchmark has been run against these projects. Star counts and peer scope change; re-check [`docs/PEERS.md`](docs/PEERS.md) before quoting the table.

## Quick start

No install step and no dependencies. You need Node 20 or newer for the tools, or you can use the Markdown references and templates with any agent.

```text
node tools/kit.mjs init ./my-campaign --lang en --format article --channel blog --title "My campaign"
```

Fill `brief.md` and `notes.md` in the workspace, then assemble each stage prompt:

```text
node tools/kit.mjs prompt brief --workspace ./my-campaign > brief-prompt.md
node tools/kit.mjs prompt research --workspace ./my-campaign > research-prompt.md
node tools/kit.mjs prompt outline --workspace ./my-campaign > outline-prompt.md
node tools/kit.mjs prompt draft --workspace ./my-campaign > draft-prompt.md
node tools/kit.mjs prompt edit --workspace ./my-campaign > edit-prompt.md
node tools/kit.mjs prompt qa --workspace ./my-campaign > qa-prompt.md
node tools/kit.mjs prompt repurpose --workspace ./my-campaign > repurpose-prompt.md
```

Paste a compiled prompt into your agent or let an agent with file tools run it. The prompt already contains the workspace files, format contract, channel profile, workflow rules, and the `not-just-x` skill. Check and validate as you go:

```text
node tools/kit.mjs lint article draft.md
node tools/kit.mjs edit draft.md final.md --format article --mode content
node tools/kit.mjs check final.md --format article --mode content
node tools/spelling.mjs final.md
node tools/kit.mjs validate ./my-campaign
```

To inspect the examples:

```text
node tools/kit.mjs validate examples/en/community-repair
node tools/kit.mjs validate examples/id/balai-perbaikan
```

## Language and format packs

The `zh` language pack adds Simplified Chinese workspace templates, brief headings, and a prompt label: `node tools/kit.mjs init ./kampanye --lang zh --format article --channel blog --title "社区维修日"`. Four extra formats extend the same linter, channels, and templates: landing page, product page, documentation (`docs`), and support reply. English and Indonesian format templates are included. Read [`docs/LANGUAGE_PACKS.md`](docs/LANGUAGE_PACKS.md) and [`docs/FORMAT_PACKS.md`](docs/FORMAT_PACKS.md).

For pull requests, root [`action.yml`](action.yml) is a composite GitHub Action that checks changed Markdown content files or explicit files with the same format and style checks. It needs no write permissions. The action metadata is ready for GitHub Marketplace, but a listing requires a maintainer to create a release in the GitHub web UI and tick the Marketplace checkbox; this repository does not claim a Marketplace listing until that page is live. Read [`docs/ACTION.md`](docs/ACTION.md).

## Visual export and design lint

When a campaign needs a PDF or a social image, `tools/render.mjs` exports HTML with a locally installed Chrome, Chromium, Edge, or Brave in headless mode. The same run checks the page for horizontal or vertical overflow, clipped text, low contrast, and touch targets under 44 pixels. `tools/design-lint.mjs` is a static design lint separate from `not-just-x`; it flags gradients, default font stacks, default card grids, oversized decoration, low contrast pairs, and small controls.

```text
node tools/render.mjs card.html --out card.png --width 1080 --height 1350
node tools/render.mjs page.html --out page.pdf
node tools/render.mjs card.html --check --json
node tools/design-lint.mjs page.html --strict
```

Both tools use no npm packages. Browser-backed tests skip when no browser is installed. Ready-to-edit English and Indonesian starting points for social covers, carousel slides, pitch slides, and reports live in [`templates/html/`](templates/html/README.md). Read [`docs/DESIGN.md`](docs/DESIGN.md) for checks, thresholds, options, and limits.

For an editable Figma handoff, `tools/figma.mjs` validates a JSON frame spec and generates a Plugin API script that creates named frames, text layers, and rectangles. Run the script through the official Figma MCP server with your own account; the CLI stores no credentials and makes no network calls.

```text
node tools/figma.mjs validate templates/figma/example-frames.json
node tools/figma.mjs build templates/figma/example-frames.json --out build-figma.js
```

Read [`docs/FIGMA.md`](docs/FIGMA.md) for the frame spec and MCP workflow.

## Licensed assets

`tools/assets.mjs` searches the public Openverse image catalog, applies a conservative license allowlist, and records chosen assets with source, author, license, URL, and date. The default allowlist is CC0, Public Domain Mark, and CC BY; CC BY-SA needs `--allow-share-alike`, while non-commercial, no-derivatives, and unknown licenses are rejected.

```text
node tools/assets.mjs search "community garden" --limit 5
node tools/assets.mjs search "community garden" --record assets.json --pick 1
node tools/assets.mjs verify assets.json
```

The search needs network access; manifest verification works offline. Read [`docs/ASSETS.md`](docs/ASSETS.md) for fields, license rules, and limits.

## Voiceover and subtitles

`tools/voice.mjs` checks neutral voiceover tags such as `[pause 0.5s]`, `[emphasis]`, `[spell]`, and `[lang id]`, then converts the script to generic SSML, Azure Speech SSML with a user-supplied voice, ElevenLabs break-tag text, or OpenAI plain text. No voice models, recordings, or credentials are bundled. `tools/subtitles.mjs` checks SRT and WebVTT captions for timing, line limits, and reading speed, and converts between the two formats.

```text
node tools/voice.mjs check templates/voiceover/example-script.md
node tools/voice.mjs convert templates/voiceover/example-script.md --engine ssml --out script.ssml.xml
node tools/subtitles.mjs check captions.srt --strict
node tools/subtitles.mjs convert captions.srt --to vtt --out captions.vtt
```

Read [`docs/VOICE.md`](docs/VOICE.md) and [`docs/SUBTITLES.md`](docs/SUBTITLES.md) for tags, engines, thresholds, and limits.

## Recording and video

`tools/recording.mjs` turns a neutral voiceover script into teleprompter text with a duration estimate and validates a voice project manifest for consent, external recording paths, and training settings. `tools/video.mjs` validates video scene plans, requires a credit for every asset used in a scene, and generates markdown or text credit sheets. The optional HTML timeline template in `templates/video/html-timeline/` provides deterministic 1280 x 720 scenes for HyperFrames or any HTML capture flow. No recordings, models, or video files are bundled.

```text
node tools/recording.mjs teleprompter templates/voiceover/example-script.md --wpm 145
node tools/recording.mjs check templates/voiceover/voice-project.json
node tools/video.mjs validate templates/video/video-plan.json
node tools/video.mjs credits templates/video/video-plan.json --out CREDITS.md
```

Read [`docs/RECORDING.md`](docs/RECORDING.md) and [`docs/VIDEO.md`](docs/VIDEO.md) for manifest fields, privacy rules, and limits.

## Publishing and analytics

`tools/publish.mjs` builds local draft payloads for Buffer, newsletter platforms, CMS, and YouTube without calling any platform. It never sends or schedules anything, and any scheduled post is blocked unless it carries explicit per-post human approval whose SHA-256 matches the exact content file. `tools/analytics.mjs` imports local aggregate analytics exports, rejects personal-data columns, reviews similar posts by platform and format, and marks small samples as clues. Bilingual performance review and channel policy checklist templates live under `templates/en/` and `templates/id/`.

```text
node tools/publish.mjs validate templates/publishing/publish-plan.json
node tools/publish.mjs draft templates/publishing/publish-plan.json --out drafts/
node tools/analytics.mjs import export.csv --out normalized.json
node tools/analytics.mjs review normalized.json --out review.md
```

Read [`docs/PUBLISHING.md`](docs/PUBLISHING.md) and [`docs/ANALYTICS.md`](docs/ANALYTICS.md) for plans, approval rules, clear-data rules, and limits.

## Bring your own agent

[`AGENTS.md`](AGENTS.md) is the portable entry point. It works in any agent that reads repository instructions, such as OpenCode, Claude Code, Codex, and Cursor. The core skill is self-contained under `skills/content-agent-kit/`: references, agents, workflows, prompts, and format config travel together. Install both skills into a project skills directory with:

```text
node tools/install-skills.mjs install --target .opencode/skills
```

Use `.claude/skills` or `.agents/skills` instead when your host expects that folder. You can also point the agent at `AGENTS.md` and `skills/` directly. The kit does not modify global agent configuration, does not add model or agent routing, and does not call Claude Code. Use the default model already configured in your host.

For a skill-only install through the Skills CLI:

```text
npx skills add farrashaykar/content-agent-kit --skill content-agent-kit --skill not-just-x --agent opencode --copy
```

Replace `opencode` with your host id, or omit the agent flag for interactive selection. This copies the two skill folders and their Markdown references and agents; the CLI, workspace templates, and standalone updater stay in a clone or the ClawHub package. Details are in [`docs/UPDATING.md`](docs/UPDATING.md).

An optional read-only MCP stdio server is available with `node tools/mcp.mjs`; add it to your host's MCP config yourself and read [`docs/MCP.md`](docs/MCP.md). The documentation site is live at [farrashaykar.github.io/content-agent-kit](https://farrashaykar.github.io/content-agent-kit/); preview it locally with `node tools/docs-site.mjs build` and read [`docs/SITE.md`](docs/SITE.md).

## Stay current

The repository keeps itself current, and users update clones or installed skill copies with one command.

| Action | Command or workflow |
|---|---|
| Repository updates its vendored `not-just-x` | GitHub Actions `sync-not-just-x`, every 6 hours and on manual dispatch; merges the tested snapshot through a PR automatically |
| Update a clean clone | `node tools/kit.mjs update` |
| Check a clone or an installed copy without changing it | `node tools/kit.mjs update --check` or `node tools/kit.mjs update --install <skills-dir> --check` |
| Update a clone and refresh installed skills | `node tools/kit.mjs update --install .opencode/skills` |
| Update installed skills without a clone | `node .opencode/skills/.content-agent-kit-update.mjs` |
| Maintainer refresh from a sibling upstream checkout | `npm run sync:skill` and `npm run sync:check` |

`skills/not-just-x/` is a vendored copy of upstream `skills/not-just-x/` plus its MIT license. [`tools/vendor-manifest.json`](tools/vendor-manifest.json) records the upstream commit, dirty flag, file count, tree hash, and SHA-256 of every file. The sync workflow runs upstream tests and kit checks in a read-only job, then a separate write job copies only `skills/not-just-x` and `tools/vendor-manifest.json` from an artifact, opens a PR, approves the `action_required` `tests` run on that automation PR so the required matrix checks report, waits for those checks, merges with squash, deletes the branch, and dispatches `tests` on merged `main`. The `main-protection` ruleset requires the four Linux and Windows test checks for pull requests and blocks branch deletion and force pushes; repository admins keep a bypass for direct maintainer pushes. GitHub Actions cannot be added as a ruleset bypass actor on a personal repository, so the automation PR passes the same required checks instead of bypassing them. Repository setting **Allow GitHub Actions to create and approve pull requests** is required to open the PR. **Allow auto-merge** is optional and not used by the workflow. Dependabot keeps pinned Actions current.

The installer writes a manifest with SHA-256 hashes and copies a standalone updater next to the skills. Local edits inside managed skill folders are not overwritten unless `--force` is passed. Do not edit `skills/not-just-x/` by hand in this repository; fixes belong upstream. Read [`docs/UPDATING.md`](docs/UPDATING.md) for scheduling, safety rules, and details.

## Evaluation

| Set | Purpose | Policy |
|---|---|---|
| [`evals/cases/practice`](evals/cases/practice) | 96 practice cases for tuning prompts and templates, covering all 16 formats plus a Chinese article | Tune freely |
| [`evals/cases/test`](evals/cases/test) | 14 held-out official cases covering all 12 core formats and all 11 channels | Frozen by SHA-256 in [`evals/test-lock.json`](evals/test-lock.json); never used for tuning |

The deterministic grader checks format contracts, required facts, excluded fabricated claims, forbidden patterns, forbidden `not-just-x` rules, language, spelling, blockers, gaps, and changed facts for edit tasks. Model-free tests cover the grader on fixtures. The optional runner calls the default model configured in OpenCode, never Claude Code:

```text
node evals/run.mjs --split practice --dry-run
node evals/run.mjs --split practice
node evals/run.mjs --split test --official
node evals/score.mjs practice-en-caption-edit evals/fixtures/practice-en-caption-edit.good.md
```

Practice results tune the kit. Test results are reported, never tuned against. In the current Cycle 8 baseline (30 December 2026) with the default OpenCode model (`vercel/deepseek/deepseek-v4.1-flash-1214`) and vendored `not-just-x` `5a6443b`, 90 of 96 practice cases passed the first pass after one retried broken call; all six misses were handled on practice with four wording aliases and two prompt clarifications, both confirmed by targeted retests. 12 of 14 fresh official cases passed the deterministic grader. Both official failures were confirmed exact-phrase false negatives (`were not surveyed` against `did not survey`, and `belum ada`/`belum menghitung` against `belum mengukur`), so 14 of 14 official outputs met requirements on manual review. Three passing official outputs had advisory `not-just-x` findings outside their case rules. Earlier cycles, raw runs, costs, failure analysis, and limits are documented in [`evals/RESULTS.md`](evals/RESULTS.md). Read it before changing cases or prompts, along with [`evals/README.md`](evals/README.md) and [`evals/rubric.md`](evals/rubric.md).

An illustrative practice comparison on 29 December 2026 ran the same model with and without the kit on four cases. With-kit passed 4 of 4 and bare passed 3 of 4: the newsletter case failed the required format sections without the kit, while the other three cases passed in both conditions. With-kit cost roughly 3x to 14x more because the prompt is larger. Raw outputs, grader details, and caveats are in [`examples/comparison/`](examples/comparison/README.md) and [`evals/RESULTS.md`](evals/RESULTS.md).

## Limits

| Limit | What it means |
|---|---|
| Phase 1 is the text core | Phase 2 adds HTML export, static design lint, licensed asset search with manifest verification, shared visual templates, and Figma handoff. Phase 3 adds voiceover tags, subtitle checks, teleprompter and training manifest interfaces, video plans and credits, and an HTML video timeline template. Phase 4 adds draft-only publishing payloads with an approval gate, clear-data analytics import, similar-post review, performance review templates, and channel policy checklists. Phase 5 adds a Chinese language pack, four format packs, a composite GitHub Action, an optional read-only MCP wrapper, and a static documentation site generator. The marketing reference library remains outside the public kit. |
| Format lint checks shape | A passing lint does not make a claim true or a piece good. QA and human review still matter. |
| Anti-slop scores are not authorship proof | People write with these habits too. Use findings as review questions, never to accuse a writer. |
| Platform limits change | Check current platform help before scheduling. |
| High-stakes content needs a human expert | Legal, medical, financial, safety, and reputational material needs qualified review. |
| No personal data in the public kit | Voice recordings, voice models, analytics, private context, and personal brand rules are not part of this repository. See [`docs/MIGRATION.md`](docs/MIGRATION.md). |

## FAQ

### Is Content Agent Kit an AI detector?

No. The `not-just-x` style score and findings are signals about writing habits, not proof of authorship. People write with these habits too. Use findings as review questions, never to accuse a writer or promise detector evasion.

### Do I need Claude Code or a specific agent?

No. The kit is Markdown, templates, and zero-dependency Node 20+ tools. Use any agent that can read files, or run the CLI directly. It does not modify global agent configuration, does not add model routing, and does not call Claude Code. The optional evaluation runner calls the default model already configured in OpenCode.

### Does it publish, schedule, or scrape accounts?

No. Publishing tools generate local draft payloads only. Scheduling is blocked without explicit per-post human approval whose SHA-256 matches the exact content. Analytics tools import local aggregate exports only and reject personal-data columns. Nothing logs in, scrapes, or sends without a separate human-approved integration.

### Which languages and formats are supported?

English and Indonesian are the core languages, with a Simplified Chinese workspace pack (`--lang zh`). There are 16 format contracts (12 core plus 4 format-pack formats), 11 channel profiles, and English/Indonesian templates for every format. See [`docs/LANGUAGE_PACKS.md`](docs/LANGUAGE_PACKS.md) and [`docs/FORMAT_PACKS.md`](docs/FORMAT_PACKS.md).

### How is it different from a standalone humanizer skill?

A humanizer skill edits prose. Content Agent Kit wraps the vendored `not-just-x` engine in a workflow: brief, source ledger, outline, drafting, format contracts, independent QA, repurposing, deterministic checks, and a practice/test evaluation set. Scope comparisons with open-source peers are in [`docs/PEERS.md`](docs/PEERS.md). No head-to-head quality benchmark is claimed.

### How do I install or update it?

Clone the repository and run `node tools/kit.mjs update`, or install both skills into an agent skills folder with `node tools/install-skills.mjs install --target .opencode/skills`. Installed copies get a standalone updater. For a skill-only install through the Skills CLI, run `npx skills add farrashaykar/content-agent-kit --skill content-agent-kit --skill not-just-x --agent opencode --copy`. The repository syncs its vendored `not-just-x` skill automatically through GitHub Actions. Details are in [`docs/UPDATING.md`](docs/UPDATING.md).

### How do I check content or run the evaluation?

Run `node tools/kit.mjs check <file> --format <format>` for one file or `node tools/kit.mjs validate <workspace>` for a full workspace. The optional model evaluation uses the default OpenCode model and is never part of CI. Published baselines, raw runs, and caveats are in [`evals/RESULTS.md`](evals/RESULTS.md), and the with-kit vs without-kit practice examples are in [`examples/comparison/`](examples/comparison/README.md).

### Does it work offline, and does it need API keys?

Most tools work offline with Node 20+ and no npm dependencies. Licensed asset search needs network access to the public Openverse API and no key. HTML rendering needs a locally installed Chrome, Chromium, Edge, or Brave. Publishing, analytics, validation, MCP, and the docs site generator make no network calls and store no credentials. Figma handoff uses the official Figma MCP server with your own account.

### Can I use it commercially?

The kit is MIT-licensed. You are responsible for the licenses of assets and third-party content you add; use `tools/assets.mjs` and keep the recorded attribution. This is not legal advice. See [`LICENSE`](LICENSE) and [`docs/ASSETS.md`](docs/ASSETS.md).

## In this repository

| Path | Contents |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Canonical instructions for any agent |
| [`skills/content-agent-kit/`](skills/content-agent-kit/SKILL.md) | Self-contained core skill: references, agents, workflows, prompts, format and channel config |
| [`skills/not-just-x/`](skills/not-just-x/SKILL.md) | Vendored anti-slop and humanizer skill |
| [`templates/`](templates/en/brief.md) | English and Indonesian briefs and 16 format templates, Chinese workspace templates, plus HTML, Figma, voiceover, video, and publishing templates |
| [`tools/`](tools/kit.mjs) | Zero-dependency CLI, installer and updater, lint, spelling, design lint, HTML export, licensed asset search, Figma handoff, voiceover tags, subtitles, recording, video credits, draft publishing, analytics, action helper, MCP server, docs site generator, sync, links, visuals |
| [`examples/`](examples/README.md) | Two validated fictional campaigns |
| [`evals/`](evals/README.md) | Practice and frozen test cases, grader, runner, published baseline results |
| [`tests/`](tests/kit.test.mjs) | Model-free tests run with `node --test` |
| [`docs/`](docs/README.md) | English documentation index and the [Indonesian guide](docs/id/README.md) |

## Contributing

Run `npm run lint`, `npm test`, `node tools/links.mjs`, and `node tools/visuals.mjs --check` before opening a pull request. Do not edit the vendored `not-just-x` files by hand. Do not tune on the official test set. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first. Security reports follow [`SECURITY.md`](SECURITY.md), and community standards follow [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## License and credits

Code, instructions, templates, examples, and evaluation cases are under the [MIT license](LICENSE). The vendored `not-just-x` skill keeps its MIT license and copyright at [`skills/not-just-x/LICENSE`](skills/not-just-x/LICENSE) and is credited to Farras Haykar in [`CREDITS.md`](CREDITS.md). Citation metadata is in [`CITATION.cff`](CITATION.cff), and changes are recorded in [`CHANGELOG.md`](CHANGELOG.md).
