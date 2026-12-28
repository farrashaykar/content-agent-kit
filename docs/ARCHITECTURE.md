# Architecture

`content-agent-kit` is a zero-dependency content workflow kit for AI agents. It separates the reusable workflow and evidence layer from the vendored `not-just-x` engine and from any future production or publishing adapters.

## Repository layout

```text
content-agent-kit/
├── AGENTS.md                      portable agent entry point
├── skills/
│   ├── content-agent-kit/         workflow skill and references
│   └── not-just-x/                vendored upstream skill and LICENSE
├── agents/                        seven role instructions
├── workflows/                     five routes and gates
├── prompts/                       seven stage prompts
├── templates/                     English and Indonesian workspace and format templates
├── config/
│   ├── formats.json               12 format contracts
│   └── channels.json              11 channel profiles
├── tools/
│   ├── kit.mjs                    CLI: init, validate, lint, check, edit, prompt, formats, channels
│   ├── spelling.mjs               pattern-based English and Indonesian spelling check
│   ├── sync-skill.mjs             vendored skill sync and drift check
│   ├── links.mjs                  Markdown links, encoding, switcher, README style
│   ├── visuals.mjs                banner.svg and demo.svg generator
│   ├── vendor-manifest.json       upstream commit and SHA-256 manifest
│   └── lib/                       format contracts and workspace validation
├── examples/                      two complete fictional workspaces
├── evals/                         practice and frozen test sets, grader, optional runner
├── tests/                         model-free tests with node --test
└── docs/                          architecture, formats, channels, roadmap, migration
```

## Three layers

| Layer | In this release | Later |
|---|---|---|
| Core Content OS | Skills, agents, workflows, prompts, templates, source ledger, format contracts, channel profiles, spelling check, CLI, static QA, evaluation | Additional languages and formats |
| Production adapters | Not migrated | Visual HTML export, Figma adapter, licensed asset search, audio/video and voice scripts |
| Publishing and analytics adapters | Not migrated | Draft and approval flows for Buffer, CMS, newsletter tools, platforms |

Phase 1 deliberately keeps only the text core. This keeps the public repository small, license-clean, and free of personal recordings, voice models, analytics, and brand-specific templates.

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
| `formats`, `channels` | Inspect contracts and profiles |

The CLI uses exit code 0 for success and 1 for failures. `check --json` and `edit --json` return structured data. `check` treats style findings as advisory unless `--strict` is passed; `edit` fails on changed facts or final format/spelling errors.

## `not-just-x` vendoring and auto-update

The upstream skill lives at `farrashaykar/not-just-x` under `skills/not-just-x/` and the MIT license. This repository vendors it under `skills/not-just-x/` fastidiously:

- The sync script copies every file under upstream `skills/not-just-x/` and adds the upstream root `LICENSE`.
- `tools/vendor-manifest.json` records the upstream commit, branch, dirty flag, sync date, file count, tree SHA-256, and per-file SHA-256.
- `tools/sync-skill.mjs --check` verifies the vendored tree against the manifest and, when an upstream checkout is available, against the source tree.
- `tests/vendor.test.mjs` verifies manifest hashes and drift from a sibling upstream checkout when present.
- `.github/workflows/sync-not-just-x.yml` runs daily at 02:23 UTC and on manual dispatch. It checks out upstream, runs upstream tests, runs sync, runs kit tests, link checks, and visual checks. If files changed and all checks pass, it creates a pull request and requests auto-merge. If any step fails, nothing is merged and the existing copy stays.
- Auto-merge needs the GitHub repository setting "Allow auto-merge" enabled once after publishing. Without it, the PR remains open for manual merge, which is a safe fallback.

Why vendoring instead of a Git submodule: users can clone or download this kit without separately fetching upstream, CI has a byte-exact snapshot, and a manifest makes every change reviewable. The cost is a sync workflow, which is automated and tested.

Do not edit `skills/not-just-x/` locally. Anti-slop, humanizer, voice, and fact-guard fixes go upstream. Local kit code must call its scripts and exports or reference its Markdown rules.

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
| production design, video, voice, asset scripts | Not migrated in Phase 1; roadmap adapters |

## Evaluation architecture

```text
evals/cases/practice/*.json ──► tuning and prompt development
evals/cases/test/*.json     ──► official held-out set, locked by SHA-256 in evals/test-lock.json
             │
             ├── evals/grade.mjs ── deterministic checks using kit linters, spelling, not-just-x
             ├── evals/score.mjs ── grade one output file, no model
             ├── evals/run.mjs   ── optional OpenCode default-model runner, --dry-run without a model
             └── evals/freeze.mjs ── write or verify test-lock.json
```

- Test cases require `--official` for listing or running; practice is the default.
- `tests/evals.test.mjs` verifies schema, split isolation, format coverage, disjointness, lock hashes, and grader behavior on fixtures.
- Model calls are never made in tests or CI. The optional runner reads the default model from OpenCode config and does not use Claude Code.
- Practice results tune prompts. Official test results are reported, never tuned against.

## Zero-dependency rule

Runtime tools import only Node built-ins. `tools/kit.mjs` also imports the vendored skill modules, which themselves use only Node built-ins. No package installation is required. CI runs `node --test`, link checks, and visual checks on Linux (Node 20, 22, and 26) and Windows (Node 24). The code uses cross-platform Node APIs, but hosted macOS runners were unavailable when the repository was published, so macOS is not in the required matrix yet.

## Security and privacy boundaries

- Scripts run locally with user permissions.
- No network calls in the CLI, tests, or normal validation.
- Optional network paths are explicit: `not-just-x` `paper.mjs --lookup`, the GitHub sync workflow, and the optional OpenCode evaluation runner.
- The public repo contains no personal recordings, voice weights, private analytics, client content, or tokens. Tests and link checks enforce major parts of this boundary.
- Human approval gates apply to any future publishing or scheduling adapter.
