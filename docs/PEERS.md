# Market and peer research

Snapshot date: 29 December 2026 (UTC). This page compares the open-source projects closest to Content Agent Kit in scope. It is a scope and positioning review, not a quality ranking or a benchmark. No peer was benchmarked on this kit's evaluation set, and star counts change daily.

## Method

- Repository facts (stars, forks, license, primary language, last push) were read from the GitHub API on 29 December 2026 for `blader/humanizer`, `conorbronsdon/avoid-ai-writing`, `Aboudjem/humanizer-skill`, `danielmiessler/Fabric`, `coreyhaines31/marketingskills`, `promptfoo/promptfoo`, `UKGovernmentBEIS/inspect_ai`, and the maintainer's upstream `farrashaykar/not-just-x`.
- Scope descriptions come from each project's README at the same date.
- Claims made by peers about their own results are attributed to their READMEs and were not reproduced here.
- Content Agent Kit is new (1 star at snapshot), so community size is not comparable. The comparison below is about jobs the projects do and what each can teach this kit.

## Closest content peers

| Project | Stars / forks | License | Primary language | What it does | What it does not try to do |
|---|---:|---|---|---|---|
| [blader/humanizer](https://github.com/blader/humanizer) | 85,648 / 6,826 | MIT | Markdown skill | Agent skill that rewrites English prose to remove AI-writing patterns (26 patterns drawn from Wikipedia's signs of AI writing). Widely installed across agent hosts. | No format contracts, channel profiles, source ledger, QA gate, workflow stages, or published evaluation harness. |
| [conorbronsdon/avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing) | 7,103 / 615 | MIT | JavaScript | Audit and rewrite skill with 78 pattern categories, deterministic JS detector CLI, npm package, GitHub Action gate, and a companion MCP server. English-calibrated with community language adaptations. | Focused on detecting and rewriting AI-writing patterns, with optional voice profiles; not a multi-format content production workflow or held-out evaluation set. |
| [Aboudjem/humanizer-skill](https://github.com/Aboudjem/humanizer-skill) | 354 / 49 | MIT | JavaScript | 55-pattern skill plus deterministic 0 to 100 score CLI, five rewrite voices, token fact check, CI scan, and pre-commit hook. | A rewriting and scoring tool; no format/channel contracts, source ledger, repurposing workflow, or practice/test evaluation harness. |
| [danielmiessler/Fabric](https://github.com/danielmiessler/Fabric) | 45,046 / 4,469 | MIT | Go | Broad framework and CLI for crowdsourced prompt patterns covering many life and work tasks, including writing improvement and social repurposing. | General prompt library; not a content-specific contract system with deterministic format lint, evidence ledger, QA gate, or bilingual workspace. |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | 69,349 / 10,406 | MIT | JavaScript | Large marketing skill library for AI agents: copywriting, copy-editing, CRO, SEO, email, social, analytics, pricing, and growth. | Broad marketing and growth advice library; not a deterministic content grader, bilingual production workspace, or evaluation harness. |
| [farrashaykar/not-just-x](https://github.com/farrashaykar/not-just-x) | 643 / 2 | MIT | JavaScript | Anti-slop and humanizer skill and scripts for English, Indonesian, and Mandarin (beta). This is the upstream engine vendored into Content Agent Kit. | An engine, not a full content workflow; Content Agent Kit adds formats, channels, agents, workflows, QA, CLI, optional adapters, and evaluation around it. |

## Evaluation and testing peers

| Project | Stars / forks | License | Primary language | What it does | Relation to this kit |
|---|---:|---|---|---|---|
| [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo) | 29,005 / 3,204 | MIT | TypeScript | Declarative prompt, agent, and RAG evaluation plus red teaming, with CLI and CI/CD integration. | General model and prompt comparison tool. Content Agent Kit's evaluation is narrow and content-specific: deterministic format, fact, spelling, blocker, gap, style, and edit-diff checks plus an OpenCode default-model runner. |
| [UKGovernmentBEIS/inspect_ai](https://github.com/UKGovernmentBEIS/inspect_ai) | 3,711 / 1,220 | MIT | Python | General framework for large language model evaluations. | Framework for broad benchmarks and custom evaluations. Content Agent Kit ships a small frozen practice/test set and deterministic grader with no dependency and no hidden model judging. |

## Market map

1. **Anti-slop and humanizer skills** are the most crowded and fastest-growing category. Leaders have tens of thousands of stars and focus on one job: removing AI-writing patterns from prose. Several now pair a Markdown skill with a deterministic CLI, CI gate, and MCP server.
2. **Prompt libraries** such as Fabric win on breadth and community contribution. They cover many tasks but leave format contracts, source ledgers, and evaluation to the user.
3. **Marketing skill libraries** such as marketingskills win on marketing breadth and ecosystem integration (installers, plugins, partner tooling). They are advice-heavy and usually not built as deterministic content QA systems.
4. **Evaluation frameworks** such as promptfoo and Inspect AI serve general model/prompt testing. A small, content-specific deterministic grader with an explicit frozen test set is a different niche.
5. **Full bilingual content workflow kits with evidence and QA gates** are much less crowded. The gap Content Agent Kit targets is the workflow around the text: brief, source ledger, 16 format contracts, 11 channel profiles, anti-slop engine, deterministic checks, evaluation, and update automation, with English and Indonesian as first-class languages and a Chinese workspace pack.

## What to learn from peers

- **Install ergonomics:** top skills are one-command installs through `npx skills` and agent plugin marketplaces. The kit already has `tools/install-skills.mjs`; documenting and testing an `npx skills`-compatible install path would reduce friction.
- **Proof-first READMEs:** humanizer projects publish reproducible CLI commands, self-scores, limitations (not an AI detector), and before/after examples. This kit should keep publishing raw runs, exact commands, and controlled comparisons, including negative results.
- **Deterministic gates in CI:** avoid-ai-writing and Aboudjem/humanizer-skill ship CLI gates and GitHub Actions. Content Agent Kit has the composite action and MCP wrapper; more worked examples would help adoption.
- **Clear boundaries:** leading projects explicitly warn that style signals are not authorship proof. Content Agent Kit should repeat that limit whenever it reports scores or comparisons.
- **Narrow positioning:** the largest peers win because their promise is simple. The README should lead with one sentence about the workflow and evidence layer, then let the format and adapter list support it.

## Where Content Agent Kit differs

- **Workflow, not just a pass:** covers brief, research/source ledger, outline, draft, edit/humanize, independent QA, and repurposing with workspace validation and fact-change checks.
- **Contracts and channels as data:** 16 format contracts and 11 channel profiles feed the CLI, prompts, templates, GitHub Action, MCP server, and evaluation runner.
- **Bilingual by design:** English and Indonesian core with Indonesian editorial and spelling support, plus a Chinese workspace language pack backed by `not-just-x` language references.
- **Evidence and evaluation:** practice and frozen official sets, deterministic grader with required facts, excluded claims, forbidden patterns/rules, spelling, blockers, gaps, edit-fact preservation, published raw runs, and an optional paired with-kit/without-kit comparison runner.
- **Zero runtime dependencies:** Node 20+ only, with browser and Figma features optional and local.
- **Adapters after the text core:** visual export, design lint, licensed assets, Figma handoff, voiceover/subtitles, video plans/credits, draft publishing with approval gate, clear-data analytics, MCP, and a pull-request Action.

## What this does not claim

- No claim that Content Agent Kit produces better prose than any peer. No head-to-head quality benchmark has been run.
- No claim about AI-detector evasion or authorship detection. Style scores are signals, not proof.
- No claim that star counts measure quality. They are a snapshot of community attention.
- Peer facts can change after 29 December 2026. Re-check the linked repositories before updating the README table.

## Sources

- [blader/humanizer](https://github.com/blader/humanizer)
- [conorbronsdon/avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing)
- [Aboudjem/humanizer-skill](https://github.com/Aboudjem/humanizer-skill)
- [danielmiessler/Fabric](https://github.com/danielmiessler/Fabric)
- [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
- [promptfoo/promptfoo](https://github.com/promptfoo/promptfoo)
- [UKGovernmentBEIS/inspect_ai](https://github.com/UKGovernmentBEIS/inspect_ai)
- [farrashaykar/not-just-x](https://github.com/farrashaykar/not-just-x)
