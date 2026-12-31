#!/usr/bin/env node
// Deterministic, model-free grading for evaluation cases.
//   import { loadCases, gradeOutput } from "./grade.mjs"
// A case is one JSON file in evals/cases/<split>/. Test cases are frozen by evals/test-lock.json.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CHANNEL_KEYS, FORMAT_KEYS, lintFormat } from "../tools/lib/formats.mjs";
import { BLOCKER_RULE, GAP_PATTERN, ROOT, compareFacts } from "../tools/lib/workspace.mjs";
import { checkSpelling } from "../tools/spelling.mjs";
import { MODES, inspect } from "../skills/not-just-x/scripts/slop.mjs";
import { language } from "../skills/not-just-x/scripts/voice.mjs";

export const SPLITS = ["practice", "test"];
export const CASES_DIR = join(ROOT, "evals", "cases");
const REQUIRED_FIELDS = ["id", "split", "title", "task", "language", "format", "channel", "mode", "prompt", "input", "must_include", "must_exclude", "forbidden_rules", "forbidden_patterns", "check_spelling", "notes"];
const STRING_FIELDS = ["id", "split", "title", "task", "language", "format", "channel", "mode", "prompt", "input", "notes"];
const ARRAY_FIELDS = ["must_include", "must_exclude", "forbidden_rules", "forbidden_patterns"];

export function normalizeForMatch(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const NUMBER_WORDS = { zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12", nol: "0", satu: "1", dua: "2", tiga: "3", empat: "4", lima: "5", enam: "6", tujuh: "7", delapan: "8", sembilan: "9", sepuluh: "10", sebelas: "11" };
const CONTRACTIONS = {
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "isn't": "is not", "aren't": "are not",
  "wasn't": "was not", "weren't": "were not", "can't": "cannot", "won't": "will not", "wouldn't": "would not",
  "shouldn't": "should not", "couldn't": "could not", "hasn't": "has not", "haven't": "have not", "hadn't": "had not",
  "it's": "it is", "that's": "that is", "there's": "there is", "we're": "we are", "they're": "they are",
  "you're": "you are", "i'm": "i am", "we've": "we have", "they've": "they have", "you've": "you have",
  "we'll": "we will", "they'll": "they will", "you'll": "you will", "i'll": "i will", "let's": "let us",
};

// Required facts compare numbers by value and normalize equivalent surface forms:
// "Four nurses" matches "4 nurses", "don't deliver" matches "do not deliver",
// "10-inch" matches "10 inch", and "松林路 12 号" matches "松林路12号".
export function normalizeForFact(text) {
  const expanded = normalizeForMatch(text)
    .replace(/\b(?:don't|doesn't|didn't|isn't|aren't|wasn't|weren't|can't|won't|wouldn't|shouldn't|couldn't|hasn't|haven't|hadn't|it's|that's|there's|we're|they're|you're|i'm|we've|they've|you've|we'll|they'll|you'll|i'll|let's)\b/g, (word) => CONTRACTIONS[word])
    .replace(/[\u2010-\u2015-]/g, " ")
    .replace(/&/g, " and ")
    .replace(/\s+(?=\p{Script=Han})|(?<=\p{Script=Han})\s+/gu, "");
  return expanded.replace(/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas)\b/gi, (word) => NUMBER_WORDS[word.toLowerCase()]);
}

const FACT_STOPWORDS = new Set(["a", "an", "the", "to", "of", "and", "in", "on", "for", "at", "from", "by", "with", "or", "am", "is", "are", "was", "were", "be", "been", "being", "do", "does", "did", "has", "have", "had", "di", "ke", "dari", "yang", "dan", "untuk", "pada", "dengan", "atau"]);

function stemFactToken(token) {
  if (!/^\p{L}+$/u.test(token) || token.length <= 3) return token;
  let stem = token;
  if (/ies$/u.test(stem) && stem.length > 4) stem = `${stem.slice(0, -3)}y`;
  else if (/[^s]s$/u.test(stem)) stem = stem.slice(0, -1);
  // Normalize common English inflections so active and passive wording over the same
  // fact compare by root: "did not survey" matches "were not surveyed".
  if (stem.endsWith("eed") && stem.length > 4) stem = stem.slice(0, -1);
  else if (stem.endsWith("ied") && stem.length > 4) stem = `${stem.slice(0, -3)}y`;
  else if (stem.endsWith("ed") && stem.length > 4) {
    stem = stem.slice(0, -2);
    if (/([b-df-hj-np-tv-z])\1$/.test(stem)) stem = stem.slice(0, -1);
  } else if (stem.endsWith("ing") && stem.length > 5) {
    stem = stem.slice(0, -3);
    if (/([b-df-hj-np-tv-z])\1$/.test(stem)) stem = stem.slice(0, -1);
  }
  // Normalize common Indonesian suffixes and active/passive prefixes so
  // "belum menghitung" and "belum dihitung" or "membuka" and "dibuka" compare by root.
  if (stem.endsWith("nya") && stem.length > 6) stem = stem.slice(0, -3);
  else if (stem.endsWith("kan") && stem.length > 6) stem = stem.slice(0, -3);
  if (stem.startsWith("di") && stem.length > 5) stem = stem.slice(2);
  else if (stem.startsWith("meng") && stem.length > 6) stem = stem.slice(4);
  else if (stem.startsWith("meny") && stem.length > 6) stem = `s${stem.slice(4)}`;
  else if (stem.startsWith("menc") && stem.length > 6) stem = `c${stem.slice(4)}`;
  else if (stem.startsWith("mem") && stem.length > 5) stem = stem.slice(3);
  else if (stem.startsWith("men") && stem.length > 5) stem = stem.slice(3);
  else if (stem.startsWith("ber") && stem.length > 5) stem = stem.slice(3);
  else if (stem.startsWith("ter") && stem.length > 5) stem = stem.slice(3);
  else if (stem.startsWith("me") && stem.length > 4) stem = stem.slice(2);
  return stem;
}

function factTokens(value) {
  return (normalizeForFact(value).match(/[\p{L}]+|\p{N}+(?:[.,]\p{N}+)*/gu) ?? [])
    .filter((token) => !/^\p{L}+$/u.test(token) || !FACT_STOPWORDS.has(token))
    .map(stemFactToken)
    .filter(Boolean);
}

function looseFactMatch(canonicalOutput, fact) {
  const need = factTokens(fact);
  if (!need.length) return false;
  const have = factTokens(canonicalOutput);
  const required = new Map();
  for (const token of need) required.set(token, (required.get(token) ?? 0) + 1);
  const width = need.length + 5;
  for (let start = 0; start + need.length <= have.length; start++) {
    const counts = new Map();
    for (const token of have.slice(start, start + width)) counts.set(token, (counts.get(token) ?? 0) + 1);
    if ([...required].every(([token, count]) => (counts.get(token) ?? 0) >= count)) return true;
  }
  return false;
}

const NEGATION_CUES = /\b(?:no|not|never|without|none|neither|nor|cannot|can't|couldn't|didn't|doesn't|don't|hadn't|hasn't|haven't|isn't|aren't|wasn't|weren't|won't|wouldn't|shouldn't|unable|lacks?|lacked|absence of|tidak|bukan|belum|tanpa|tak|nggak|gak|enggak|jangan)\b/iu;
const NON_NEGATING_IDIOMS = /\b(?:not only|not just|no doubt|no fewer than|tidak hanya|bukan hanya)\b/giu;
const CLAUSE_BREAK = /[.!?;:\n]|\b(?:but|however|yet|whereas)\b/giu;

function normalizeQuotes(text) {
  return String(text ?? "").replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
}

// A banned phrase counts only when it is asserted. A mention inside the same clause as a
// negation cue ("no evidence that it reduced emergency visits") is ignored.
export function isNegatedMention(text, index) {
  const before = text.slice(Math.max(0, index - 400), index);
  let clauseStart = 0;
  CLAUSE_BREAK.lastIndex = 0;
  for (let match = CLAUSE_BREAK.exec(before); match; match = CLAUSE_BREAK.exec(before)) clauseStart = match.index + match[0].length;
  const clause = before.slice(clauseStart).replace(NON_NEGATING_IDIOMS, " ");
  return NEGATION_CUES.test(clause);
}

function activeMatches(text, regex) {
  const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
  const matcher = new RegExp(regex.source, flags);
  const hits = [];
  for (let match = matcher.exec(text); match; match = matcher.exec(text)) {
    if (match[0] === "") matcher.lastIndex += 1;
    else if (!isNegatedMention(text, match.index)) hits.push(match[0]);
  }
  return hits;
}

function phraseRegex(phrase) {
  const escaped = normalizeQuotes(phrase).trim().replace(/\s+/g, " ").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  return new RegExp(escaped, "iu");
}

export function validateCaseDefinition(data, { expectedSplit, file = "" } = {}) {
  const errors = [];
  const label = file ? `${file}: ` : data?.id ? `${data.id}: ` : "";
  if (!data || typeof data !== "object" || Array.isArray(data)) return [`${label}case must be a JSON object`];
  for (const field of REQUIRED_FIELDS) if (!(field in data)) errors.push(`${label}missing field "${field}"`);
  for (const field of STRING_FIELDS) if (field in data && (typeof data[field] !== "string" || (field !== "input" && !data[field].trim()))) errors.push(`${label}"${field}" must be a non-empty string`);
  if ("input" in data && (typeof data.input !== "string" || !data.input.trim())) errors.push(`${label}"input" must be a non-empty string`);
  for (const field of ARRAY_FIELDS) if (field in data && (!Array.isArray(data[field]) || data[field].some((item) => typeof item !== "string"))) errors.push(`${label}"${field}" must be an array of strings`);
  if ("check_spelling" in data && typeof data.check_spelling !== "boolean") errors.push(`${label}"check_spelling" must be a boolean`);
  if (!SPLITS.includes(data.split)) errors.push(`${label}split must be one of: ${SPLITS.join(", ")}`);
  if (expectedSplit && data.split !== expectedSplit) errors.push(`${label}split "${data.split}" does not match folder "${expectedSplit}"`);
  if (data.split && !data.id.startsWith(`${data.split}-`)) errors.push(`${label}id must start with "${data.split}-"`);
  if (!["edit", "write"].includes(data.task)) errors.push(`${label}task must be edit or write`);
  if (!["en", "id", "zh"].includes(data.language)) errors.push(`${label}language must be en, id, or zh`);
  if (!FORMAT_KEYS.includes(data.format)) errors.push(`${label}unknown format "${data.format}"`);
  if (!CHANNEL_KEYS.includes(data.channel)) errors.push(`${label}unknown channel "${data.channel}"`);
  if (!MODES.includes(data.mode)) errors.push(`${label}mode must be one of: ${MODES.join(", ")}`);
  if (Array.isArray(data.must_include) && data.must_include.length === 0) errors.push(`${label}must_include must contain at least one fact`);
  if (Array.isArray(data.forbidden_patterns)) for (const pattern of data.forbidden_patterns) {
    try { new RegExp(pattern, "iu"); } catch { errors.push(`${label}invalid forbidden pattern: ${pattern}`); }
  }
  return errors;
}

export function loadCases(split, { filter = "" } = {}) {
  if (!SPLITS.includes(split)) throw new Error(`Unknown split "${split}". Use practice or test.`);
  const dir = join(CASES_DIR, split);
  const files = readdirSync(dir).filter((name) => name.endsWith(".json")).sort();
  const cases = files.map((file) => {
    let data;
    try { data = JSON.parse(readFileSync(join(dir, file), "utf8")); }
    catch (error) { throw new Error(`${split}/${file}: invalid JSON: ${error.message}`); }
    const errors = validateCaseDefinition(data, { expectedSplit: split, file: `${split}/${file}` });
    if (errors.length) throw new Error(errors.join("\n"));
    return { ...data, _file: `${split}/${file}` };
  });
  const filtered = filter ? cases.filter((item) => item.id === filter || item.id.includes(filter)) : cases;
  return filtered;
}

export function gradeOutput(caseData, output) {
  const text = String(output ?? "");
  const normalized = normalizeForMatch(text);
  const checks = [];
  const add = (name, pass, detail = "") => checks.push({ name, pass: Boolean(pass), detail });
  const lint = lintFormat(caseData.format, text, { channel: caseData.channel });
  add("format_contract", lint.ok, lint.ok ? `format ${caseData.format} passes` : lint.errors.map((error) => error.message).join("; "));
  const inspected = inspect(text, { mode: caseData.mode });
  const blockers = inspected.findings.filter((finding) => BLOCKER_RULE.test(finding.rule));
  add("no_blockers", blockers.length === 0, blockers.length ? blockers.map((finding) => finding.rule).join(", ") : "no leftover chat or placeholder rules");
  const gaps = [...text.matchAll(GAP_PATTERN)].map((match) => match[0]);
  add("no_gaps", gaps.length === 0, gaps.length ? `unresolved gaps: ${gaps.join(", ")}` : "no unresolved gaps");
  if (caseData.check_spelling) {
    const spelling = checkSpelling(text);
    add("spelling", spelling.findings.length === 0, spelling.findings.length ? spelling.findings.map((finding) => `${finding.rule}: ${finding.found} -> ${finding.suggestion}`).join("; ") : "no pattern spelling findings");
  }
  const detectedLanguage = text.trim() ? language(text) : "unknown";
  add("language", detectedLanguage === caseData.language, `expected ${caseData.language}, detected ${detectedLanguage}`);
  // A required fact may list accepted wordings separated by "|", for example "380 pengunjung|380 orang".
  // Number words and digits compare by value, so "4 nurses" also accepts "Four nurses".
  // If no exact wording matches, allow simple plural and word-order variants inside one short window of the output.
  const canonical = normalizeForFact(text);
  const factPresent = (fact) => String(fact).split("|").map((alternative) => normalizeForFact(alternative)).filter(Boolean).some((alternative) => canonical.includes(alternative) || looseFactMatch(canonical, alternative));
  const missing = caseData.must_include.filter((fact) => !factPresent(fact));
  add("required_facts", missing.length === 0, missing.length ? `missing: ${missing.join(" | ")}` : `all ${caseData.must_include.length} required facts present`);
  const searchable = normalizeQuotes(text);
  const excluded = caseData.must_exclude.filter((claim) => activeMatches(searchable, phraseRegex(claim)).length > 0);
  add("excluded_claims", excluded.length === 0, excluded.length ? `found: ${excluded.join(" | ")}` : "no active excluded claim present");
  const patternHits = [];
  for (const pattern of caseData.forbidden_patterns) {
    const hits = activeMatches(searchable, new RegExp(pattern, "iu"));
    if (hits.length) patternHits.push(`${pattern} -> "${hits[0]}"`);
  }
  add("forbidden_patterns", patternHits.length === 0, patternHits.length ? patternHits.join("; ") : "no active forbidden pattern matched");
  const ruleHits = [...new Set(inspected.findings.map((finding) => finding.rule))].filter((rule) => caseData.forbidden_rules.includes(rule));
  add("forbidden_rules", ruleHits.length === 0, ruleHits.length ? ruleHits.join(", ") : "none of the forbidden not-just-x rules fired");
  let facts = null;
  if (caseData.task === "edit") {
    facts = compareFacts(caseData.input, text);
    const detail = facts.changed === 0
      ? `0 changed facts, ${facts.check} to check${facts.ignoredNameBoundaries ? `, ${facts.ignoredNameBoundaries} name-boundary adjustment ignored` : ""}`
      : facts.items.filter((item) => item.level === "changed").map((item) => item.message).join("; ");
    add("facts_unchanged", facts.changed === 0, detail);
  }
  if (!text.trim()) for (const check of checks) { check.pass = false; check.detail = "output is empty"; }
  const passed = checks.filter((check) => check.pass).length;
  return {
    id: caseData.id,
    task: caseData.task,
    pass: checks.every((check) => check.pass),
    score: Number((passed / checks.length).toFixed(3)),
    checks,
    stats: {
      format: caseData.format,
      channel: caseData.channel,
      language: detectedLanguage,
      words: inspected.words,
      notJustXScore: inspected.score,
      findingRules: [...new Set(inspected.findings.map((finding) => finding.rule))],
      factChanged: facts?.changed ?? null,
      factCheck: facts?.check ?? null,
      ignoredNameBoundaries: facts?.ignoredNameBoundaries ?? 0,
    },
  };
}
