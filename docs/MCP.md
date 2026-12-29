# Optional MCP wrapper

`tools/mcp.mjs` is a zero-dependency MCP stdio server that exposes read-only content checks over newline-delimited JSON-RPC 2.0. It uses Node 20+, makes no network calls, writes no files, and stores no credentials. Host agents and MCP clients can call the same checks as the CLI without shelling out.

## Start the server

```text
node tools/mcp.mjs
node tools/mcp.mjs --help
node tools/mcp.mjs --list
```

The server reads JSON-RPC messages from stdin and writes responses to stdout. It exits when stdin closes. Add it to your MCP client configuration yourself; the kit does not edit global configuration. Example for a host that uses a local command array:

```json
{
  "mcp": {
    "content-agent-kit": {
      "type": "local",
      "command": ["node", "/absolute/path/to/content-agent-kit/tools/mcp.mjs"]
    }
  }
}
```

Check your host's MCP documentation for the exact config location and key names.

## Tools

| Tool | Inputs | What it returns |
|---|---|---|
| `kit_lint` | `text` or `file`, `format`, optional `channel` | Format contract lint result with errors, warnings, and stats |
| `kit_check` | `text` or `file`, `format`, optional `channel`, `mode`, `strict` | Combined format lint, `not-just-x` score and findings, spelling, blockers, and gaps |
| `kit_validate` | `workspace` directory | Workspace validation: content.json, brief, sources ledger, QA decision, outputs, repurposed files |
| `kit_formats` | none | All 16 format contracts and 11 channel profiles |
| `design_lint` | `text` or `file`, optional `strict` | Static HTML/CSS design lint findings and counts |
| `subtitles_check` | `text` or `file`, optional `format`, limits, `strict` | SRT/WebVTT timing, line, duration, and reading-speed findings |

Provide exactly one of `text` or `file` for tools that accept both. File paths are resolved on the local machine where the server runs. `strict: true` makes advisory `not-just-x` or spelling findings, design warnings, or subtitle warnings fail.

## Protocol behavior

- Supports `initialize`, `ping`, `tools/list`, and `tools/call`. Notifications without an `id` are ignored.
- `initialize` echoes the client's protocol version when provided, otherwise returns `2025-06-18`, and reports tools capability and server info.
- Unknown methods return JSON-RPC error `-32601`; unknown tools return `-32602`; invalid requests return `-32600`; malformed JSON lines return `-32700`.
- Tool execution errors (missing file, missing workspace, both `text` and `file`) return a normal tool result with `isError: true` and a readable message, not a crash.
- Tool results include a JSON text block; domain failures such as a failed format check stay in the JSON `ok` field instead of `isError`.

## Safety and limits

- Read-only: the server never writes files, creates workspaces, runs updates, sends messages, or calls the network.
- It exposes no asset search, publishing, analytics import, or render tools because those either need network, write files, or start a browser.
- It does not include authentication; use it in a local stdio host trusted with local file reads.
- Evaluation and workspace paths remain local; do not point it at secrets or private archives.
- `tests/mcp.test.mjs` covers protocol initialization, notifications, listing, every tool, errors, and a spawned stdio process with line-delimited input.
