import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { buildBarePrompt, buildComparePrompt } from "../evals/compare.mjs";
import { buildEvalPrompt } from "../evals/run.mjs";
import { loadCases } from "../evals/grade.mjs";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "evals", "compare.mjs");

test("bare prompt keeps only task and input while kit prompt adds the kit contract and skills", () => {
  const caseData = loadCases("practice", { filter: "practice-en-report" })[0];
  const bare = buildBarePrompt(caseData);
  assert.match(bare, /Write a finished piece from the supplied notes/);
  assert.ok(bare.includes(caseData.prompt));
  assert.ok(bare.includes(caseData.input));
  for (const marker of ["not-just-x", "## Format contract", "## Channel profile", "## Core workflow skill", "## Anti-slop and humanizer skill"]) assert.equal(bare.includes(marker), false, marker);
  const kit = buildComparePrompt(caseData, "kit");
  assert.equal(kit, buildEvalPrompt(caseData));
  assert.match(kit, /## Format contract/);
  assert.match(kit, /## Anti-slop and humanizer skill/);
  assert.match(kit, /## Core workflow skill/);
  assert.ok(kit.length > bare.length * 2);
  const editCase = loadCases("practice", { filter: "practice-en-caption-edit" })[0];
  assert.match(buildBarePrompt(editCase), /Edit the supplied draft into a finished piece/);
  assert.match(buildBarePrompt(editCase), /## Draft to edit/);
  assert.throws(() => buildComparePrompt(caseData, "other"), /Unknown condition/);
});

test("compare CLI dry-run works on practice cases and refuses test ids or missing cases", () => {
  const dry = spawnSync(process.execPath, [CLI, "--cases", "practice-en-report,practice-id-article", "--dry-run", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(dry.status, 0, dry.stderr);
  const rows = JSON.parse(dry.stdout);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].id, "practice-en-report");
  assert.ok(rows[0].kitChars > rows[0].bareChars);
  assert.equal(rows[0].kitPromptPrefix.includes("## Format contract"), false);
  assert.match(rows[0].kitPromptPrefix, /evaluation task for content-agent-kit/);
  const testCase = spawnSync(process.execPath, [CLI, "--cases", "test-en-report", "--dry-run"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(testCase.status, 1);
  assert.match(testCase.stderr, /Unknown practice case: test-en-report/);
  const missing = spawnSync(process.execPath, [CLI, "--dry-run"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /--cases is required/);
  const help = spawnSync(process.execPath, [CLI, "--help"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Practice cases only/);
});
