import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { teleprompterScript, validateVoiceProject } from "../tools/lib/recording.mjs";

const ROOT = join(import.meta.dirname, "..");
const PROJECT = join(ROOT, "templates", "voiceover", "voice-project.json");
const SCRIPT = join(ROOT, "templates", "voiceover", "example-script.md");
const cli = join(ROOT, "tools", "recording.mjs");
const project = () => JSON.parse(readFileSync(PROJECT, "utf8"));

test("teleprompter output strips neutral tags, keeps pauses as gaps, and estimates duration", () => {
  const result = teleprompterScript("One two three.[pause 0.5s]Four [emphasis]five[/emphasis].", { wpm: 120 });
  assert.equal(result.text, "One two three.\n\nFour five.\n");
  assert.equal(result.stats.words, 5);
  assert.equal(result.stats.pauseMs, 500);
  assert.equal(result.stats.spokenSeconds, 2.5);
  assert.equal(result.stats.pauseSeconds, 0.5);
  assert.equal(result.stats.estimatedSeconds, 3);
  assert.match(result.note, /Measure real audio/i);
  assert.throws(() => teleprompterScript("Hello", { wpm: 0 }), /wpm must be a positive/);
  assert.throws(() => teleprompterScript("[pause nope]Hello"), /Invalid pause/);
  const example = teleprompterScript(readFileSync(SCRIPT, "utf8"), { wpm: 145 });
  assert.equal(example.text.includes("["), false);
  assert.equal(example.stats.pauses, 4);
  assert.ok(example.stats.estimatedSeconds > 20 && example.stats.estimatedSeconds < 40);
});

test("voice project validation passes the template and rejects missing consent or bundled media paths", () => {
  assert.deepEqual(validateVoiceProject(project()), []);
  assert.ok(validateVoiceProject(null).some((problem) => /JSON object/.test(problem)));
  const checks = [
    [(p) => { p.schema = 2; }, /schema must be 1/],
    [(p) => { p.language = "not a language"; }, /language must be a language code/],
    [(p) => { p.script = "../outside.md"; }, /script must be a relative path/],
    [(p) => { p.script = "C:\\secret\\script.md"; }, /script must be a relative path/],
    [(p) => { p.voice.mode = "clone"; }, /voice.mode must be one of/],
    [(p) => { p.voice.mode = "user-supplied-model"; }, /voice.model_ref is required/],
    [(p) => { p.voice.mode = "user-supplied-model"; p.voice.model_ref = "models/my-voice"; p.voice.consent = ""; }, /voice.consent is required/],
    [(p) => { p.recordings[0].file = "recordings/take-01.bin"; }, /must reference an audio file/],
    [(p) => { p.recordings[0].file = "/abs/take-01.wav"; }, /file must be a relative path/],
    [(p) => { p.recordings[0].durationSec = 0; }, /durationSec must be a positive number/],
    [(p) => { p.recordings[0].date = "29-12-2026"; }, /date must be YYYY-MM-DD/],
    [(p) => { p.recordings[0].consent = false; }, /consent must be true/],
    [(p) => { p.recordings.push({ ...p.recordings[0] }); }, /duplicate id/],
    [(p) => { p.training = { enabled: true, consent: false, samples: [], output_model: "models/v1" }; }, /training.consent must be true/],
    [(p) => { p.training = { enabled: true, consent: true, samples: [], output_model: "models/v1" }; }, /voice.mode must be user-supplied-model/],
  ];
  for (const [mutate, pattern] of checks) {
    const bad = project();
    mutate(bad);
    const problems = validateVoiceProject(bad);
    assert.ok(problems.some((problem) => pattern.test(problem)), `${pattern}: ${problems.join(" | ")}`);
  }
  const training = project();
  training.voice = { mode: "user-supplied-model", provider: "local", name: "my-voice", model_ref: "models/my-voice", consent: "signed consent on file" };
  training.training = { enabled: true, consent: true, samples: ["take-01"], output_model: "models/voice-v1" };
  assert.deepEqual(validateVoiceProject(training), []);
  training.training.samples = ["missing"];
  assert.ok(validateVoiceProject(training).some((problem) => /unknown recording "missing"/.test(problem)));
  training.training.samples = ["take-01"];
  training.training.output_model = "../model-out";
  assert.ok(validateVoiceProject(training).some((problem) => /output_model must be a relative model path/.test(problem)));
});

test("recording CLI renders teleprompter files and validates project manifests", () => {
  const dir = mkdtempSync(join(tmpdir(), "kit-recording-test-"));
  try {
    const out = join(dir, "prompt.txt");
    const rendered = spawnSync(process.execPath, [cli, "teleprompter", SCRIPT, "--wpm", "130", "--out", out, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(rendered.status, 0, rendered.stderr);
    const json = JSON.parse(rendered.stdout);
    assert.equal(json.wpm, 130);
    assert.equal(json.out, out);
    assert.equal(json.text.includes("[emphasis]"), false);
    assert.equal(readFileSync(out, "utf8"), json.text);
    const checked = spawnSync(process.execPath, [cli, "check", PROJECT, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(checked.status, 0, checked.stderr);
    assert.equal(JSON.parse(checked.stdout).ok, true);
    const badPath = join(dir, "bad-project.json");
    const bad = project();
    bad.recordings[0].consent = false;
    writeFileSync(badPath, `${JSON.stringify(bad)}\n`);
    const failed = spawnSync(process.execPath, [cli, "check", badPath], { cwd: ROOT, encoding: "utf8" });
    assert.equal(failed.status, 1);
    assert.match(failed.stdout, /Result: FAIL/);
    assert.match(failed.stdout, /consent must be true/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
