#!/usr/bin/env node
// Freeze the official held-out test set with SHA-256 hashes.
//   node evals/freeze.mjs           write evals/test-lock.json
//   node evals/freeze.mjs --check   verify the lock without writing
// Change the official test set only on purpose. Tuning against it is not allowed; see CONTRIBUTING.md.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const ROOT = join(import.meta.dirname, "..");
export const TEST_DIR = join(ROOT, "evals", "cases", "test");
export const LOCK_FILE = join(ROOT, "evals", "test-lock.json");

export function computeTestFiles() {
  return Object.fromEntries(readdirSync(TEST_DIR).filter((name) => name.endsWith(".json")).sort().map((name) => [name, createHash("sha256").update(readFileSync(join(TEST_DIR, name))).digest("hex")]));
}

export function checkLock() {
  if (!existsSync(LOCK_FILE)) return { ok: false, problems: ["evals/test-lock.json is missing"] };
  const lock = JSON.parse(readFileSync(LOCK_FILE, "utf8"));
  const current = computeTestFiles();
  const expected = lock.files ?? {};
  const problems = [];
  for (const file of Object.keys(expected)) if (!(file in current)) problems.push(`test case removed since lock: ${file}`);
  for (const file of Object.keys(current)) {
    if (!(file in expected)) problems.push(`test case added after lock: ${file}`);
    else if (current[file] !== expected[file]) problems.push(`test case changed since lock: ${file}`);
  }
  return { ok: problems.length === 0, problems, lock, current };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--check")) {
    const result = checkLock();
    if (result.ok) console.log(`test set locked: ${Object.keys(result.current).length} cases`);
    else { for (const problem of result.problems) console.error(problem); process.exitCode = 1; }
  } else {
    const files = computeTestFiles();
    if (!Object.keys(files).length) { console.error("No test cases found in evals/cases/test"); process.exit(1); }
    const lock = { schema: 1, lockedAt: new Date().toISOString().slice(0, 10), policy: "Official held-out set. Tune only on evals/cases/practice. Any change here must update this lock and explain why in the pull request.", files };
    writeFileSync(LOCK_FILE, `${JSON.stringify(lock, null, 2)}\n`);
    console.log(`locked ${Object.keys(files).length} test cases in evals/test-lock.json`);
  }
}
