# Migration from the private `konten` workspace

`content-agent-kit` is a clean-history migration of the reusable parts of the private `konten` workspace, redesigned as a general-purpose MIT-licensed kit. The old workspace remains untouched as a private archive. No private Git history was imported.

## What the audit found

| Area | Finding | Decision |
|---|---|---|
| Anti-slop | `cek-slop.mjs` and the `humanize` skill duplicated part of `not-just-x` with different rules | Replaced with vendored `not-just-x` and a sync workflow |
| Channel focus | 12 of 21 skill files mentioned LinkedIn; three skills were named for LinkedIn; templates and brand rules were personal | Generalized into 11 channel profiles and 16 format contracts (12 core plus 4 format-pack formats) |
| Private data | The private workspace tracked voice archives, LoRA voice weights, recordings, analytics rules, personal context, and personal content | Not migrated; stays private |
| Production tools | Asset search, HTML export, Figma, Colab, recording, voice training, video render, and 32 marketing guides | Not migrated in Phase 1; later phases added generalized adapters for asset search, HTML export, Figma, voiceover, and video planning/credits, while the 32 marketing guides and remaining production scripts stay private |
| Engineering | No `package.json`, no `node --test`, no CI, Windows-only PowerShell health check, no open-source docs | Rebuilt with Node 20+, zero dependencies, model-free tests, CI, and project docs |
| Branding | Personal name and handles in templates, rules, and checklists | Neutral public templates; credit in `CREDITS.md` and `CITATION.cff` |

## What moved

| Old `konten` area | New location | Notes |
|---|---|---|
| Workflow model: brief, research, angle, script, production, review, record | `skills/content-agent-kit/references/workflow.md`, `skills/content-agent-kit/workflows/`, `skills/content-agent-kit/prompts/` | Production stages moved into the Phase 2 and 3 adapters |
| `riset-linkedin`, strategy notes | `skills/content-agent-kit/references/research.md`, `skills/content-agent-kit/workflows/campaign-plan.md`, `skills/content-agent-kit/config/channels.json` | Generalized to any channel; LinkedIn-specific lessons became one profile |
| `copywriting`, `content-writing`, `storytelling`, `linkedin-post` | `skills/content-agent-kit/references/editorial.md`, `references/formats-*.md`, `references/channels.md` | Personal examples and performance numbers removed |
| `review-konten`, `analisis-data` | `skills/content-agent-kit/references/qa.md`, `references/data-claims.md`, `skills/content-agent-kit/workflows/qa-only.md`, `evals/` | Data checks made deterministic where possible |
| `ejaan` | `tools/spelling.mjs`, `skills/content-agent-kit/references/indonesian-editorial.md` | Original pattern checker generalized; uncertain dictionary entries removed |
| `humanize`, `cek-slop.mjs` | `skills/not-just-x/` | Single source of truth, vendored and auto-synced |
| `carousel`, `report`, `pitch-deck`, `naskah-video` structure guidance | `skills/content-agent-kit/references/formats-social.md`, `formats-business.md`, `formats-longform.md`, `skills/content-agent-kit/config/formats.json`, templates | Text structure only; HTML/video templates not migrated |
| `desain`, `motion-graphic`, `suara-ekspresif`, `personal-branding`, `isi-konteks`, `analitik-linkedin`, `marketing/pustaka` | Not migrated in Phase 1 | Generalized versions became Phase 2 to 4 adapters; personal versions stay private |

## What stayed private

The old `konten` folder still contains, among other things:

- `rekaman/` voice recordings, reference clips, and trained model weights
- `konteks/` personal profile, audience, voice samples, visual history, and lessons
- `konten/` published and unpublished pieces and their private assets
- `rencana/` idea bank and calendar with personal plans
- `analitik/` performance data
- Personal Figma and Buffer configuration, local settings, and credentials
- `skrip/uji-slop` texts that include a personal post and CC BY-SA material
- The old `marketing/pustaka` third-party library, which requires separate review before any future migration

None of these files are present in `content-agent-kit`. The public tests check for common secret patterns, forbidden audio/video/model extensions, and personal context folders.

## Clean history

`content-agent-kit` was initialized as a new Git repository. The old `konten` history is not present, so voice archives and personal content cannot be recovered from the new repository's history.

Before publishing the new repository:

1. Confirm no file from the private archive was copied into `content-agent-kit`.
2. Run `npm test`, `node tools/links.mjs`, and `node tools/visuals.mjs --check`.
3. Decide the final GitHub owner and repository URL, then update `CITATION.cff` if needed.
4. Push only when the owner explicitly allows it.
5. Keep the old `konten` repository private or archive it privately. Do not make its history public while voice data and personal content remain in it. The GitHub repository `farrashaykar/konten` was archived as private on 2026-12-28; the local folder remains on disk as the private archive.

## Neutral branding and credit

Public templates contain no personal name, handle, signature, or brand mark. Farras Haykar is credited as the author of the original `konten` workspace and upstream `not-just-x` in `CREDITS.md`; `not-just-x` keeps its own MIT copyright file. A personal workspace can layer its own brand context on top of this kit without putting that context in the public repository.

## Upgrade path for the old workspace

If the owner later wants the private `konten` workspace to use this kit:

1. Keep `konten` private.
2. Copy `skills/content-agent-kit`, `skills/not-just-x`, and `tools/` into it, or add this repository as a read-only reference.
3. Replace calls to `skrip/cek-slop.mjs` and the old `humanize` skill with `node tools/kit.mjs` and `skills/not-just-x/SKILL.md`.
4. Keep personal `konteks/`, `rekaman/`, `rencana/`, and production scripts in the private workspace.
5. Never copy private data back into the public repository.
