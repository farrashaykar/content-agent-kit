# Architecture

`content-agent-kit` is a zero-dependency content workflow kit for AI agents. It is an English and Indonesian playbook with a Simplified Chinese workspace language pack, a self-contained agent skill, and an executable quality layer. It separates the reusable workflow and evidence layer from the vendored `not-just-x` engine and from the optional production, audio/video, publishing, and ecosystem adapters.

## Repository layout

```text
content-agent-kit/
├── AGENTS.md                         portable agent entry point
├── skills/
│   ├── content-agent-kit/            self-contained core skill
│   │   ├── SKILL.md                  routes, workspace contract, gates, rules
│   │   ├── references/               research, editorial, formats, channels, QA, data, repurposing, Indonesian notes
│   │   ├── agents/                   seven role instructions
│   │   ├── workflows/                five routes and gates
│   │   ├── prompts/                  seven stage prompts
│   │   └── config/
│   │       ├── formats.json          16 format contracts (12 core + 4 format-pack formats)
│   │       └── channels.json         11 channel profiles
│   └── not-just-x/                   vendored upstream skill and LICENSE
├── templates/                        English/Indonesian workspaces and 16 formats, Chinese workspace pack, visual, Figma, voiceover, video, publishing templates
├── tools/
│   ├── kit.mjs                       CLI: init, validate, lint, check, edit, prompt, update, formats, channels
│   ├── install-skills.mjs            managed skill installer and standalone updater
│   ├── spelling.mjs                  pattern-based English and Indonesian spelling check
│   ├── design-lint.mjs               static HTML/CSS design lint (gradients, fonts, grids, contrast, targets)
│   ├── render.mjs                    HTML to PDF/PNG export with browser layout, contrast, and target checks
│   ├── assets.mjs                    Openverse asset search, conservative license filter, manifest verify
│   ├── figma.mjs                     Figma frame spec validation and Plugin API script generator
│   ├── voice.mjs                     neutral voiceover tag check and TTS converters
│   ├── subtitles.mjs                 SRT/WebVTT timing, line, and reading-speed checker and converter
│   ├── recording.mjs                 teleprompter text and voice/training project manifest validation
│   ├── video.mjs                     video scene plan validation and credit sheet generation
│   ├── publish.mjs                   draft-only publishing payloads and per-post approval gate
│   ├── analytics.mjs                 aggregate analytics import and similar-post review
│   ├── action.mjs                    GitHub Action helper for changed content files
│   ├── mcp.mjs                       optional read-only MCP stdio server
│   ├── docs-site.mjs                 static HTML documentation site generator
│   ├── lint.mjs                      syntax, JSON, encoding, newline, whitespace lint
│   ├── sync-skill.mjs                vendored skill sync and drift check
│   ├── links.mjs                     Markdown links, encoding, switcher, README style
│   ├── visuals.mjs                   banner.svg and demo.svg generator
│   ├── vendor-manifest.json          upstream commit and SHA-256 manifest
│   └── lib/                          format contracts, workspace validation, self-update, design, browser lookup, assets, Figma, voiceover, subtitles, recording, video, publishing, analytics
├── action.yml                        composite GitHub Action for pull-request content checks
├── examples/                         two complete fictional workspaces
├── evals/                            practice and frozen test sets, grader, runner, results
├── tests/                            model-free tests with node --test
├── docs/                             English docs, Indonesian guide in docs/id, assets
└── .github/                          workflows, Dependabot, issue templates, CODEOWNERS
```

The core skill is self-contained. Copying `skills/content-agent-kit` and `skills/not-just-x` gives an agent the skill, references, agents, workflows, prompts, and format config without the rest of the repository. `templates/`, `tools/`, and `evals/` stay at the repository root because they are shared across workspaces and maintainers.

## Three layers

| Layer | In this release | Later |
|---|---|---|
| Core Content OS | Self-contained skill, agents, workflows, prompts, templates, source ledger, format contracts, channel profiles, spelling and lint checks, CLI, installer and updater, static QA, evaluation | Delivered in Phase 5: Chinese workspace pack and four format-pack formats; more languages and formats remain later work |
| Production adapters | Static design lint, HTML to PDF/PNG export with browser checks, licensed asset search and manifest verification, shared HTML visual templates, Figma frame spec and editable layer script handoff | Audio/video recording workflows |
| Audio and video adapters | Neutral voiceover tags with SSML, Azure, ElevenLabs, and OpenAI converters; SRT/WebVTT reading-speed checker and converter; teleprompter text and voice/training manifest validation; video scene plan and credit sheet validation; optional HTML video timeline template | Rendering and audio mixing adapters are out of scope for this phase |
| Publishing and analytics adapters | Draft-only local payloads for Buffer, newsletter, CMS, and YouTube with a per-post approval gate for scheduling; aggregate analytics import, clear-data rejection, similar-post review, performance review and channel policy templates; no network, credentials, scraping, or auto-send | Direct API publishing and account integrations stay outside the kit |
| Ecosystem packs and actions | Chinese workspace language pack, four format-pack formats (landing page, product page, documentation, support reply), composite GitHub Action, optional read-only MCP stdio server, static docs site generator | More language and format packs, richer hosted documentation |

Phase 1 deliberately kept only the text core. Phase 2 adds zero-dependency visual adapters: `tools/design-lint.mjs` for static HTML/CSS design checks, `tools/render.mjs` for PDF/PNG export plus browser-computed layout, overflow, contrast, and touch-target checks using a locally installed Chromium-family browser, `tools/assets.mjs` for licensed asset search and manifest verification, shared HTML visual templates under `templates/html/`, and `tools/figma.mjs` for turning a JSON frame spec into an editable-layer Plugin API script run through the official Figma MCP server with the user's own account. Phase 3 adds `tools/voice.mjs` for neutral voiceover tags and TTS converters, `tools/subtitles.mjs` for SRT/WebVTT conversion and reading-speed checks, `tools/recording.mjs` for teleprompter text and consent-aware voice/training manifest validation, `tools/video.mjs` for video scene plans and credit sheets, and an optional HTML video timeline template under `templates/video/html-timeline/`. Phase 4 adds `tools/publish.mjs` for draft-only local payloads with a per-post approval gate, and `tools/analytics.mjs` for aggregate export import, clear-data rejection, and similar-post reviews, plus bilingual performance review and channel policy templates. The public repository stays small, license-clean, and free of personal recordings, voice models, private analytics, client data, and brand-specific templates.

## Request flow

```text
request
  │
  ├─ classification ──► full pipeline / quick edit / QA only / repurpose pack / campaign plan
  │
  ├─ brief ──► research + source ledger ──► outline ──► draft ──► edit (not-just-x) ──► QA ──► repurpose
  │                │                          │            │            │                │
  │                └─ claim ids ──────────────┴────────────┘            │                │
  │                                                                      ▼                ▼
  └──────────────────────────── format contracts + channel profiles + CLI gates ─────────┘
```

1. **Classify** the request and load only the references that apply.
2. **Brief** the work into one audience, one core message, constraints, and evidence needs.
3. **Research** into `sources.json` and `research.md`. No claim is used without a traceable source or user-provided note.
4. **Outline** into a structure mapped to claim ids.
5. **Draft** using `not-just-x` writing-from-notes guidance and the format contract.
6. **Edit** using `not-just-x` Edit mode. The CLI compares draft and final and reports changed facts.
7. **QA** independently, writes `qa.md` with a PASS, REVISE, or BLOCKED decision.
8. **Repurpose** into standalone format files with no new facts.

## Workspace contract

```text
workspace/
├── content.json       schema, title, language, format, channel, register, targets
├── brief.md           nine required sections in English or Indonesian
├── notes.md           raw notes or interview material
├── sources.json       sources and claims, schema version 1
├── research.md        evidence grouped by claim, limits, unknowns
├── outline.md         core point and structure mapped to claims
├── draft.md           first complete draft
├── final.md           edited primary output
├── qa.md              decision line plus report sections
└── repurpose/
    └── <format>.md    standalone outputs, filename must be a format key
```

`tools/lib/workspace.mjs` validates the contract. `validate` fails on missing files, empty brief sections, unresolved placeholders, invalid source ledgers, unverified claims, QA decisions other than PASS or LULUS, primary or repurposed format errors, leftover chat wrappers, unresolved gaps, and spelling findings.

## CLI design

`tools/kit.mjs` is a single zero-dependency CLI. It imports the vendored `not-just-x` functions for inspection and fact comparison instead of shelling out or reimplementing them.

| Command | Purpose |
|---|---|
| `init` | Create a workspace from English or Indonesian templates |
| `prompt` | Compile a stage prompt with workspace files, format contract, channel profile, and target guides |
| `lint` | Hard format checks |
| `check` | Format + `not-just-x` inspection + spelling + gaps + blockers |
| `edit` | Before and after inspection, fact comparison, new patterns, final format check |
| `validate` | Full workspace validation |
| `update` | Fast-forward a clean clone and optionally refresh installed skill copies |
| `formats`, `channels` | Inspect contracts and profiles |

The CLI uses exit code 0 for success and 1 for failures. `check --json` and `edit --json` return structured data. `check` treats style findings as advisory unless `--strict` is passed; `edit` fails on changed facts or final format/spelling errors.

### Name-boundary normalization

The upstream `not-just-x` facts guard sometimes treats a connector merge or split of the same names as a changed name. For example, editing `Oak Station to Riverside Clinic` into `Oak Station and Riverside Clinic` produces one merged name in the output even though every name token is unchanged. `tools/lib/workspace.mjs` wraps the upstream `compare` function as `compareFacts`:

- A name change is ignored only when every word of the flagged name already existed in a name on the other side and the flagged name covers at least two names from the other side.
- Any new, missing, or replaced name token still counts as a changed fact.
- The ignored boundary count is reported in `kit edit` output and in JSON so the change stays visible.

This keeps edits moving without weakening the fact guard. The underlying false positive is also worth reporting upstream.

## Self-contained skill layout

`skills/content-agent-kit/` carries its own `agents/`, `workflows/`, `prompts/`, `references/`, and `config/`. Paths inside the skill are relative to the skill folder, so installed copies work on their own. The sibling `not-just-x` skill sits next to it as `../not-just-x/` in the repository and in managed installs.

`tools/kit.mjs prompt` reads stage prompts from `skills/content-agent-kit/prompts/` and the format/channel config from `skills/content-agent-kit/config/`. When the skill is copied elsewhere, the CLI stays in the repository or the user runs the commands from a clone. Without the CLI, the Markdown references, agents, workflows, prompts, and templates remain usable by eye.

## `not-just-x` vendoring and auto-update

The upstream skill lives at `farrashaykar/not-just-x` under `skills/not-just-x/` and the MIT license. This repository vendors it under `skills/not-just-x/`:

- The sync script copies every file under upstream `skills/not-just-x/` and adds the upstream root `LICENSE`.
- `tools/vendor-manifest.json` records the upstream commit, branch, dirty flag, sync date, file count, tree SHA-256, and per-file SHA-256.
- When upstream content is identical, a re-sync keeps the previous `syncedAt` date, so scheduled runs do not open no-op PRs every day.
- `tools/sync-skill.mjs --check` verifies the vendored tree against the manifest and, when an upstream checkout is available, against the source tree.
- `.github/workflows/sync-not-just-x.yml` runs every 6 hours at 23 minutes past the hour and on manual dispatch.

### Two-job sync workflow

The workflow separates untrusted upstream work from write access:

| Job | Token permissions | Work |
|---|---|---|
| `prepare` | `contents: read` | Check out kit and upstream, run upstream tests, sync, run kit tests, link and visual checks, detect changes, upload only `skills/not-just-x` and `tools/vendor-manifest.json` as an artifact |
| `open-pr` | `contents: write`, `pull-requests: write`, `actions: write` | Check out `main`, download the artifact, refuse symlinks and unexpected paths, copy only those two managed paths, commit to `automation/sync-not-just-x`, open a PR, approve the `action_required` `tests` run for the tested head commit, wait for the required `tests` checks, squash-merge pinned to the tested head commit, delete the branch, and dispatch the `tests` workflow on merged `main` |

No code from the upstream checkout or artifact runs in the write job. If upstream tests fail or any check fails, nothing is uploaded or merged. If files did not change, the write job is skipped. The merge is pinned to the tested head commit. If pull request checks fail or the merge is rejected, the job fails and the PR stays open for review. The `main-protection` ruleset requires the four `tests` matrix checks on pull requests. A token-created automation PR can leave its own `pull_request` run in `action_required`, so the write job uses `actions: write` to approve that run for the exact tested head commit; the matrix checks then report normally and satisfy the ruleset. After the merge, the write job dispatches `tests` on `main` so the merged commit gets a normal CI status.

The `main-protection` ruleset requires the four `tests` matrix checks on pull requests, blocks branch deletion and non-fast-forward updates, and keeps an admin-role bypass for direct maintainer pushes. GitHub Actions cannot be a ruleset bypass actor on a personal repository, so automation PRs satisfy the required checks instead of bypassing them.

All Actions in every workflow are pinned to full commit SHAs, and `.github/dependabot.yml` updates them weekly. Required repository settings are **Allow GitHub Actions to create and approve pull requests**. **Allow auto-merge** is optional and not used by the workflow. The default workflow token permission stays read-only; `pages` scopes `pages: read` to its build job and `pages: write` plus `id-token: write` to its deploy job.

Why vendoring instead of a Git submodule: users can clone or download this kit without separately fetching upstream, CI has a byte-exact snapshot, and a manifest makes every change reviewable.

Do not edit `skills/not-just-x/` locally. Anti-slop, humanizer, voice, and fact-guard fixes go upstream. Local kit code calls its scripts and exports or references its Markdown rules.

## User updates

Repository automation keeps `main` current. Users keep clones and installed skill copies current through `tools/install-skills.mjs` and `tools/kit.mjs update`:

- `node tools/install-skills.mjs install --target <skills-dir>` copies `content-agent-kit/` and `not-just-x/` to an agent skills directory, copies a standalone `.content-agent-kit-update.mjs`, and writes `.content-agent-kit-manifest.json` with source commit and per-file SHA-256.
- `node tools/kit.mjs update` fetches `origin/main` and fast-forwards a clean clone. `--install <skills-dir>` also refreshes a managed install from the updated clone. `--check` changes nothing and exits 1 when updates exist.
- `node <skills-dir>/.content-agent-kit-update.mjs` clones the latest `main` into a temporary directory and updates the managed files without needing a local clone.
- Existing managed files that were edited locally are not overwritten unless `--force` is passed. Unrelated skills in the same directory are never touched.
- `AGENTS.md` and the core skill tell agents to run the update once at the start of a task in a clean clone when network access is allowed, and to skip it when offline or dirty.

`docs/UPDATING.md` documents scheduling with cron, Windows Task Scheduler, and the safety rules.

## Single anti-slop engine

The previous private `konten` workspace had its own `cek-slop.mjs` and `humanize` skill. That duplicated part of `not-just-x` with diverging rules. For example, the old checker scored em dashes as slop while `not-just-x` treats them as neutral unless they pile up or the writer's samples differ.

This kit removes that divergence:

| Old part of `konten` | In this kit |
|---|---|
| `cek-slop.mjs` text rules | `skills/not-just-x/scripts/slop.mjs` via `tools/kit.mjs` |
| `humanize` skill | `skills/not-just-x/SKILL.md` and its references |
| `cek-ejaan.mjs` | `tools/spelling.mjs` and `references/indonesian-editorial.md` |
| copywriting, content-writing, storytelling | `references/editorial.md` |
| riset, strategi, review, analisis data | research, QA, data-claims, workflow references and prompts |
| format-specific skills | format contracts, format guides, channel profiles, templates |
| production design, video, voice, asset scripts | Not migrated in Phase 1; generalized adapters live in `tools/render.mjs`, `tools/design-lint.mjs`, `tools/assets.mjs`, `tools/figma.mjs`, `tools/voice.mjs`, `tools/subtitles.mjs`, `tools/recording.mjs`, and `tools/video.mjs` |

## Evaluation architecture

```text
evals/cases/practice/*.json ──► tuning and prompt development
evals/cases/test/*.json     ──► official held-out set, locked by SHA-256 in evals/test-lock.json
             │
             ├── evals/grade.mjs ── deterministic checks using kit linters, spelling, not-just-x
             ├── evals/score.mjs ── grade one output file, no model
             ├── evals/run.mjs   ── optional OpenCode default-model runner, --dry-run without a model
             ├── evals/freeze.mjs ── write or verify test-lock.json
             └── evals/RESULTS.md ── published practice and official baseline summary
```

- Test cases require `--official` for listing or running; practice is the default.
- `tests/evals.test.mjs` verifies schema, split isolation, format and channel coverage, disjointness, lock hashes, and grader behavior on fixtures.
- The grader uses `compareFacts` for edit tasks, so connector-only name boundary changes do not count as changed facts while real name changes do.
- Model calls are never made in tests or CI. The optional runner reads the default model from OpenCode config, spawns OpenCode without `shell: true`, and does not use Claude Code.
- Practice results tune prompts. Official test results are reported, never tuned against. Baseline runs are saved under `evals/runs/` and summarized in `evals/RESULTS.md`.
- The runner resolves both `not-just-x` reference layouts: flat files and the newer `references/core.md`, `references/language/`, and `references/mediums/` layout. The current vendored snapshot passes all model-free tests. The Cycle 8 published baseline was measured on vendored `not-just-x` `5a6443b`; the later sync to `a3fda37` is covered by model-free tests only (`evals/RESULTS.md` records the baseline vendor).

## Zero-dependency rule

Runtime tools import only Node built-ins. `tools/kit.mjs` also imports the vendored skill modules, which themselves use only Node built-ins. No package installation is required. CI runs `node tools/lint.mjs`, `node --test`, link checks, and visual checks on Linux (Node 20, 22, and 26) and Windows (Node 24). Hosted macOS runners were unavailable when the repository was published, so macOS is not in the required matrix yet.

## Security and privacy boundaries

- Scripts run locally with user permissions.
- No network calls in the CLI validation, tests, or normal checks. Network paths are explicit: `tools/assets.mjs search` (Openverse API), `kit update`, the installed updater, `install-skills.mjs` without `--from`, the sync workflow, the optional evaluation runner, and `not-just-x` `paper.mjs --lookup`.
- The public repo contains no personal recordings, voice weights, private analytics, client content, or tokens. Repository tests reject common secret patterns, media/model artifacts, and personal context folders; link and lint checks cover encoding, links, and repository structure.
- Human approval gates apply to any future publishing or scheduling adapter.
- The sync workflow isolates write access from upstream code, pins Actions to commit SHAs, and uses Dependabot for action updates.
