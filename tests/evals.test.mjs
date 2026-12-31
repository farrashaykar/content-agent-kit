import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { checkLock, computeTestFiles } from "../evals/freeze.mjs";
import { gradeOutput, loadCases, normalizeForFact, normalizeForMatch, validateCaseDefinition } from "../evals/grade.mjs";
import { CHANNELS, FORMAT_KEYS } from "../tools/lib/formats.mjs";

const ROOT = join(import.meta.dirname, "..");
const CORE = ["caption", "thread", "newsletter", "article", "email", "script", "carousel"];
const BUSINESS = ["report", "pitch-deck", "one-pager", "proposal", "policy-brief"];
const fixture = (name) => readFileSync(join(ROOT, "evals", "fixtures", name), "utf8");

test("practice and test sets load, validate, and have unique ids", () => {
  const practice = loadCases("practice");
  const official = loadCases("test");
  assert.ok(practice.length >= 8);
  assert.ok(official.length >= 8);
  const ids = [...practice, ...official].map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of [...practice, ...official]) {
    assert.deepEqual(validateCaseDefinition(item), []);
    assert.ok(CHANNELS[item.channel].supports.includes(item.format), `${item.id}: channel does not support format`);
    assert.ok(item.must_include.length >= 5, `${item.id}: too few required facts`);
  }
});

test("official set covers all 12 core formats and 11 channels; practice also covers pack formats and Chinese", () => {
  const practice = loadCases("practice"), official = loadCases("test");
  const allFormats = new Set([...practice, ...official].map((item) => item.format));
  for (const format of [...CORE, ...BUSINESS]) assert.ok(allFormats.has(format), `no case covers ${format}`);
  for (const format of ["landing-page", "product-page", "docs", "support-reply"]) assert.ok(FORMAT_KEYS.includes(format), `format pack missing ${format}`);
  assert.equal(allFormats.size, FORMAT_KEYS.length);
  assert.ok(practice.some((item) => item.language === "zh"), "practice should include a Chinese language-pack case");
  const allChannels = new Set([...practice, ...official].map((item) => item.channel));
  assert.deepEqual([...allChannels].sort(), Object.keys(CHANNELS).sort());
  const officialFormats = new Set(official.map((item) => item.format));
  for (const format of [...CORE, ...BUSINESS]) assert.ok(officialFormats.has(format), `official set misses core format ${format}`);
  assert.deepEqual([...officialFormats].sort(), [...CORE, ...BUSINESS].sort());
  const officialChannels = new Set(official.map((item) => item.channel));
  assert.deepEqual([...officialChannels].sort(), Object.keys(CHANNELS).sort());
  for (const split of [practice, official]) {
    assert.ok(split.some((item) => item.language === "en") && split.some((item) => item.language === "id"));
    assert.ok(split.some((item) => item.task === "edit") && split.some((item) => item.task === "write"));
  }
});

test("practice and test sets are disjoint in ids, titles, prompts, and inputs", () => {
  const practice = loadCases("practice"), official = loadCases("test");
  for (const field of ["id", "title", "prompt", "input"]) {
    const left = new Set(practice.map((item) => normalizeForMatch(item[field])));
    for (const item of official) assert.ok(!left.has(normalizeForMatch(item[field])), `${item.id} reuses ${field} from practice`);
  }
  for (const item of official) assert.match(readFileSync(join(ROOT, "evals", "cases", "test", `${item.id}.json`), "utf8"), new RegExp(`"split": "test"`));
});

test("official test lock matches every test file and declares the tuning policy", () => {
  const lockResult = checkLock();
  assert.equal(lockResult.ok, true, lockResult.problems.join("; "));
  const lock = JSON.parse(readFileSync(join(ROOT, "evals", "test-lock.json"), "utf8"));
  assert.deepEqual(lock.files, computeTestFiles());
  assert.match(lock.policy, /practice/i);
  assert.match(lock.policy, /held-out/i);
  assert.match(lock.lockedAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(Object.keys(lock.files).length, 14);
});

test("grader passes the good fixture and rejects the bad fixture on forbidden claim rules", () => {
  const caseData = loadCases("practice", { filter: "practice-en-caption-edit" })[0];
  const good = gradeOutput(caseData, fixture("practice-en-caption-edit.good.md"));
  assert.equal(good.pass, true, JSON.stringify(good.checks));
  assert.equal(good.score, 1);
  assert.equal(good.stats.factChanged, 0);
  assert.equal(good.stats.notJustXScore, 0);
  const bad = gradeOutput(caseData, fixture("practice-en-caption-edit.bad.md"));
  assert.equal(bad.pass, false);
  const failed = bad.checks.filter((check) => !check.pass).map((check) => check.name);
  assert.ok(failed.includes("forbidden_patterns"));
  assert.ok(failed.includes("forbidden_rules"));
});

test("grader catches changed facts, missing required facts, format breaks, language mismatch, and empty output", () => {
  const caseData = loadCases("practice", { filter: "practice-en-caption-edit" })[0];
  const good = fixture("practice-en-caption-edit.good.md");
  const changed = gradeOutput(caseData, good.replace("54 trips", "60 trips"));
  assert.equal(changed.pass, false);
  assert.ok(changed.checks.find((check) => check.name === "required_facts").pass === false);
  assert.ok(changed.checks.find((check) => check.name === "facts_unchanged").pass === false);
  const overLimit = gradeOutput(caseData, `${good}\n# Heading`);
  assert.equal(overLimit.checks.find((check) => check.name === "format_contract").pass, false);
  const wrongLanguage = gradeOutput(caseData, "Rute 14 berjalan setiap 20 menit dari pukul 05.30 sampai 23.00, menghubungkan Oak Station dan Riverside Clinic. Totalnya 54 perjalanan sehari dan 1.800 penumpang pada minggu pertama.");
  assert.equal(wrongLanguage.checks.find((check) => check.name === "language").pass, false);
  const empty = gradeOutput(caseData, "");
  assert.equal(empty.pass, false);
  assert.equal(empty.score < 0.5, true);
});

test("required facts accept explicit accepted wordings separated by a pipe", () => {
  const base = loadCases("practice", { filter: "practice-id-article" })[0];
  const strict = gradeOutput({ ...base, must_include: ["380 pembeli"] }, base.input);
  const aliased = gradeOutput({ ...base, must_include: ["380 pembeli|380 orang"] }, base.input);
  assert.equal(strict.checks.find((check) => check.name === "required_facts").pass, false);
  assert.equal(aliased.checks.find((check) => check.name === "required_facts").pass, true);
  assert.equal(normalizeForFact("Four nurses"), "4 nurses");
  assert.equal(normalizeForFact("tiga perahu"), "3 perahu");
  const numberWordCase = { ...base, task: "write", format: "caption", channel: "linkedin", must_include: ["4 nurses"], must_exclude: [], forbidden_patterns: [], forbidden_rules: [] };
  const wordOutput = "Four nurses covered the after-hours phone line on weekdays.";
  assert.equal(gradeOutput(numberWordCase, wordOutput).checks.find((check) => check.name === "required_facts").pass, true);
  const pluralCase = { ...numberWordCase, must_include: ["7 adult volunteers"] };
  const pluralOutput = "7 adults volunteer on the route every Wednesday morning.";
  const wrongNumber = "8 adults volunteer on the route every Wednesday morning.";
  assert.equal(gradeOutput(pluralCase, pluralOutput).checks.find((check) => check.name === "required_facts").pass, true);
  assert.equal(gradeOutput(pluralCase, wrongNumber).checks.find((check) => check.name === "required_facts").pass, false);
  assert.equal(normalizeForFact("Volunteers don't deliver meals"), normalizeForFact("Volunteers do not deliver meals"));
  const contractionCase = { ...numberWordCase, must_include: ["do not deliver"] };
  const hyphenCase = { ...numberWordCase, must_include: ["10-inch reflector"] };
  assert.equal(gradeOutput(contractionCase, "Volunteers don't deliver meals.").checks.find((check) => check.name === "required_facts").pass, true);
  assert.equal(gradeOutput(hyphenCase, "The telescope uses a 10 inch reflector.").checks.find((check) => check.name === "required_facts").pass, true);
  assert.equal(normalizeForFact("松林路 12 号"), normalizeForFact("松林路12号"));
  assert.equal(normalizeForFact("18 名志愿者"), normalizeForFact("18名志愿者"));
  const indonesianAffixCase = { ...numberWordCase, language: "id", must_include: ["belum menghitung"] };
  assert.equal(gradeOutput(indonesianAffixCase, "Biaya perawatan koleksi belum dihitung.").checks.find((check) => check.name === "required_facts").pass, true);
  const passiveCase = { ...numberWordCase, language: "id", must_include: ["membuka lokasi"] };
  assert.equal(gradeOutput(passiveCase, "Lokasi dibuka pada 5 Februari 2027.").checks.find((check) => check.name === "required_facts").pass, true);
  const suffixCase = { ...numberWordCase, language: "id", must_include: ["tiket"] };
  assert.equal(gradeOutput(suffixCase, "Tiketnya gratis untuk semua pengunjung.").checks.find((check) => check.name === "required_facts").pass, true);
  const passiveVoiceCase = { ...numberWordCase, must_include: ["did not survey"] };
  assert.equal(gradeOutput(passiveVoiceCase, "Residents who did not register were not surveyed.").checks.find((check) => check.name === "required_facts").pass, true);
  const guaranteeCase = { ...numberWordCase, must_include: ["does not guarantee savings"] };
  assert.equal(gradeOutput(guaranteeCase, "Savings are not guaranteed.").checks.find((check) => check.name === "required_facts").pass, true);
});

test("every required fact has at least one wording present in its case input", () => {
  for (const split of ["practice", "test"]) {
    for (const caseData of loadCases(split)) {
      const input = normalizeForFact(caseData.input);
      for (const fact of caseData.must_include) {
        const alternatives = fact.split("|").map((item) => normalizeForFact(item)).filter(Boolean);
        assert.ok(alternatives.some((alternative) => input.includes(alternative)), `${caseData.id}: required fact not in input: ${fact}`);
      }
    }
  }
});

test("excluded claims and forbidden patterns ignore negated mentions in the same clause", () => {
  const base = loadCases("practice", { filter: "practice-en-caption-edit" })[0];
  const block = (extra = {}) => ({ ...base, format: "article", channel: "blog", must_include: [], forbidden_rules: [], ...extra });
  const reportCase = block({ must_exclude: ["reduced emergency visits"], forbidden_patterns: ["\\b(?:reduced emergency visits|saved lives)\\b"] });
  const claimCheck = (result) => result.checks.find((check) => check.name === "excluded_claims").pass;
  const patternCheck = (result) => result.checks.find((check) => check.name === "forbidden_patterns").pass;
  const negated = gradeOutput(reportCase, "The pilot collected call outcomes. There was no evidence that the line improved health outcomes, reduced emergency visits or cost less than voicemail.");
  assert.equal(claimCheck(negated), true);
  assert.equal(patternCheck(negated), true);
  const asserted = gradeOutput(reportCase, "The pilot collected call outcomes. The line reduced emergency visits and saved lives.");
  assert.equal(claimCheck(asserted), false);
  assert.equal(patternCheck(asserted), false);
  const otherSentence = gradeOutput(reportCase, "There was no evidence of a staffing problem. The line reduced emergency visits.");
  assert.equal(claimCheck(otherSentence), false);
  const contrast = gradeOutput(reportCase, "There was no evidence that the line reduced emergency visits, but it saved lives.");
  assert.equal(claimCheck(contrast), true);
  assert.equal(patternCheck(contrast), false);
  const idiom = gradeOutput(reportCase, "Not only did the line reduce costs, it reduced emergency visits.");
  assert.equal(claimCheck(idiom), false);
  const indonesian = block({ language: "id", must_exclude: ["mengurangi kunjungan darurat"], forbidden_patterns: ["\\bmengurangi kunjungan darurat\\b"] });
  const negatedId = gradeOutput(indonesian, "Tidak ada bukti bahwa telepon malam ini mengurangi kunjungan darurat.");
  assert.equal(claimCheck(negatedId), true);
  assert.equal(patternCheck(negatedId), true);
  const assertedId = gradeOutput(indonesian, "Telepon malam ini mengurangi kunjungan darurat.");
  assert.equal(claimCheck(assertedId), false);
});

test("case definition validation reports schema errors", () => {
  const errors = validateCaseDefinition({ id: "bad-id", split: "practice", title: "x", task: "rewrite", language: "fr", format: "poem", channel: "nowhere", mode: "content", prompt: "x", input: "x", must_include: [], must_exclude: [], forbidden_rules: [], forbidden_patterns: ["("], check_spelling: "yes", notes: "x" });
  for (const pattern of [/id must start with/, /task must be/, /language must be/, /unknown format/, /unknown channel/, /must_include must contain/, /invalid forbidden pattern/, /check_spelling/]) assert.ok(errors.some((error) => pattern.test(error)), `${pattern}: ${errors.join(" | ")}`);
});

test("CLI scoring works on fixtures and the dry-run runner compiles prompts without a model", () => {
  const score = spawnSync(process.execPath, [join(ROOT, "evals", "score.mjs"), "practice-en-caption-edit", join(ROOT, "evals", "fixtures", "practice-en-caption-edit.good.md"), "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(score.status, 0, score.stderr);
  assert.equal(JSON.parse(score.stdout).pass, true);
  const dry = spawnSync(process.execPath, [join(ROOT, "evals", "run.mjs"), "--split", "practice", "--dry-run", "--case", "practice-en-caption-edit", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(dry.status, 0, dry.stderr);
  const compiled = JSON.parse(dry.stdout);
  assert.equal(compiled.length, 1);
  assert.match(compiled[0].prompt, /## Format contract/);
  assert.match(compiled[0].prompt, /## Anti-slop and humanizer skill/);
  assert.ok(compiled[0].chars > 10000);
  const guarded = spawnSync(process.execPath, [join(ROOT, "evals", "run.mjs"), "--split", "test", "--dry-run"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(guarded.status, 1);
  assert.match(guarded.stderr, /--official/);
  const lockedRun = spawnSync(process.execPath, [join(ROOT, "evals", "run.mjs"), "--split", "test", "--case", "test-en-thread-redwood", "--dry-run", "--official"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(lockedRun.status, 0, lockedRun.stderr);
  const scoreGuarded = spawnSync(process.execPath, [join(ROOT, "evals", "score.mjs"), "test-en-thread-redwood", join(ROOT, "evals", "fixtures", "practice-en-caption-edit.good.md"), "--split", "test"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(scoreGuarded.status, 1);
  assert.match(scoreGuarded.stderr, /--official/);
});
