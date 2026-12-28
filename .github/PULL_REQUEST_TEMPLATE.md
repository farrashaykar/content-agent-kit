## What changed

<!-- One or two sentences: what changed and why. -->

## Checks

- [ ] `npm run lint` passes
- [ ] `npm test` passes
- [ ] `node tools/links.mjs` passes
- [ ] `node tools/visuals.mjs --check` passes
- [ ] `node tools/kit.mjs validate examples/en/community-repair` passes
- [ ] `node tools/kit.mjs validate examples/id/balai-perbaikan` passes

## Policy

- [ ] I did not edit `skills/not-just-x/` by hand.
- [ ] I did not tune prompts, templates, or rules against `evals/cases/test/`.
- [ ] If I changed an official test case or `evals/test-lock.json`, I explained why below.
- [ ] If I changed prompts, formats, channels, or commands, I updated README, `docs/`, and `docs/id/README.md` where needed.
- [ ] If I changed updates or workflows, I did not expose write tokens to upstream code and kept Actions pinned to commit SHAs.
- [ ] I added no personal data, voice recordings, model weights, analytics, secrets, or unclear-license assets.

## Notes for review

<!-- Trade-offs, open questions, test-set changes, or new baseline results. -->
