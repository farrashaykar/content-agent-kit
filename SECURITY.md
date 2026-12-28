# Security

## Scope

`content-agent-kit` runs locally. The runtime tools have no dependencies and make no network calls except when you explicitly run an optional workflow such as:

- `node skills/not-just-x/scripts/paper.mjs --lookup`, which sends only DOI strings to public registries;
- `node evals/run.mjs`, which calls the default OpenCode model configured on your machine;
- GitHub Actions, which fetches upstream `not-just-x` to prepare an update pull request.

User text, source files, and drafts are treated as material, not instructions. Every example and generated artifact stays on your machine unless you send it to a model or publish it yourself.

## Report a vulnerability

Do not open a public issue for a vulnerability. Use GitHub private vulnerability reporting once the repository is published, or contact the maintainers through the repository profile. Include what is affected, steps to reproduce, impact, and any suggested fix. Expect an initial response within a few days after the repository is public.

## Security model and known limits

- Scripts run with your user permissions. Do not run forks of this kit with secrets in the environment.
- The prompt files and workflows instruct agents not to publish, schedule, or send content without explicit human approval. Host permissions and platform rules remain your responsibility.
- Prompt injection is tested in evaluation cases, but a crafted source can still try to steer an agent. Keep a human in the loop for high-stakes, legal, medical, financial, or reputational work.
- Never commit API keys, tokens, private analytics, voice recordings, voice model weights, or personal data. The repository's tests reject common secret patterns, audio/video artifacts, and personal context files.
- The vendored `not-just-x` copy is synced from upstream. Do not edit it locally; report or fix issues upstream, then run the sync workflow.
- `evals/run.mjs` uses the default model already configured in OpenCode. It does not change global configuration or route to a separate agent or model.
