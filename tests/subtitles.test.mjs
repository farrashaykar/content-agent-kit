import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkSubtitles, convertSubtitles, detectFormat, formatSrt, formatVtt, parseSrt, parseSubtitles, parseVtt } from "../tools/lib/subtitles.mjs";

const ROOT = join(import.meta.dirname, "..");
const fixture = (name) => readFileSync(join(ROOT, "tests", "fixtures", "subtitles", name), "utf8");
const cli = join(ROOT, "tools", "subtitles.mjs");

test("SRT and WebVTT parsers handle cues, line breaks, notes, and settings", () => {
  const srt = parseSrt(fixture("good.srt"));
  assert.equal(srt.length, 3);
  assert.equal(srt[0].startMs, 0);
  assert.equal(srt[0].endMs, 2000);
  assert.deepEqual(srt[1].lines, ["Seven volunteers fixed 12 lamps", "and 6 chairs on Saturday."]);
  const vttText = "WEBVTT\n\nNOTE ignore this block\n\nintro\n00:01.000 --> 00:03.500 align:start position:10%\nHello <b>there</b>\nsecond line\n";
  const vtt = parseVtt(vttText);
  assert.equal(vtt.length, 1);
  assert.equal(vtt[0].startMs, 1000);
  assert.equal(vtt[0].endMs, 3500);
  assert.equal(vtt[0].settings, "align:start position:10%");
  assert.deepEqual(vtt[0].lines, ["Hello <b>there</b>", "second line"]);
  assert.match(formatVtt(vtt), /align:start position:10%/);
  assert.match(formatSrt(vtt), /00:00:01,000 --> 00:00:03,500/);
  assert.throws(() => parseSrt("1\nnot a timing line\ntext"), /Invalid SRT timing/);
  assert.throws(() => parseVtt("not vtt\n\n00:00:01.000 --> 00:00:02.000\ntext"), /start with WEBVTT/);
  assert.throws(() => parseSubtitles("x", "ass"), /Unknown subtitle format/);
  assert.equal(detectFormat(fixture("good.srt")), "srt");
  assert.equal(detectFormat(vttText), "vtt");
  assert.equal(detectFormat(fixture("good.srt"), "captions.vtt"), "vtt");
});

test("convertSubtitles round-trips SRT and WebVTT timestamps", () => {
  const toVtt = convertSubtitles(fixture("good.srt"), "srt", "vtt");
  assert.match(toVtt.output, /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:02\.000\n/);
  const back = convertSubtitles(toVtt.output, "vtt", "srt");
  assert.match(back.output, /00:00:02,200 --> 00:00:05,700/);
  assert.equal(back.cues.length, 3);
  assert.equal(back.cues[1].lines.length, 2);
  assert.throws(() => convertSubtitles(fixture("good.srt"), "srt", "txt"), /Unknown target format/);
});

test("reading-speed checker passes good cues and flags every bad fixture rule", () => {
  const good = checkSubtitles(parseSrt(fixture("good.srt")));
  assert.equal(good.ok, true, JSON.stringify(good.findings));
  assert.equal(good.findings.length, 0);
  assert.equal(good.stats.cues, 3);
  assert.equal(good.stats.maxLinesSeen, 2);
  assert.equal(good.stats.maxLineCharsSeen, 31);
  assert.ok(good.stats.maxCps <= 17);
  const bad = checkSubtitles(parseSrt(fixture("bad.srt")));
  assert.equal(bad.ok, false);
  const rules = new Set(bad.findings.map((finding) => finding.rule));
  for (const rule of ["max_line_chars", "reading_speed", "min_duration", "overlap", "max_lines", "timing_order", "number_unit_split"]) assert.ok(rules.has(rule), rule);
  assert.equal(bad.findings.find((finding) => finding.rule === "number_unit_split").severity, "warn");
  const warning = checkSubtitles(parseSrt(fixture("warning.srt")));
  assert.equal(warning.ok, true);
  assert.deepEqual(warning.findings.map((finding) => finding.rule), ["number_unit_split"]);
  assert.equal(checkSubtitles(parseSrt(fixture("good.srt")), { maxCps: 10 }).findings.some((finding) => finding.rule === "reading_speed"), true);
  assert.equal(checkSubtitles(parseSrt(fixture("good.srt")), { maxLineChars: 20 }).findings.some((finding) => finding.rule === "max_line_chars"), true);
  assert.equal(checkSubtitles([]).findings[0].rule, "empty");
});

test("subtitles CLI checks, respects --strict, and converts with --out", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-subtitles-test-"));
  try {
    const good = spawnSync(process.execPath, [cli, "check", join(ROOT, "tests", "fixtures", "subtitles", "good.srt"), "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(good.status, 0, good.stderr);
    const goodJson = JSON.parse(good.stdout);
    assert.equal(goodJson.ok, true);
    assert.equal(goodJson.format, "srt");
    const bad = spawnSync(process.execPath, [cli, "check", join(ROOT, "tests", "fixtures", "subtitles", "bad.srt"), "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.equal(JSON.parse(bad.stdout).ok, false);
    const warningPath = join(ROOT, "tests", "fixtures", "subtitles", "warning.srt");
    const normal = spawnSync(process.execPath, [cli, "check", warningPath], { cwd: ROOT, encoding: "utf8" });
    assert.equal(normal.status, 0);
    assert.match(normal.stdout, /Result: PASS/);
    const strict = spawnSync(process.execPath, [cli, "check", warningPath, "--strict"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(strict.status, 1);
    assert.match(strict.stdout, /Result: FAIL \(strict\)/);
    const vtt = join(dir, "captions.vtt");
    const converted = spawnSync(process.execPath, [cli, "convert", join(ROOT, "tests", "fixtures", "subtitles", "good.srt"), "--to", "vtt", "--out", vtt, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(converted.status, 0, converted.stderr);
    const convertedJson = JSON.parse(converted.stdout);
    assert.equal(convertedJson.from, "srt");
    assert.equal(convertedJson.to, "vtt");
    assert.equal(convertedJson.cues, 3);
    assert.match(readFileSync(vtt, "utf8"), /^WEBVTT/);
    const back = join(dir, "back.srt");
    const roundtrip = spawnSync(process.execPath, [cli, "convert", vtt, "--out", back], { cwd: ROOT, encoding: "utf8" });
    assert.equal(roundtrip.status, 0, roundtrip.stderr);
    assert.match(readFileSync(back, "utf8"), /00:00:02,200 --> 00:00:05,700/);
    const invalid = join(dir, "broken.srt");
    writeFileSync(invalid, "1\nnot a time\ntext\n");
    const broken = spawnSync(process.execPath, [cli, "check", invalid], { cwd: ROOT, encoding: "utf8" });
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /Invalid SRT timing/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
