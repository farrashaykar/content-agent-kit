import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkText, compareFacts, validateBrief, validateSourcesLedger, validateWorkspace } from "../tools/lib/workspace.mjs";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "tools", "kit.mjs");
const EN = join(ROOT, "examples", "en", "community-repair");
const ID = join(ROOT, "examples", "id", "balai-perbaikan");
const tempCopy = (source) => {
  const dir = mkdtempSync(join(tmpdir(), "kit-ws-"));
  const target = join(dir, "workspace");
  cpSync(source, target, { recursive: true });
  return { dir, target };
};

test("both full example workspaces validate cleanly", () => {
  for (const workspace of [EN, ID]) {
    const result = validateWorkspace(workspace);
    assert.deepEqual(result.errors, [], `${workspace}: ${result.errors.join("; ")}`);
    assert.equal(result.ok, true);
    assert.equal(result.outputs.length, 7);
    assert.ok(result.outputs.every((output) => output.ok && output.notJustX.score === 0 && output.notJustX.findings.length === 0));
    assert.equal(result.sources.claims, 12);
  }
});

test("validate CLI prints a readable report and --json matches the library", () => {
  const human = spawnSync(process.execPath, [CLI, "validate", EN], { cwd: ROOT, encoding: "utf8" });
  assert.equal(human.status, 0, human.stderr);
  assert.match(human.stdout, /^ok: workspace/);
  assert.match(human.stdout, /slop score 0; findings 0/);
  const machine = spawnSync(process.execPath, [CLI, "validate", ID, "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(machine.status, 0, machine.stderr);
  const data = JSON.parse(machine.stdout);
  assert.equal(data.ok, true);
  assert.equal(data.outputs.length, 7);
});

test("an unverified claim blocks validation", () => {
  const { dir, target } = tempCopy(EN);
  try {
    const file = join(target, "sources.json");
    const ledger = JSON.parse(readFileSync(file, "utf8"));
    ledger.claims[0].status = "unverified";
    writeFileSync(file, JSON.stringify(ledger, null, 2));
    const result = validateWorkspace(target);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((error) => /unverified/.test(error)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("QA decision other than PASS blocks validation, while Indonesian LULUS passes", () => {
  const { dir, target } = tempCopy(ID);
  try {
    const file = join(target, "qa.md");
    const original = readFileSync(file, "utf8");
    writeFileSync(file, original.replace("Keputusan: LULUS", "Keputusan: REVISI"));
    assert.ok(validateWorkspace(target).errors.some((error) => /not PASS/.test(error)));
    writeFileSync(file, original);
    assert.equal(validateWorkspace(target).ok, true);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("unresolved gaps, leftover chat wrappers, and missing files block validation", () => {
  const { dir, target } = tempCopy(EN);
  try {
    const final = join(target, "final.md");
    const original = readFileSync(final, "utf8");
    writeFileSync(final, `${original}\n\n[fill in: missing detail]\n`);
    assert.ok(validateWorkspace(target).errors.some((error) => /unresolved gap/.test(error)));
    writeFileSync(final, `Here is a draft of your post:\n\n${original}`);
    assert.ok(validateWorkspace(target).errors.some((error) => /blocker/.test(error)));
    writeFileSync(final, original);
    unlinkSync(join(target, "outline.md"));
    assert.ok(validateWorkspace(target).errors.some((error) => /missing required file: outline\.md/.test(error)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("repurposed files fail validation when their own format contract breaks", () => {
  const { dir, target } = tempCopy(EN);
  try {
    writeFileSync(join(target, "repurpose", "newsletter.md"), "## Body\n\nOnly a body without subject or preview.\n");
    const result = validateWorkspace(target);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((error) => /repurpose\/newsletter\.md: Missing section/.test(error)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("brief validation accepts English and Indonesian headings and rejects comments or gaps", () => {
  const en = validateBrief("## Objective\nShip it.\n## Audience\nBusy editors.\n## Format and channel\nArticle on blog.\n## Language and register\nEnglish, neutral.\n## Core message\nOne point.\n## Evidence and sources\nSource s1.\n## Call to action\nNone.\n## Constraints\nKeep numbers.\n## Success signal\nReplies.\n");
  assert.deepEqual(en.errors, []);
  const id = validateBrief("## Tujuan\nTerbit.\n## Audiens\nWarga.\n## Format dan kanal\nArtikel di blog.\n## Bahasa dan register\nIndonesia, netral.\n## Gagasan utama\nSatu poin.\n## Bukti dan sumber\ns1.\n## Ajakan\nTidak ada.\n## Batasan\nAngka tetap.\n## Ukuran keberhasilan\nKunjungan.\n");
  assert.deepEqual(id.errors, []);
  const empty = validateBrief("# Brief\n\n## Objective\n<!-- fill me -->\n\n## Audience\n[fill in: who?]\n");
  assert.ok(empty.errors.some((error) => /empty or still only a placeholder/.test(error)));
  assert.ok(empty.errors.some((error) => /unresolved placeholder/.test(error)));
  assert.ok(empty.errors.some((error) => /missing required section/.test(error)));
});

test("source ledger validation catches schema, license, url, status, and reference problems", () => {
  const base = () => ({
    schema: 1,
    sources: [{ id: "s1", title: "Log", publisher: "", url: "", published: "", accessed: "2026-03-07", kind: "primary", license: "User-provided", status: "provided", privacy: "private" }],
    claims: [{ id: "c1", text: "A fact.", type: "fact", source_ids: ["s1"], status: "user-provided" }],
  });
  assert.deepEqual(validateSourcesLedger(base()).errors, []);
  const bad = base();
  bad.schema = 2;
  bad.sources.push({ ...bad.sources[0], id: "s1" });
  bad.sources[0].license = "unknown";
  bad.sources[0].url = "not-a-url";
  bad.claims.push({ id: "c2", text: "Unchecked.", type: "number", source_ids: ["missing"], status: "unverified" });
  const result = validateSourcesLedger(bad);
  for (const pattern of [/schema must be 1/, /duplicate source id/, /license must name a clear license/, /url must start with http/, /unknown source: missing/, /still unverified/]) assert.ok(result.errors.some((error) => pattern.test(error)), `${pattern}: ${result.errors.join(" | ")}`);
  const closed = base();
  closed.sources[0].status = "not-opened";
  delete closed.sources[0].accessed;
  closed.sources[0].url = "https://example.org/report";
  assert.ok(validateSourcesLedger(closed).errors.some((error) => /not-opened/.test(error)));
  const abstractOnly = base();
  abstractOnly.sources[0].status = "abstract-only";
  abstractOnly.sources[0].license = "CC-BY-4.0";
  abstractOnly.sources[0].privacy = "public";
  abstractOnly.claims[0].status = "verified";
  const warning = validateSourcesLedger(abstractOnly);
  assert.deepEqual(warning.errors, []);
  assert.ok(warning.warnings.some((entry) => /abstract only/.test(entry)));
});

test("compareFacts ignores connector-only name boundary merges and splits but keeps real name changes", () => {
  const merged = compareFacts(
    "Buses connect Oak Station to Riverside Clinic every 20 minutes; they carry 1,800 passengers.",
    "Buses connect Oak Station and Riverside Clinic every 20 minutes; they carry 1,800 passengers.",
  );
  assert.equal(merged.changed, 0);
  assert.equal(merged.ignoredNameBoundaries, 1);
  const split = compareFacts(
    "The route links Oak Station and Riverside Clinic every day.",
    "The route links Oak Station to Riverside Clinic every day.",
  );
  assert.equal(split.changed, 0);
  assert.equal(split.ignoredNameBoundaries, 1);
  const newName = compareFacts(
    "Buses connect Oak Station to Riverside Clinic every 20 minutes.",
    "Buses connect Oak Station, Riverside Clinic, and Harbor Hospital every 20 minutes.",
  );
  assert.ok(newName.changed >= 1);
  const missingName = compareFacts(
    "Buses connect Oak Station and Riverside Clinic every 20 minutes.",
    "Buses connect Oak Station every 20 minutes.",
  );
  assert.ok(missingName.changed >= 1);
  const changedNumber = compareFacts("We sold 40 loaves on Monday.", "We sold 50 loaves on Monday.");
  assert.ok(changedNumber.changed >= 1);
});

test("script style inspection ignores bracketed stage directions", () => {
  const script = "## Hook\n\n[On screen: one, two, and three.] A desk lamp clicks on for the first time in three years.\n\n## Body\n\nWe fixed nine of thirteen items on Saturday, and four owners left with a clear answer about the part that stopped the repair at the bench.\n\n## CTA\n\nBring one item to the hall next month.";
  const result = checkText({ text: script, format: "script", mode: "content" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.notJustX.findings, []);
});
