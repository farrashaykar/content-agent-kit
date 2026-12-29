import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { creditSheet, formatCreditSheet, validateVideoPlan } from "../tools/lib/video.mjs";
import { lintDesign } from "../tools/lib/design.mjs";
import { findBrowser } from "../tools/lib/browser.mjs";
import { auditHtml } from "../tools/render.mjs";

const ROOT = join(import.meta.dirname, "..");
const PLAN = join(ROOT, "templates", "video", "video-plan.json");
const TIMELINE = join(ROOT, "templates", "video", "html-timeline", "index.html");
const cli = join(ROOT, "tools", "video.mjs");
const plan = () => JSON.parse(readFileSync(PLAN, "utf8"));
const browser = findBrowser();

test("video plan validation passes the template and checks scenes, assets, credits, and licenses", () => {
  assert.deepEqual(validateVideoPlan(plan()), []);
  assert.ok(validateVideoPlan(null).some((problem) => /JSON object/.test(problem)));
  const checks = [
    [(p) => { p.schema = 2; }, /schema must be 1/],
    [(p) => { p.title = ""; }, /title must be a non-empty string/],
    [(p) => { p.scenes[1].startSec = 5; }, /overlaps previous scene s1/],
    [(p) => { p.scenes[0].startSec = 5; p.scenes[0].endSec = 10; p.scenes[1].startSec = 3; p.scenes[1].endSec = 4; }, /out of order or overlaps/],
    [(p) => { p.scenes[0].endSec = 0; }, /endSec must be after startSec/],
    [(p) => { p.scenes[1].id = "s1"; }, /duplicate id/],
    [(p) => { p.scenes[0].visual = ""; }, /visual must be a non-empty string/],
    [(p) => { p.scenes[0].assets = ["missing-asset"]; }, /references unknown asset "missing-asset"/],
    [(p) => { p.assets[0].author = ""; }, /missing field "author"/],
    [(p) => { p.assets[0].license_code = "by-nc"; }, /conservative allowlist/],
    [(p) => { p.credits = []; }, /used in a scene but has no credit entry/],
    [(p) => { p.credits[0].asset_id = "missing"; }, /references unknown asset "missing"/],
    [(p) => { p.credits[0].placement = "billboard"; }, /placement must be one of/],
    [(p) => { p.credits[0].text = 'Photo: "Repair table", CC BY 4.0'; }, /must name the author "J. Rivera"/],
    [(p) => { p.credits[0].text = "Photo: J. Rivera, via Openverse"; }, /must include the license "CC BY 4.0"/],
    [(p) => { p.credits.push({ ...p.credits[0] }); }, /duplicate placement/],
  ];
  for (const [mutate, pattern] of checks) {
    const bad = plan();
    mutate(bad);
    const problems = validateVideoPlan(bad);
    assert.ok(problems.some((problem) => pattern.test(problem)), `${pattern}: ${problems.join(" | ")}`);
  }
  const shareAlike = plan();
  shareAlike.assets[0].license = "CC BY-SA 4.0";
  shareAlike.assets[0].license_code = "by-sa";
  shareAlike.credits[0].text = 'Photo: J. Rivera, "Repair table at the hall", CC BY-SA 4.0, via Openverse';
  assert.ok(validateVideoPlan(shareAlike).some((problem) => /allow-share-alike/.test(problem)));
  assert.deepEqual(validateVideoPlan(shareAlike, { allowShareAlike: true }), []);
});

test("credit sheet includes only used assets with credit lines, license, and source", () => {
  const sheet = creditSheet(plan());
  assert.equal(sheet.title, "Repair clinic explainer");
  assert.equal(sheet.entries.length, 1);
  assert.equal(sheet.entries[0].asset_id, "openverse-example-001");
  assert.equal(sheet.entries[0].author, "J. Rivera");
  assert.deepEqual(sheet.entries[0].credits, [{ placement: "description", text: 'Photo: J. Rivera, "Repair table at the hall", CC BY 4.0, via Openverse' }]);
  const markdown = formatCreditSheet(sheet, "markdown");
  assert.match(markdown, /^# Credits: Repair clinic explainer/);
  assert.match(markdown, /Photo: J\. Rivera/);
  assert.match(markdown, /License: CC BY 4\.0 \(https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/\)/);
  assert.match(markdown, /Source: https:\/\/example\.org\/photos\/repair-table/);
  const text = formatCreditSheet(sheet, "text");
  assert.match(text, /^Credits for Repair clinic explainer\n\[description\] Photo: J\. Rivera/);
  assert.throws(() => formatCreditSheet(sheet, "csv"), /Unknown credit format/);
  assert.throws(() => creditSheet({ schema: 1, title: "x", language: "en", scenes: [], assets: [], credits: [] }), /Invalid video plan/);
});

test("video CLI validates plans and writes markdown or text credit sheets", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-video-test-"));
  try {
    const validateRun = spawnSync(process.execPath, [cli, "validate", PLAN, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(validateRun.status, 0, validateRun.stderr);
    const validated = JSON.parse(validateRun.stdout);
    assert.equal(validated.ok, true);
    assert.equal(validated.scenes, 2);
    assert.deepEqual(validated.usedAssets, ["openverse-example-001"]);
    const mdOut = join(dir, "CREDITS.md");
    const creditsRun = spawnSync(process.execPath, [cli, "credits", PLAN, "--format", "markdown", "--out", mdOut, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(creditsRun.status, 0, creditsRun.stderr);
    const creditsJson = JSON.parse(creditsRun.stdout);
    assert.equal(creditsJson.out, mdOut);
    assert.equal(creditsJson.sheet.entries.length, 1);
    assert.match(readFileSync(mdOut, "utf8"), /^# Credits: Repair clinic explainer/);
    const textRun = spawnSync(process.execPath, [cli, "credits", PLAN, "--format", "text"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(textRun.status, 0, textRun.stderr);
    assert.match(textRun.stdout, /^Credits for Repair clinic explainer/);
    const badFile = join(dir, "bad-plan.json");
    const bad = plan();
    bad.credits = [];
    writeFileSync(badFile, `${JSON.stringify(bad)}\n`);
    const failed = spawnSync(process.execPath, [cli, "validate", badFile], { cwd: ROOT, encoding: "utf8" });
    assert.equal(failed.status, 1);
    assert.match(failed.stdout, /Result: FAIL/);
    assert.match(failed.stdout, /used in a scene but has no credit entry/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("video HTML timeline template passes design lint and browser checks", { skip: browser ? false : "no Chromium-family browser installed in this environment" }, () => {
  const text = readFileSync(TIMELINE, "utf8");
  const lint = lintDesign(text, { file: "templates/video/html-timeline/index.html" });
  assert.equal(lint.ok, true, JSON.stringify(lint.findings));
  assert.equal(lint.errorCount + lint.warningCount, 0);
  assert.doesNotMatch(text, /Farras|Haykar|farrashaykar/i);
  assert.doesNotMatch(text, /(?:src|href)\s*=\s*["']https?:/i);
  assert.match(text, /\[fill in:/);
  const audit = auditHtml({ input: TIMELINE, width: 1280, height: 720, mode: "png", browser });
  assert.equal(audit.ok, true, JSON.stringify(audit.checks));
});
