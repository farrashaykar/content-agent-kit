# Changelog

All notable changes to `content-agent-kit` are recorded here. The format follows Keep a Changelog and the project uses semantic versioning.

## [Unreleased]

### Added

- Core skill `skills/content-agent-kit` with English references for workflow, research, editorial work, formats, channels, QA, data claims, repurposing, and Indonesian editorial checks.
- Vendored `skills/not-just-x` (27 upstream files plus its MIT license), with `tools/sync-skill.mjs`, a SHA-256 manifest, drift checks, and a scheduled GitHub Actions workflow that opens and auto-merges a tested update PR.
- Seven agent roles: content director, research analyst, outline architect, draft writer, humanizer editor, QA editor, and repurposer.
- Five workflows: full pipeline, quick edit, QA only, repurpose pack, and campaign planning.
- Seven prompt stages: brief, research, outline, draft, edit, QA, and repurpose.
- Twelve format contracts in `config/formats.json`: caption, thread, newsletter, article, email, script, carousel, report, pitch deck, one-pager, proposal, and policy brief.
- Eleven channel profiles in `config/channels.json`: LinkedIn, X, Threads, Instagram, TikTok, YouTube Shorts, Facebook, blog/SEO, newsletter, email, and business documents.
- Zero-dependency CLI `tools/kit.mjs` for workspace scaffolding, format linting, combined checks, draft-to-final comparison, prompt assembly, channel lookup, and workspace validation.
- Pattern-based English and Indonesian spelling checker in `tools/spelling.mjs`.
- Bilingual templates and two full fictional example campaigns in English and Indonesian.
- Practice and held-out test evaluation sets, deterministic grader, optional OpenCode default-model runner, and a SHA-256 lock for the official test set.
- CI across Linux (Node 20, 22, and 26) and Windows (Node 24), link and visual checks, README language switcher, banner, and a terminal demo rendered from real command output.
- Project files: MIT license, CONTRIBUTING, SECURITY, CITATION, CREDITS, ARCHITECTURE, ROADMAP, FORMATS, CHANNELS, and MIGRATION.
- Public repository at [farrashaykar/content-agent-kit](https://github.com/farrashaykar/content-agent-kit), with auto-merge enabled, workflow PR creation allowed, workflow badges, and sync runs that keep the previous date and produce no commit when upstream is unchanged.

### Migrated and archived

- The private `farrashaykar/konten` repository was archived as private after the public kit was verified. Its history, voice data, analytics, and personal context were not imported.
