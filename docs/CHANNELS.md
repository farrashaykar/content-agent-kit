# Channels

`skills/content-agent-kit/config/channels.json` is the source of truth. `skills/content-agent-kit/references/channels.md` holds the editorial explanation. Channel profiles are injected into `kit prompt` output. They are editorial baselines, not API contracts; verify current platform limits before scheduling.

| Channel | Key | Default format | Supported formats | Main checks and notes |
|---|---|---|---|---|
| LinkedIn | `linkedin` | caption | caption, thread, carousel, article, report, pitch-deck, script, landing-page, product-page | Caption up to 3000 characters editorially while the kit caption contract stays at 2200; first two lines before "see more"; 0 or 1 specific hashtag; tag only quoted or involved people; draft or schedule only after approval |
| X | `x` | thread | caption, thread | 280 characters per post; 15 parts maximum by kit contract; each part stands alone; alt text and video captions; 0 to 2 hashtags |
| Threads | `threads` | caption | caption, thread | 500 characters per post; 10 parts recommended while the kit thread contract caps at 15; conversational; no "share dong" style reply bait; no automation |
| Instagram | `instagram` | caption | caption, carousel, script | Caption up to 2200 characters; first ~125 characters visible; caption adds what the asset cannot show; 0 to 3 hashtags; 3 to 10 carousel slides recommended; alt text |
| TikTok | `tiktok` | script | script, caption | Hook in the first 1 to 3 seconds; 21 to 90 seconds recommended; burned captions; short caption under ~150 characters; no fake urgency |
| YouTube Shorts | `youtube-shorts` | script | script, caption | Title up to 100 characters; payoff in the first 1 to 2 seconds; 15 to 60 seconds recommended; sources in description; no intro animation |
| Facebook | `facebook` | caption | caption, carousel, script | News in the first two lines; plain "we" and "you"; 0 to 2 hashtags; alt text |
| Blog and SEO | `blog` | article | article, report, one-pager, policy-brief, landing-page, product-page, docs, support-reply | One H1; title around 60 characters and meta description up to 155 characters as publish notes; descriptive H2s; sources next to claims; no keyword stuffing |
| Newsletter | `newsletter` | newsletter | newsletter, article | Subject up to 70 characters; preview up to 140; body 400 to 800 words recommended; one main idea and one primary link; plain "we" and "you" |
| Email | `email` | email | email, one-pager, support-reply | Subject up to 80 characters; request or news in the first sentence; one request per email; date and condition next to the ask |
| Business documents | `documents` | report | report, pitch-deck, one-pager, proposal, policy-brief, article, landing-page, product-page, docs, support-reply | Answer on page one; every heading matches its evidence; fact, calculation, assumption, opinion separated; risks and sources visible |

## Channel choosing guide

| If the job is | Use | Usually avoid |
|---|---|---|
| Quick update or opinion | caption on LinkedIn, Threads, Instagram, Facebook, or X | A report template |
| Sequential argument | thread on X, or a multi-part post adapted to Threads | Pasting X's `---` separators into Threads |
| Visual teaching sequence | carousel on Instagram or LinkedIn | Paragraph-length slides |
| Spoken explanation | script for TikTok, Shorts, Reels | Article prose read aloud unchanged |
| Search answer | article for blog | Engagement bait and keyword stuffing |
| Relationship or update | newsletter or email | Generic "hope this finds you well" padding |
| Decision document | report, pitch deck, one-pager, proposal, or policy brief | Hiding risks and costs in an appendix |

## Channel and format constraints

A format contract is global for the kit. A channel profile adds editorial limits that may be stricter or advisory. For example, X's 280-character limit is a hard format limit in the `thread` contract, while Instagram's visible first line is a profile note checked by QA and evaluation.

If a channel profile and format contract conflict, the format contract wins for lint; the writer should choose a format that fits the channel. Use `node tools/kit.mjs channels <name>` to print one profile.

## Safety and platform rules

- No scraping logged-in platforms, no unofficial MCP servers using cookies, no automated follows, replies, or DMs.
- Publish, schedule, or send only after explicit human approval for that exact text, asset, and time. Drafts may be requested directly; scheduling is a separate approval.
- Verify platform limits in the platform's current help before relying on an old number.
- No fake scarcity, engagement pods, comment-for-file bait, or invented testimonials.
- Include accessible text (alt text, captions) as notes in QA or publish notes; this phase of the kit does not produce images or video.
