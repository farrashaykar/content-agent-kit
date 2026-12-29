#!/usr/bin/env node
// Optional zero-dependency MCP stdio server exposing read-only content checks.
//   node tools/mcp.mjs
// Transport: newline-delimited JSON-RPC 2.0 on stdin/stdout. No network, no writes, no credentials.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CHANNELS, FORMATS, lintFormat } from "./lib/formats.mjs";
import { checkText, validateWorkspace } from "./lib/workspace.mjs";
import { lintDesign } from "./lib/design.mjs";
import { checkSubtitles, detectFormat, parseSubtitles } from "./lib/subtitles.mjs";

const VERSION = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;

const TOOL_DEFINITIONS = [
  {
    name: "kit_lint",
    description: "Lint text or a Markdown file against one content-agent-kit format contract.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Text to lint. Provide text or file, not both." },
        file: { type: "string", description: "Local file path to lint. Provide text or file, not both." },
        format: { type: "string", description: "Format key from kit_formats, such as article or landing-page." },
        channel: { type: "string", description: "Optional channel key from kit_formats." },
      },
      required: ["format"],
      additionalProperties: false,
    },
  },
  {
    name: "kit_check",
    description: "Run format lint, not-just-x style findings, spelling, blockers, and gap checks on text or a file.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Text to check. Provide text or file, not both." },
        file: { type: "string", description: "Local file path to check. Provide text or file, not both." },
        format: { type: "string", description: "Format key from kit_formats." },
        channel: { type: "string", description: "Optional channel key from kit_formats." },
        mode: { type: "string", description: "not-just-x mode, usually content.", default: "content" },
        strict: { type: "boolean", description: "Fail on any not-just-x finding or spelling finding.", default: false },
      },
      required: ["format"],
      additionalProperties: false,
    },
  },
  {
    name: "kit_validate",
    description: "Validate a content workspace directory: content.json, brief, sources ledger, QA decision, outputs, and repurposed files.",
    inputSchema: {
      type: "object",
      properties: { workspace: { type: "string", description: "Workspace directory path." } },
      required: ["workspace"],
      additionalProperties: false,
    },
  },
  {
    name: "kit_formats",
    description: "List all format contracts and channel profiles, including limits, required sections, and aliases.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "design_lint",
    description: "Run static design lint on HTML/CSS text or a file (gradients, default fonts, card grids, decoration, contrast, touch targets).",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "HTML text. Provide text or file, not both." },
        file: { type: "string", description: "Local HTML file path. Provide text or file, not both." },
        strict: { type: "boolean", description: "Fail on warnings too.", default: false },
      },
      additionalProperties: false,
    },
  },
  {
    name: "subtitles_check",
    description: "Check SRT or WebVTT subtitles for timing, overlaps, duration, line limits, and reading speed.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Subtitle text. Provide text or file, not both." },
        file: { type: "string", description: "Local .srt or .vtt file path. Provide text or file, not both." },
        format: { type: "string", enum: ["srt", "vtt"], description: "Subtitle format; detected from text or file when omitted." },
        maxLines: { type: "number", default: 2 },
        maxLineChars: { type: "number", default: 42 },
        maxCps: { type: "number", default: 17 },
        minDurationSec: { type: "number", default: 1 },
        strict: { type: "boolean", default: false },
      },
      additionalProperties: false,
    },
  },
];

function inputText(args) {
  const hasText = typeof args.text === "string";
  const hasFile = typeof args.file === "string";
  if (hasText === hasFile) throw new Error("Provide exactly one of text or file.");
  if (hasText) return { text: args.text, file: null };
  const absolute = resolve(args.file);
  if (!existsSync(absolute)) throw new Error(`File not found: ${absolute}`);
  return { text: readFileSync(absolute, "utf8"), file: absolute };
}

function positiveNumber(value, name, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number.`);
  return value;
}

const HANDLERS = {
  kit_lint(args) {
    const { text, file } = inputText(args);
    const result = lintFormat(args.format, text, { channel: args.channel });
    return { file, ...result };
  },
  kit_check(args) {
    const { text, file } = inputText(args);
    const strict = Boolean(args.strict);
    const checked = checkText({ text, file: file ?? "<mcp-text>", format: args.format, mode: args.mode ?? "content", channel: args.channel });
    const strictFailure = strict && (checked.notJustX.findings.length > 0 || checked.spelling.length > 0);
    return { ...checked, ok: checked.ok && !strictFailure, strict, file };
  },
  kit_validate(args) {
    if (typeof args.workspace !== "string" || !args.workspace.trim()) throw new Error("workspace is required.");
    const workspace = resolve(args.workspace);
    if (!existsSync(workspace)) throw new Error(`Workspace not found: ${workspace}`);
    return validateWorkspace(workspace);
  },
  kit_formats() {
    return { formats: FORMATS, channels: CHANNELS };
  },
  design_lint(args) {
    const { text, file } = inputText(args);
    const strict = Boolean(args.strict);
    const result = lintDesign(text, { file: file ?? "" });
    const strictFailure = strict && result.warningCount > 0;
    return { ...result, ok: result.ok && !strictFailure, strict, file };
  },
  subtitles_check(args) {
    const { text, file } = inputText(args);
    const format = args.format ?? detectFormat(text, file ?? "");
    const cues = parseSubtitles(text, format);
    const checked = checkSubtitles(cues, {
      maxLines: Math.round(positiveNumber(args.maxLines, "maxLines", 2)),
      maxLineChars: Math.round(positiveNumber(args.maxLineChars, "maxLineChars", 42)),
      maxCps: positiveNumber(args.maxCps, "maxCps", 17),
      minDurationSec: positiveNumber(args.minDurationSec, "minDurationSec", 1),
    });
    const strict = Boolean(args.strict);
    const warnings = checked.findings.filter((finding) => finding.severity === "warn").length;
    const strictFailure = strict && warnings > 0;
    return { ...checked, ok: checked.ok && !strictFailure, strict, format, file };
  },
};

function rpcError(id, code, message, data) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message, ...(data !== undefined ? { data } : {}) } };
}

function rpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

export function handleMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(message?.id, -32600, "Invalid Request");
  }
  const hasId = Object.prototype.hasOwnProperty.call(message, "id");
  if (!hasId) return null;
  const { id, method, params } = message;
  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: typeof params?.protocolVersion === "string" ? params.protocolVersion : "2025-06-18",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "content-agent-kit", version: VERSION },
      instructions: "Read-only content checks. Use kit_formats for format and channel keys. The server never writes files or calls the network.",
    });
  }
  if (method === "ping") return rpcResult(id, {});
  if (method === "tools/list") return rpcResult(id, { tools: TOOL_DEFINITIONS });
  if (method === "tools/call") {
    const name = params?.name;
    if (typeof name !== "string" || !HANDLERS[name]) return rpcError(id, -32602, `Unknown tool: ${String(name)}`);
    const args = params?.arguments ?? {};
    if (!args || typeof args !== "object" || Array.isArray(args)) return rpcError(id, -32602, "tool arguments must be an object");
    try {
      const result = HANDLERS[name](args);
      return rpcResult(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], isError: false });
    } catch (error) {
      return rpcResult(id, { content: [{ type: "text", text: `Error: ${error.message}` }], isError: true });
    }
  }
  return rpcError(id, -32601, `Method not found: ${method}`);
}

export function startMcpServer({ input = process.stdin, output = process.stdout } = {}) {
  let buffer = "";
  const write = (message) => output.write(`${JSON.stringify(message)}\n`);
  const processLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let message;
    try { message = JSON.parse(trimmed); }
    catch { write(rpcError(null, -32700, "Parse error")); return; }
    const response = handleMessage(message);
    if (response) write(response);
  };
  input.setEncoding("utf8");
  input.on("data", (chunk) => {
    buffer += chunk;
    for (let index = buffer.indexOf("\n"); index >= 0; index = buffer.indexOf("\n")) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 1);
      processLine(line);
    }
  });
  input.on("end", () => {
    if (buffer) processLine(buffer);
    buffer = "";
  });
}

const USAGE = `Usage:
  node tools/mcp.mjs

Starts an MCP stdio server over newline-delimited JSON-RPC 2.0.
Tools: ${TOOL_DEFINITIONS.map((tool) => tool.name).join(", ")}.
Read-only: no file writes, no network calls, no credentials.`;

export function main(argv = process.argv.slice(2)) {
  if (argv.includes("--help") || argv.includes("-h")) { console.log(USAGE); return; }
  if (argv.includes("--list")) { console.log(JSON.stringify({ tools: TOOL_DEFINITIONS.map((tool) => tool.name) })); return; }
  startMcpServer();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
