import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { handleMessage } from "../tools/mcp.mjs";

const ROOT = join(import.meta.dirname, "..");
const CLI = join(ROOT, "tools", "mcp.mjs");
const request = (id, method, params) => handleMessage({ jsonrpc: "2.0", id, method, ...(params === undefined ? {} : { params }) });
const toolResult = (response) => {
  assert.equal(response.error, undefined, JSON.stringify(response));
  return response.result;
};
const parsedText = (response) => JSON.parse(toolResult(response).content[0].text);

test("MCP initialize, notifications, ping, and tool listing follow JSON-RPC 2.0", () => {
  const init = toolResult(request(1, "initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1" } }));
  assert.equal(init.protocolVersion, "2024-11-05");
  assert.equal(init.capabilities.tools.listChanged, false);
  assert.equal(init.serverInfo.name, "content-agent-kit");
  assert.match(init.serverInfo.version, /^\d+\.\d+\.\d+$/);
  assert.equal(handleMessage({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.deepEqual(toolResult(request(2, "ping")), {});
  const listed = toolResult(request(3, "tools/list"));
  assert.deepEqual(listed.tools.map((tool) => tool.name), ["kit_lint", "kit_check", "kit_validate", "kit_formats", "design_lint", "subtitles_check"]);
  for (const tool of listed.tools) {
    assert.equal(tool.inputSchema.type, "object");
    assert.ok(tool.description.length > 10);
  }
  assert.equal(request(4, "tools/call", { name: "missing", arguments: {} }).error.code, -32602);
  assert.equal(request(5, "unknown/method").error.code, -32601);
  const invalid = handleMessage({ id: 6, method: "ping" });
  assert.equal(invalid.error.code, -32600);
});

test("MCP kit tools wrap lint, check, validate, and catalog lookups", () => {
  const file = join(ROOT, "examples", "en", "community-repair", "final.md");
  const checked = parsedText(request(10, "tools/call", { name: "kit_check", arguments: { file, format: "article", channel: "blog" } }));
  assert.equal(checked.ok, true);
  assert.equal(checked.strict, false);
  assert.equal(checked.notJustX.score, 0);
  assert.equal(checked.lint.ok, true);
  const short = parsedText(request(11, "tools/call", { name: "kit_check", arguments: { text: "Short", format: "caption" } }));
  assert.equal(short.ok, false);
  assert.ok(short.lint.errors.some((error) => error.code === "caption_too_short"));
  const lint = parsedText(request(12, "tools/call", { name: "kit_lint", arguments: { text: "A concrete caption with enough characters to pass.", format: "caption" } }));
  assert.equal(lint.ok, true);
  const validated = parsedText(request(13, "tools/call", { name: "kit_validate", arguments: { workspace: join(ROOT, "examples", "en", "community-repair") } }));
  assert.equal(validated.ok, true);
  assert.equal(validated.outputs.length, 7);
  const catalog = parsedText(request(14, "tools/call", { name: "kit_formats", arguments: {} }));
  assert.equal(Object.keys(catalog.formats).length, 16);
  assert.equal(Object.keys(catalog.channels).length, 11);
  assert.ok(catalog.formats["landing-page"]);
});

test("MCP design and subtitle tools wrap static checks", () => {
  const clean = readFileSync(join(ROOT, "tests", "fixtures", "design", "clean.html"), "utf8");
  const good = parsedText(request(20, "tools/call", { name: "design_lint", arguments: { text: clean, strict: true } }));
  assert.equal(good.ok, true);
  assert.equal(good.warningCount, 0);
  const bad = parsedText(request(21, "tools/call", { name: "design_lint", arguments: { file: join(ROOT, "tests", "fixtures", "design", "issues.html") } }));
  assert.equal(bad.ok, false);
  assert.ok(bad.findings.some((finding) => finding.rule === "design-contrast"));
  const goodSubs = parsedText(request(22, "tools/call", { name: "subtitles_check", arguments: { file: join(ROOT, "tests", "fixtures", "subtitles", "good.srt") } }));
  assert.equal(goodSubs.ok, true);
  assert.equal(goodSubs.format, "srt");
  const badSubs = parsedText(request(23, "tools/call", { name: "subtitles_check", arguments: { file: join(ROOT, "tests", "fixtures", "subtitles", "bad.srt"), maxCps: 17 } }));
  assert.equal(badSubs.ok, false);
  assert.ok(badSubs.findings.some((finding) => finding.rule === "reading_speed"));
  const strictWarning = parsedText(request(24, "tools/call", { name: "subtitles_check", arguments: { file: join(ROOT, "tests", "fixtures", "subtitles", "warning.srt"), strict: true } }));
  assert.equal(strictWarning.ok, false);
  assert.equal(strictWarning.strict, true);
});

test("MCP tool errors return isError content, not crashes", () => {
  const both = toolResult(request(30, "tools/call", { name: "kit_lint", arguments: { text: "x", file: "y", format: "article" } }));
  assert.equal(both.isError, true);
  assert.match(both.content[0].text, /exactly one of text or file/);
  const missing = toolResult(request(31, "tools/call", { name: "kit_check", arguments: { file: join(ROOT, "no-such-file.md"), format: "article" } }));
  assert.equal(missing.isError, true);
  assert.match(missing.content[0].text, /File not found/);
  const noWorkspace = toolResult(request(32, "tools/call", { name: "kit_validate", arguments: { workspace: join(ROOT, "no-workspace") } }));
  assert.equal(noWorkspace.isError, true);
  assert.match(noWorkspace.content[0].text, /Workspace not found/);
});

test("MCP stdio server handles line-delimited JSON-RPC and exits at EOF", () => {
  const input = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }),
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    "{not json",
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "kit_lint", arguments: { text: "A concrete caption with enough characters to pass.", format: "caption" } } }),
  ].join("\n");
  const run = spawnSync(process.execPath, [CLI], { cwd: ROOT, encoding: "utf8", input: `${input}\n` });
  assert.equal(run.status, 0, run.stderr);
  const lines = run.stdout.trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  assert.equal(lines.length, 3);
  assert.equal(lines[0].id, 1);
  assert.equal(lines[0].result.protocolVersion, "2025-06-18");
  assert.equal(lines[1].error.code, -32700);
  assert.equal(lines[2].id, 2);
  assert.equal(JSON.parse(lines[2].result.content[0].text).ok, true);
  const help = spawnSync(process.execPath, [CLI, "--help"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /kit_check/);
  const list = spawnSync(process.execPath, [CLI, "--list"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(list.status, 0);
  assert.equal(JSON.parse(list.stdout).tools.length, 6);
});
