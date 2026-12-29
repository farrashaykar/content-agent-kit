import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { formatAnalyticsReview, importAnalytics, normalizeAnalyticsRecords, parseCsv, reviewAnalytics } from "../tools/lib/analytics.mjs";

const ROOT = join(import.meta.dirname, "..");
const cli = join(ROOT, "tools", "analytics.mjs");
const CSV = `post_id,platform,format,published_at,collected_at,impressions,reach,engagements,clicks,sample_size
p1,linkedin,caption,2026-12-01,2026-12-10,1000,800,64,20,40
p2,linkedin,caption,2026-12-05,2026-12-10,2000,1600,80,25,20
p3,linkedin,article,2026-12-06,2026-12-10,5000,4000,200,80,50
p4,x,caption,2026-12-07,2026-12-10,900,0,40,5,10
`;

test("CSV parser handles quotes, escaped quotes, and ragged rows", () => {
  const parsed = parseCsv('name,note\r\n"Smith, J","said ""hi"""\r\n');
  assert.deepEqual(parsed.headers, ["name", "note"]);
  assert.deepEqual(parsed.records, [{ name: "Smith, J", note: 'said "hi"' }]);
  assert.throws(() => parseCsv('a,b\n"unclosed'), /unclosed quoted field/);
  assert.throws(() => parseCsv(""), /empty/);
  assert.throws(() => parseCsv("a,a\n1,2\n"), /duplicate column/);
  assert.throws(() => parseCsv("a,b\n1\n"), /row 2 has 1 cells; expected 2/);
});

test("analytics import accepts aggregate CSV and JSON and rejects personal-data columns", () => {
  const dataset = importAnalytics({ text: CSV, file: "export.csv" });
  assert.equal(dataset.schema, 1);
  assert.equal(dataset.posts.length, 4);
  assert.equal(dataset.posts[0].platform, "linkedin");
  assert.equal(dataset.posts[0].metrics.engagements, 64);
  assert.equal(dataset.warnings.length, 2);
  assert.deepEqual(dataset.warnings.map((warning) => warning.post_id), ["p2", "p4"]);
  assert.ok(dataset.warnings.every((warning) => warning.rule === "small_sample"));
  assert.deepEqual(dataset.columns, ["post_id", "platform", "format", "published_at", "collected_at", "impressions", "reach", "engagements", "clicks", "sample_size"]);
  const json = importAnalytics({ text: JSON.stringify({ posts: [{ post_id: "j1", platform: "cms", format: "article", published_at: "2026-12-02", views: 120 }] }), file: "export.json" });
  assert.equal(json.posts[0].metrics.views, 120);
  assert.throws(() => importAnalytics({ text: "post_id,platform,format,published_at,email\np1,x,thread,2026-12-01,a@b.co\n" }), /column not allowed: email/);
  assert.throws(() => importAnalytics({ text: "post_id,platform,format,published_at,engagements\np1,x,thread,2026-12-01,-5\n" }), /non-negative number/);
  assert.throws(() => importAnalytics({ text: "post_id,platform,format,published_at,engagements\np1,x,thread,not-a-date,5\n" }), /published_at must be an ISO date/);
  assert.throws(() => importAnalytics({ text: "post_id,platform,format,published_at\np1,x,thread,2026-12-01\n" }), /add at least one aggregate metric/);
  assert.throws(() => importAnalytics({ text: JSON.stringify([{ post_id: "a@b.co", platform: "x", format: "thread", published_at: "2026-12-01", impressions: 1 }]) }), /looks like an email|email address/);
  assert.throws(() => normalizeAnalyticsRecords([{ post_id: "p1", platform: "x", format: "thread", published_at: "2026-12-01", impressions: "many" }]), /impressions must be a non-negative number/);
  assert.throws(() => importAnalytics({ text: "{bad", file: "x.json" }), /JSON is invalid/);
  assert.throws(() => importAnalytics({ text: "{}", file: "x.json" }), /must be an array of rows/);
});

test("review groups similar posts and marks small samples or small groups as clues only", () => {
  const dataset = importAnalytics({ text: CSV, file: "export.csv" });
  const review = reviewAnalytics(dataset);
  assert.equal(review.ok, true);
  assert.equal(review.groups.length, 3);
  const caption = review.groups.find((group) => group.platform === "linkedin" && group.format === "caption");
  assert.equal(caption.postCount, 2);
  assert.equal(caption.clueOnly, true);
  assert.ok(caption.clueReasons.some((reason) => /only 2 comparable posts/.test(reason)));
  assert.ok(caption.clueReasons.some((reason) => /sample_size below 30 on 1 post/.test(reason)));
  assert.equal(caption.medianEngagementRate, 0.065);
  const p1 = caption.posts.find((post) => post.post_id === "p1");
  const p2 = caption.posts.find((post) => post.post_id === "p2");
  assert.equal(p1.engagementRate, 0.08);
  assert.equal(p1.smallSample, false);
  assert.equal(p2.engagementRate, 0.05);
  assert.equal(p2.smallSample, true);
  assert.equal(p1.vsGroupMedian, 0.015);
  assert.equal(p2.vsGroupMedian, -0.015);
  const xPost = review.groups.find((group) => group.platform === "x").posts[0];
  assert.equal(xPost.denominatorSource, "impressions");
  assert.equal(xPost.denominator, 900);
  assert.equal(xPost.engagementRate, 0.0444);
  const markdown = formatAnalyticsReview(review, "markdown");
  assert.match(markdown, /^# Performance review/);
  assert.match(markdown, /linkedin \/ caption \(2 posts\)/);
  assert.match(markdown, /clue only/);
  assert.match(markdown, /20 \(small\)/);
  const text = formatAnalyticsReview(review, "text");
  assert.match(text, /^Performance review: 4 post\(s\)/);
  assert.match(text, /\[linkedin \/ caption\] posts=2 median=6\.50%/);
  assert.throws(() => formatAnalyticsReview(review, "csv"), /Unknown review format/);
  assert.throws(() => reviewAnalytics({ posts: [] }), /no posts/);
});

test("analytics CLI imports, reviews, and writes local files", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-analytics-test-"));
  try {
    const csv = join(dir, "export.csv");
    const normalized = join(dir, "normalized.json");
    const reviewFile = join(dir, "review.md");
    writeFileSync(csv, CSV);
    const imported = spawnSync(process.execPath, [cli, "import", csv, "--out", normalized, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(imported.status, 0, imported.stderr);
    const importJson = JSON.parse(imported.stdout);
    assert.equal(importJson.ok, true);
    assert.equal(importJson.posts.length, 4);
    assert.equal(importJson.out, normalized);
    assert.equal(JSON.parse(readFileSync(normalized, "utf8")).schema, 1);
    const reviewed = spawnSync(process.execPath, [cli, "review", normalized, "--out", reviewFile, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(reviewed.status, 0, reviewed.stderr);
    const reviewJson = JSON.parse(reviewed.stdout);
    assert.equal(reviewJson.ok, true);
    assert.equal(reviewJson.review.groups.length, 3);
    assert.match(readFileSync(reviewFile, "utf8"), /# Performance review/);
    const textReview = spawnSync(process.execPath, [cli, "review", normalized, "--format", "text", "--min-group-posts", "2"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(textReview.status, 0, textReview.stderr);
    assert.match(textReview.stdout, /\[linkedin \/ caption\] posts=2 median=6\.50%/);
    const badCsv = join(dir, "bad.csv");
    writeFileSync(badCsv, "post_id,platform,format,published_at,email\np1,x,thread,2026-12-01,a@b.co\n");
    const failed = spawnSync(process.execPath, [cli, "import", badCsv], { cwd: ROOT, encoding: "utf8" });
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /not allowed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("analytics review and channel policy templates cover both languages and all channels", () => {
  const channels = JSON.parse(readFileSync(join(ROOT, "skills", "content-agent-kit", "config", "channels.json"), "utf8")).channels;
  for (const [language, marker, word] of [["en", "[fill in:", "clue"], ["id", "[isi:", "petunjuk"]]) {
    const checklist = readFileSync(join(ROOT, "templates", language, "publishing", "channel-policy-checklist.md"), "utf8");
    const review = readFileSync(join(ROOT, "templates", language, "analytics", "performance-review.md"), "utf8");
    assert.match(checklist, /Last reviewed|Terakhir ditinjau/);
    assert.ok(checklist.includes(marker));
    for (const [key, entry] of Object.entries(channels)) {
      assert.ok(checklist.includes(`\`${key}\``), `${language} checklist misses key ${key}`);
      if (language === "en") assert.ok(checklist.includes(entry.name), `${language} checklist misses channel name ${entry.name}`);
    }
    assert.ok(review.includes(marker));
    assert.match(review, /sample_size/);
    assert.match(review, /30/);
    assert.match(review.toLowerCase(), new RegExp(word));
  }
});
