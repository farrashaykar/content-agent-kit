import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { approvePost, buildDraftPayload, buildDraftPayloads, contentSha256, validatePublishPlan } from "../tools/lib/publish.mjs";

const ROOT = join(import.meta.dirname, "..");
const PLAN = join(ROOT, "templates", "publishing", "publish-plan.json");
const SAMPLE = join(ROOT, "templates", "publishing", "sample-post.md");
const cli = join(ROOT, "tools", "publish.mjs");
const sample = () => readFileSync(SAMPLE, "utf8");
const plan = () => JSON.parse(readFileSync(PLAN, "utf8"));
const contentFor = (p, text = sample()) => Object.fromEntries(p.posts.map((post) => [post.id, text]));

test("draft publishing plan validates and schedules are blocked without per-post approval", () => {
  const base = plan();
  assert.deepEqual(validatePublishPlan(base, { content: contentFor(base) }), []);
  const scheduled = plan();
  scheduled.posts[0].action = "schedule";
  scheduled.posts[0].scheduledAt = "2026-12-30T09:00:00Z";
  let problems = validatePublishPlan(scheduled, { content: contentFor(scheduled) });
  assert.ok(problems.some((problem) => /scheduling is blocked without explicit per-post approval/.test(problem)));
  const approved = approvePost(scheduled, { postId: "buffer-01", by: "Example Reviewer", at: "2026-12-29T08:00:00Z", content: sample() });
  assert.deepEqual(validatePublishPlan(approved, { content: contentFor(approved) }), []);
  const edited = validatePublishPlan(approved, { content: { ...contentFor(approved), "buffer-01": `${sample()} Edited.` } });
  assert.ok(edited.some((problem) => /approval hash does not match the current content/.test(problem)));
  assert.equal(approved.posts[0].approval.content_sha256, contentSha256(sample()));
  assert.throws(() => approvePost(scheduled, { postId: "missing", by: "Reviewer", at: "2026-12-29T08:00:00Z", content: sample() }), /Unknown post id/);
  assert.throws(() => approvePost(scheduled, { postId: "buffer-01", by: "", at: "2026-12-29T08:00:00Z", content: sample() }), /requires --by/);
});

test("draft plan validation catches schema, metadata, path, and approval field errors", () => {
  const mutations = [
    [(p) => { p.schema = 2; }, /schema must be 1/],
    [(p) => { p.posts = []; }, /posts must be a non-empty array/],
    [(p) => { p.posts[1].id = "buffer-01"; }, /duplicate id/],
    [(p) => { p.posts[0].id = "../bad"; }, /id must use letters/],
    [(p) => { p.posts[0].platform = "mastodon"; }, /platform must be one of/],
    [(p) => { p.posts[0].action = "publish"; }, /action must be draft or schedule/],
    [(p) => { p.posts[0].contentFile = "../secret.md"; }, /contentFile must be a relative path/],
    [(p) => { delete p.posts[1].metadata.subject; }, /newsletter metadata.subject/],
    [(p) => { delete p.posts[2].metadata.title; }, /CMS metadata.title/],
    [(p) => { p.posts[3].metadata.tags = "repair"; }, /YouTube metadata.tags/],
  ];
  for (const [mutate, pattern] of mutations) {
    const bad = plan();
    mutate(bad);
    const problems = validatePublishPlan(bad, { content: contentFor(bad) });
    assert.ok(problems.some((problem) => pattern.test(problem)), `${pattern}: ${problems.join(" | ")}`);
  }
  const missing = plan();
  assert.ok(validatePublishPlan(missing, { content: {} }).some((problem) => /content file could not be read/.test(problem)));
  const scheduled = plan();
  scheduled.posts[0] = { ...scheduled.posts[0], action: "schedule", scheduledAt: "tomorrow", approval: { approved_by: "", approved_at: "soon", content_sha256: "abc" } };
  const problems = validatePublishPlan(scheduled, { content: contentFor(scheduled) });
  for (const pattern of [/scheduledAt must be an ISO datetime/, /approved_by must name/, /approved_at must be an ISO datetime/, /content_sha256 must be a SHA-256/]) {
    assert.ok(problems.some((problem) => pattern.test(problem)), `${pattern}: ${problems.join(" | ")}`);
  }
});

test("draft payloads are local-only and shaped per platform", () => {
  const base = plan();
  const payloads = buildDraftPayloads(base, { content: contentFor(base) });
  assert.equal(payloads.length, 4);
  for (const payload of payloads) {
    assert.equal(payload.status, "draft");
    assert.equal(payload.delivery, "local_payload_only");
    assert.equal(payload.scheduled_at, null);
    assert.equal(payload.approval, null);
    assert.match(payload.content_sha256, /^[a-f0-9]{64}$/);
  }
  const buffer = payloads.find((item) => item.platform === "buffer");
  assert.equal(buffer.text, sample());
  assert.equal(buffer.channel, "linkedin");
  const newsletter = payloads.find((item) => item.platform === "newsletter");
  assert.equal(newsletter.subject, "Repair clinic this Saturday");
  assert.equal(newsletter.body, sample());
  assert.match(newsletter.preview, /Bring one broken thing/);
  const cms = payloads.find((item) => item.platform === "cms");
  assert.equal(cms.title, "Saturday repair clinic");
  assert.equal(cms.format, "markdown");
  const youtube = payloads.find((item) => item.platform === "youtube");
  assert.equal(youtube.privacy_status, "private");
  assert.deepEqual(youtube.tags, ["repair", "community"]);
  assert.equal(youtube.description, sample());
  const scheduled = { ...base.posts[0], action: "schedule", scheduledAt: "2026-12-30T09:00:00Z", approval: { approved_by: "Reviewer", approved_at: "2026-12-29T08:00:00Z", content_sha256: contentSha256(sample()) } };
  const payload = buildDraftPayload(scheduled, sample(), { scheduled: true });
  assert.equal(payload.status, "draft");
  assert.equal(payload.scheduled_at, "2026-12-30T09:00:00Z");
  assert.equal(payload.approval.approved_by, "Reviewer");
  assert.throws(() => buildDraftPayloads({ schema: 1, posts: [] }, { content: {} }), /blocked/);
});

test("publish CLI validates, gates schedule behind explicit approval, and writes local drafts", () => {
  const validateRun = spawnSync(process.execPath, [cli, "validate", PLAN, "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(validateRun.status, 0, validateRun.stderr);
  assert.equal(JSON.parse(validateRun.stdout).ok, true);
  const dir = mkdtempSync(join(tmpdir(), "kit-publish-test-"));
  try {
    const out = join(dir, "drafts");
    const draftRun = spawnSync(process.execPath, [cli, "draft", PLAN, "--out", out, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(draftRun.status, 0, draftRun.stderr);
    const drafted = JSON.parse(draftRun.stdout);
    assert.equal(drafted.drafts.length, 4);
    assert.equal(JSON.parse(readFileSync(join(out, "newsletter-01.json"), "utf8")).subject, "Repair clinic this Saturday");
    const postFile = join(dir, "post.md");
    writeFileSync(postFile, "First version of the post.\n");
    const planFile = join(dir, "plan.json");
    const scheduled = plan();
    scheduled.posts = [{ ...scheduled.posts[0], id: "buffer-01", action: "schedule", contentFile: "post.md", scheduledAt: "2026-12-30T09:00:00Z" }];
    writeFileSync(planFile, `${JSON.stringify(scheduled, null, 2)}\n`);
    const blocked = spawnSync(process.execPath, [cli, "validate", planFile, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(blocked.status, 1);
    assert.ok(JSON.parse(blocked.stdout).problems.some((problem) => /scheduling is blocked/.test(problem)));
    const noConfirm = spawnSync(process.execPath, [cli, "approve", planFile, "--post", "buffer-01", "--by", "Example Reviewer", "--at", "2026-12-29T08:00:00Z"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(noConfirm.status, 1);
    assert.match(noConfirm.stderr, /must be explicit/);
    const approved = spawnSync(process.execPath, [cli, "approve", planFile, "--post", "buffer-01", "--by", "Example Reviewer", "--at", "2026-12-29T08:00:00Z", "--confirm", "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(approved.status, 0, approved.stderr);
    assert.equal(JSON.parse(approved.stdout).approval.content_sha256, contentSha256("First version of the post.\n"));
    const ok = spawnSync(process.execPath, [cli, "validate", planFile, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stdout);
    const scheduledDraft = spawnSync(process.execPath, [cli, "draft", planFile, "--out", join(dir, "scheduled-drafts"), "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(scheduledDraft.status, 0, scheduledDraft.stderr);
    const payload = JSON.parse(readFileSync(join(dir, "scheduled-drafts", "buffer-01.json"), "utf8"));
    assert.equal(payload.status, "draft");
    assert.equal(payload.scheduled_at, "2026-12-30T09:00:00Z");
    assert.equal(payload.approval.approved_by, "Example Reviewer");
    writeFileSync(postFile, "Edited after approval.\n");
    const stale = spawnSync(process.execPath, [cli, "validate", planFile], { cwd: ROOT, encoding: "utf8" });
    assert.equal(stale.status, 1);
    assert.match(stale.stdout, /approval hash does not match/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
