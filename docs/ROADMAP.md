# Roadmap

`content-agent-kit` is in Phase 1: the text core across all planned formats and channels, with `not-just-x` synced automatically. Later phases add production, audio/video, publishing, and ecosystem adapters without putting personal data in the public repository.

## Status at a glance

| Phase | Focus | Status |
|---|---|---|
| 0 | Audit private `konten` workspace and design the public split | Done |
| 1 | Text core: 12 formats, 11 channels, agents, workflows, prompts, templates, CLI, QA, evaluation, `not-just-x` auto-sync | Done; public repository and auto-merge enabled, release not yet tagged |
| 2 | Production adapters: visual HTML export, Figma, licensed asset search, design lint | Planned |
| 3 | Audio and video adapters: voiceover tags, subtitle checks, recording and training pipeline interfaces | Planned |
| 4 | Publishing and analytics adapters with human approval gates | Planned |
| 5 | Ecosystem: more languages, plugin packaging, community format packs | Exploratory |

## Phase 1: text core

- [x] Core skill `skills/content-agent-kit` and English references.
- [x] Vendored `skills/not-just-x` with MIT license, SHA-256 manifest, sync script, drift checks, and scheduled PR plus auto-merge workflow.
- [x] Seven agent roles, five workflows, seven stage prompts.
- [x] Twelve format contracts and linters: caption, thread, newsletter, article, email, script, carousel, report, pitch deck, one-pager, proposal, policy brief.
- [x] Eleven channel profiles: LinkedIn, X, Threads, Instagram, TikTok, YouTube Shorts, Facebook, blog/SEO, newsletter, email, business documents.
- [x] English and Indonesian templates for every format and stage.
- [x] Two full fictional example workspaces validated end to end.
- [x] CLI with init, prompt, lint, check, edit, validate, formats, and channels.
- [x] Pattern-based English and Indonesian spelling checker.
- [x] Practice set, frozen official test set covering all 12 formats, deterministic grader, optional OpenCode default-model runner.
- [x] CI on Linux and Windows (hosted macOS runners were unavailable, so macOS is not in the required matrix); README switcher; link and visual checks; banner and real terminal demo.
- [x] Publish public repository at `farrashaykar/content-agent-kit`, enable auto-merge, and allow GitHub Actions to create update pull requests. No release or tag has been created yet.

## Phase 2: production adapters

These existed in the private `konten` workspace and are intentionally outside the public Phase 1.

- [ ] Generalized HTML to PDF/PNG export with layout, overflow, and contrast checks, platform-neutral (Chromium or installed Edge/Chrome).
- [ ] Figma adapter for creating a new file and sending exported frames as editable layers, using official APIs and user-owned credentials.
- [ ] Design lint separated from `not-just-x`: gradients, default fonts, card grids, decoration, contrast, touch targets.
- [ ] Licensed asset search with manifest recording (source, author, license, URL, date) and conservative license filters.
- [ ] Cross-platform templates for carousel, report, pitch deck, and social covers with no personal name baked in.
- [ ] Tests and fixtures that do not depend on private assets.

## Phase 3: audio and video adapters

- [ ] Neutral voiceover tag schema and converters for multiple TTS engines; user-supplied voice models only.
- [ ] Subtitle format and reading-speed checker, cross-platform.
- [ ] Recording teleprompter and training pipeline interfaces without bundling voice recordings or model weights.
- [ ] HyperFrames or equivalent HTML-to-video project template, generic and optional.
- [ ] Asset and credit manifest flow for video scenes.

## Phase 4: publishing and analytics adapters

- [ ] Draft-only interfaces for Buffer, newsletter platforms, CMS, and YouTube.
- [ ] Scheduling requires explicit per-post human approval and is blocked otherwise, on every platform.
- [ ] Analytics import with clear-data rules; no scraping logged-in social platforms.
- [ ] Performance review templates that compare similar posts and treat small samples as clues.
- [ ] Channel policy checklists kept current.

## Phase 5: ecosystem

- [ ] Additional language packs beyond English and Indonesian, starting with languages where `not-just-x` has references.
- [ ] Format packs for product pages, landing pages, docs, and support replies.
- [ ] Optional MCP wrapper for the CLI.
- [ ] GitHub Action for checking content changes in pull requests.
- [ ] Static documentation site generated from `docs/`.

## Principles for every phase

- Do not include private recordings, voice models, analytics, customer data, personal brand rules, or unclear-license assets in the public repository.
- Do not fork `not-just-x` rules. Anti-slop improvements go upstream.
- Keep tests model-free and zero-dependency. Model evaluation is optional and explicit.
- Keep practice and official test sets separate. Freeze every test-set change.
- Human approval before publishing, scheduling, sending, or changing external accounts.
