#!/usr/bin/env node
// Grade one output file against one evaluation case, without a model.
//   node evals/score.mjs <case-id> <output-file> [--split practice|test] [--official] [--json]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gradeOutput, loadCases } from "./grade.mjs";

const args = process.argv.slice(2);
const json = args.includes("--json");
const official = args.includes("--official");
const splitAt = args.indexOf("--split");
const split = splitAt >= 0 ? args[splitAt + 1] : "practice";
const positional = args.filter((arg, index) => !arg.startsWith("--") && (splitAt < 0 || index !== splitAt + 1));
const [caseId, outputFile] = positional;

if (!caseId || !outputFile) {
  console.error("Usage: node evals/score.mjs <case-id> <output-file> [--split practice|test] [--official] [--json]");
  process.exit(1);
}
if (!["practice", "test"].includes(split)) { console.error("--split must be practice or test"); process.exit(1); }
if (split === "test" && !official) { console.error("The official test split needs --official."); process.exit(1); }

try {
  const found = loadCases(split, { filter: caseId }).filter((item) => item.id === caseId);
  if (found.length !== 1) throw new Error(`Case "${caseId}" not found in ${split}`);
  const output = readFileSync(resolve(outputFile), "utf8");
  const result = gradeOutput(found[0], output);
  if (json) console.log(JSON.stringify({ case: found[0].id, split, file: resolve(outputFile), ...result }, null, 2));
  else {
    console.log(`${result.pass ? "PASS" : "FAIL"} ${found[0].id} (${result.score})`);
    for (const check of result.checks) console.log(`  ${check.pass ? "ok" : "FAIL"} ${check.name}: ${check.detail}`);
    console.log(`  not-just-x score: ${result.stats.notJustXScore}, rules: ${result.stats.findingRules.join(", ") || "none"}`);
  }
  if (!result.pass) process.exitCode = 1;
} catch (error) {
  console.error(`score: ${error.message}`);
  process.exitCode = 1;
}
