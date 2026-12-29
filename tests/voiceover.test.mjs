import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { convertVoiceScript, parseVoiceScript, voiceEngines } from "../tools/lib/voiceover.mjs";

const ROOT = join(import.meta.dirname, "..");
const SCRIPT = join(ROOT, "templates", "voiceover", "example-script.md");
const cli = join(ROOT, "tools", "voice.mjs");
const sample = "Tom & Jerry <3 [pause 0.5s][emphasis]really[/emphasis] [spell]A-1[/spell] [lang id]Halo[/lang] [slow]slow[/slow] [fast]fast[/fast]";

test("neutral voice script parses nested tags and reports word, pause, and tag stats", () => {
  const ast = parseVoiceScript("Hello [pause 500ms][emphasis][slow]very[/slow] good[/emphasis] world.");
  assert.equal(ast.type, "root");
  assert.equal(ast.children[0].value, "Hello ");
  assert.deepEqual(ast.children[1], { type: "pause", ms: 500, raw: "[pause 500ms]" });
  assert.equal(ast.children[2].tag, "emphasis");
  assert.equal(ast.children[2].children[0].tag, "slow");
  assert.equal(ast.children[2].children[0].children[0].value, "very");
  const converted = convertVoiceScript("Hello [pause 0.5s][emphasis]very[/emphasis] good world.", "ssml");
  assert.equal(converted.stats.pauses, 1);
  assert.equal(converted.stats.pauseMs, 500);
  assert.equal(converted.stats.inlineTags.emphasis, 1);
  assert.equal(converted.stats.words, 4);
  assert.equal(converted.ok, true);
  assert.deepEqual(voiceEngines().map((engine) => engine.id), ["ssml", "azure", "elevenlabs", "openai"]);
});

test("invalid neutral voice tags fail with clear errors", () => {
  for (const [script, pattern] of [
    ["[shout]hello[/shout]", /Unsupported voice tag/],
    ["[emphasis]hello", /Unclosed voice tag/],
    ["[emphasis]hello[/spell]", /Mismatched closing tag/],
    ["[pause 1min]", /Invalid pause/],
    ["[pause 0.01s]", /outside the 50ms/],
    ["[pause 0.5s][/pause]", /Closing \[pause\]/],
    ["[lang english]hello[/lang]", /Invalid language code/],
    ["[emphasis extra]hello[/emphasis]", /does not take arguments/],
    ["[emphasis]hello[/emphasis extra]", /does not take arguments/],
  ]) assert.throws(() => parseVoiceScript(script), pattern, script);
  assert.throws(() => convertVoiceScript("hello", "amble"), /Unknown TTS engine/);
});

test("generic SSML escapes text and maps every neutral tag", () => {
  const output = convertVoiceScript(sample, "ssml").output;
  assert.match(output, /^<speak>Tom &amp; Jerry &lt;3 <break time="500ms"\/><emphasis level="moderate">really<\/emphasis> <say-as interpret-as="characters">A-1<\/say-as> <lang xml:lang="id">Halo<\/lang> <prosody rate="slow">slow<\/prosody> <prosody rate="fast">fast<\/prosody><\/speak>$/);
});

test("Azure SSML wraps the generic body with a user-supplied voice and locale", () => {
  assert.throws(() => convertVoiceScript(sample, "azure"), /requires --voice/);
  const built = convertVoiceScript(sample, "azure", { voice: 'My "Voice" & Co', locale: "id-ID" });
  assert.match(built.output, /^<speak version="1\.0" xmlns="http:\/\/www\.w3\.org\/2001\/10\/synthesis" xml:lang="id-ID"><voice name="My &quot;Voice&quot; &amp; Co">/);
  assert.match(built.output, /<break time="500ms"\/>/);
  assert.equal(built.voice, 'My "Voice" & Co');
  assert.equal(built.locale, "id-ID");
  assert.throws(() => convertVoiceScript(sample, "azure", { voice: "x", locale: "not a locale" }), /Invalid --locale/);
});

test("ElevenLabs and OpenAI converters keep usable text and report unsupported tags", () => {
  const eleven = convertVoiceScript(sample, "elevenlabs");
  assert.match(eleven.output, /<break time="0\.5s" \/>/);
  assert.match(eleven.output, /Tom & Jerry <3 <break time="0\.5s" \/>really A-1 Halo slow fast/);
  assert.ok(eleven.warnings.some((warning) => /unwraps inline tags.*emphasis.*fast.*lang.*slow.*spell/.test(warning)));
  assert.ok(eleven.warnings.some((warning) => /Break tag support/.test(warning)));
  const openai = convertVoiceScript(sample, "openai");
  assert.equal(openai.output.includes("<break"), false);
  assert.match(openai.output, /\n/);
  assert.match(openai.output, /Tom & Jerry <3[\s\S]*really A-1 Halo slow fast/);
  assert.ok(openai.warnings.some((warning) => /inline tags were unwrapped/.test(warning)));
  assert.ok(openai.warnings.some((warning) => /pauses were converted to line breaks/.test(warning)));
  const plain = convertVoiceScript("Just plain text.", "openai");
  assert.equal(plain.output, "Just plain text.");
  assert.deepEqual(plain.warnings, []);
});

test("voice CLI checks, converts to files, lists engines, and requires a voice for Azure", () => {
  const check = spawnSync(process.execPath, [cli, "check", SCRIPT, "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(check.status, 0, check.stderr);
  const checked = JSON.parse(check.stdout);
  assert.equal(checked.ok, true);
  assert.equal(checked.stats.pauses, 4);
  assert.equal(checked.stats.pauseMs, 1700);
  assert.equal(checked.stats.inlineTags.emphasis, 1);
  const engines = spawnSync(process.execPath, [cli, "engines", "--json"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(engines.status, 0, engines.stderr);
  assert.equal(JSON.parse(engines.stdout).engines.length, 4);
  const dir = mkdtempSync(join(tmpdir(), "kit-voice-test-"));
  try {
    const ssmlFile = join(dir, "script.ssml.xml");
    const converted = spawnSync(process.execPath, [cli, "convert", SCRIPT, "--engine", "ssml", "--out", ssmlFile, "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(converted.status, 0, converted.stderr);
    const json = JSON.parse(converted.stdout);
    assert.equal(json.engine, "ssml");
    assert.equal(json.out, ssmlFile);
    assert.match(readFileSync(ssmlFile, "utf8"), /^<speak>/);
    const azure = spawnSync(process.execPath, [cli, "convert", SCRIPT, "--engine", "azure", "--voice", "en-US-ExampleNeural", "--json"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(azure.status, 0, azure.stderr);
    assert.match(JSON.parse(azure.stdout).output, /<voice name="en-US-ExampleNeural">/);
    const missingVoice = spawnSync(process.execPath, [cli, "convert", SCRIPT, "--engine", "azure"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(missingVoice.status, 1);
    assert.match(missingVoice.stderr, /requires --voice/);
    const eleven = spawnSync(process.execPath, [cli, "convert", SCRIPT, "--engine", "elevenlabs"], { cwd: ROOT, encoding: "utf8" });
    assert.equal(eleven.status, 0, eleven.stderr);
    assert.match(eleven.stdout, /<break time="0\.5s" \/>/);
    assert.match(eleven.stderr, /warning: ElevenLabs/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
