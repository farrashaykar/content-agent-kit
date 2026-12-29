# Draft-only publishing interfaces and approval gate

`tools/publish.mjs` turns a publish plan into local draft payloads for Buffer, newsletter platforms, CMS, and YouTube. It makes no network request, stores no credentials, and never sends, schedules, or calls a platform API. Scheduling requires explicit per-post human approval of the exact content; without it the plan is blocked.

## Commands

```text
node tools/publish.mjs validate templates/publishing/publish-plan.json
node tools/publish.mjs draft templates/publishing/publish-plan.json --out drafts/
node tools/publish.mjs approve my-plan.json --post buffer-01 --by "Human Reviewer" --confirm
node tools/publish.mjs approve my-plan.json --post buffer-01 --by "Human Reviewer" --confirm --at 2026-12-29T08:00:00Z
node tools/publish.mjs validate my-plan.json --json
```

- `validate` checks the plan, reads each referenced content file relative to the plan folder, and verifies schedule approval hashes.
- `draft` writes one JSON file per post into `--out`. Every payload has `status: "draft"` and `delivery: "local_payload_only"`.
- `approve` records explicit per-post approval of the exact content file. It requires `--post`, `--by`, and `--confirm`; without `--confirm` it fails. The plan file is updated in place.
- Sending approved drafts, uploading media, and calling platform APIs stay outside this tool. A human or a separate integration handles them under the platform's own rules and credentials.

## Publish plan

`templates/publishing/publish-plan.json` is a fictional example with one draft for each platform and `templates/publishing/sample-post.md` as the shared content file.

| Field | Rule |
|---|---|
| `schema` | Must be `1` |
| `name` | Optional plan name |
| `posts` | Non-empty array with unique ids |
| `post.id` | Letters, digits, dots, underscores, or hyphens; used as the draft file name |
| `post.platform` | `buffer`, `newsletter`, `cms`, or `youtube` |
| `post.action` | `draft` or `schedule` |
| `post.contentFile` | Relative path inside the plan folder; absolute paths, URLs, and `..` are rejected |
| `post.metadata` | Platform fields: Buffer optional `channel`; newsletter requires `subject` and optional `preview`; CMS requires `title` and optional `format`; YouTube requires `title` and optional `tags` array |
| `post.action: "schedule"` | Requires ISO `scheduledAt` with timezone and a valid `approval` object |
| `post.approval` | `approved_by` (human), `approved_at` (ISO datetime), and `content_sha256` of the exact content file |

## Approval gate

For every platform, a post with `action: "schedule"` is blocked unless:

1. `scheduledAt` is an ISO datetime with timezone.
2. `approval.approved_by` names the human approver and `approval.approved_at` is an ISO datetime.
3. `approval.content_sha256` equals the SHA-256 of the exact content file text.

Changing even one character in the content file invalidates the approval and blocks scheduling until the exact text is reviewed and approved again. `tools/publish.mjs approve` writes the hash for the current file and requires `--confirm`; an agent must not approve on a human's behalf. Review the exact text, asset, channel, and time before approving.

## Draft payloads

| Platform | Payload fields beyond the shared fields |
|---|---|
| `buffer` | `text`, optional `channel` |
| `newsletter` | `subject`, optional `preview`, `body` |
| `cms` | `title`, `format` (default `markdown`), `body` |
| `youtube` | `title`, `description`, `tags`, `privacy_status: "private"` |

Shared fields: `post_id`, `platform`, `action`, `status: "draft"`, `delivery: "local_payload_only"`, `content_sha256`, `source_file`, `scheduled_at`, and `approval` (only when scheduled, otherwise `null`). All payloads remain drafts, including scheduled posts; the payload records the approved time for a separate scheduler, it does not schedule anything.

## Privacy, security, and limits

- The tool reads local JSON and content files only. It never reads environment tokens, opens a browser session, or contacts a platform.
- Do not store API keys, cookies, session tokens, or personal data in the plan or payloads. Use fictional `.example` URLs and no personal data in examples.
- Validation checks structure, hashes, and fields. It cannot verify that the approver is human, that the content is true, or that the target account is correct.
- Platform APIs and limits change. Draft payload shapes are intentionally simple local handoff objects, not guaranteed API request bodies. Check the current platform documentation before sending.
- `tests/publish.test.mjs` covers validation, all four platforms, the schedule block, approval invalidation after content changes, and CLI behavior. No network or credentials are used.
