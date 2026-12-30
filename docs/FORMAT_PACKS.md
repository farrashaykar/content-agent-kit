# Format packs

The core skill ships 12 formats. Four additional formats extend the same `config/formats.json` contract, linter, prompt assembly, and templates:

| Format | Group | Required H2 sections | Word range | Template |
|---|---|---|---:|---|
| `landing-page` | product | Problem, Offer, Proof, Objections, Next step | 180 to 2500 | `templates/{en,id}/formats/landing-page.md` |
| `product-page` | product | Overview, Features, Proof, Pricing, Next step | 160 to 2500 | `templates/{en,id}/formats/product-page.md` |
| `docs` | product | Overview, Steps, Troubleshooting, Limits | 140 to 3000 | `templates/{en,id}/formats/docs.md` |
| `support-reply` | support | Answer, Reason, Next step | section limits only | `templates/{en,id}/formats/support-reply.md` |

All four also accept Indonesian section aliases and several Chinese aliases. `landing-page`, `product-page`, and `docs` use the `document` linter: one H1, title length limit, total body word range, minimum H2 count, and per-section word minimums and maximums. `support-reply` uses the `sections` linter: it always requires the three H2 sections and checks each section's word range.

## Commands

```text
node tools/kit.mjs lint landing-page page.md
node tools/kit.mjs check page.md --format product-page --mode content
node tools/kit.mjs init ./docs-campaign --format docs --channel blog --title "Replace a repair stand clamp"
node tools/kit.mjs prompt draft --workspace ./docs-campaign
```

Formats are available in `kit init`, `kit lint`, `kit check`, `kit edit`, `kit validate`, `kit prompt`, and the composite GitHub Action. Channel profiles list the new formats where they fit:

- `linkedin`: `landing-page`, `product-page`
- `blog`: `landing-page`, `product-page`, `docs`, `support-reply`
- `email`: `support-reply`
- `documents`: `landing-page`, `product-page`, `docs`, `support-reply`

## What each pack checks

- `landing-page`: conversion claims still need evidence. Proof, objections, and one next step must be explicit; price or missing features cannot be hidden.
- `product-page`: overview states the outcome, features are tied to jobs, proof is sourced, pricing names period and exclusions, next step is concrete.
- `docs`: steps are testable, troubleshooting names symptoms and causes, limits keep constraints visible.
- `support-reply`: answer first, then reason, then next step. No internal notes or guesses.

The linter checks structure and limits, not truth. Sources, claims, spelling, blockers, gaps, and `not-just-x` style still come from `kit check`, `kit validate`, and the other tools.

## Templates, languages, and evaluation

- English and Indonesian format templates live under `templates/en/formats/` and `templates/id/formats/`.
- Chinese content works through the `zh` language pack and the Chinese aliases listed in `config/formats.json` for these new formats.
- Practice cases now cover all four format-pack formats (`practice-en-landing-page`, `practice-en-product-page`, `practice-en-docs`, `practice-en-support-reply`). Official evaluation sets still cover the original 12 core formats; adding format-pack formats to the official set requires a frozen cycle.
- `tests/formats.test.mjs` checks every format key, template, valid English and Indonesian sample, and linter behavior for the pack formats. `tests/evals.test.mjs` asserts all 16 format keys exist and all are covered across practice and test, while the 14-case official set covers all 12 core formats and all 11 channels and contains no format-pack cases.
