---
type: feature-spec
id: FEATURE-005
title: Read-Only Model Context Protocol MCP Server for SEO Artifacts
status: draft
origin: intake
risk: low
depends_on: FEATURE-001
delivery: none
source_sha: none
---

# Read-Only Model Context Protocol MCP Server for SEO Artifacts

## 1. Context and problem statement

Developers and SEO practitioners increasingly use AI coding agents (such as Claude Desktop, Cursor, and Antigravity) to diagnose and fix technical website issues. Today, agents must be instructed to find and read disparate files across `.seo-data/<site>/runs/` and parse arbitrary JSON structures. The Model Context Protocol (MCP) provides an open standard for AI models to query tools and resources securely. Providing a dedicated read-only MCP server allows coding agents to query current SEO inventory, technical issues, performance metrics, and opportunity action plans through native tool calls without manual file navigation.

## 2. Objective and expected behavior

Provide a local read-only MCP server (`seo mcp`) communicating over stdio that exposes stable audit artifacts through standard MCP tools (`get_site_inventory`, `get_latest_audit_manifest`, `get_technical_findings`, `get_performance_records`, `get_opportunities`, `get_consolidated_report`) and MCP resources (`seo://sites/{siteId}/report`), strictly prohibiting mutating actions or audit execution triggers in this phase.

## 3. Existing implementation analysis

- `src/storage/local-run-store.ts`: Stores manifests, inventory, raw artifacts, and reports under `<storage>/<siteId>/runs/<runId>/`.
- `src/technical/audit.ts`: Contains `readFindings()` to load current findings.
- `src/config/sites.ts`: Contains `loadSiteConfig()` to discover and parse site YAML files.
- `src/reporting/consolidated-reports.ts`: Generates consolidated Markdown and JSON report strings.
- `src/cli.ts`: Entry point for CLI commands. Needs `seo mcp` command.

## 4. Scope and non-goals

In scope:
- Stdio-based MCP server compliant with the Model Context Protocol specification.
- Tools:
  - `get_site_inventory`: returns discovered URLs and discovery sources.
  - `get_latest_audit_manifest`: returns the most recent run status, timestamps, and step details.
  - `get_technical_findings`: returns technical SEO findings with optional filtering by severity and status.
  - `get_performance_records`: returns latest lab and field performance scores and CWV metrics.
  - `get_opportunities`: returns detected deterministic opportunities and candidate items.
  - `get_consolidated_report`: returns executive Markdown or JSON audit reports.
- Resources: `seo://sites/{siteId}/report` and `seo://sites/{siteId}/findings`.
- CLI command `seo mcp` to start the server over stdio.

Non-goals:
- Mutating tools (no `run_audit`, `delete_run`, or `ignore_finding` tools in this read-only iteration).
- Network-exposed SSE or WebSocket MCP transports (stdio only for local agent security).
- LLM inference generation inside the server (the server provides data to the external client).

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The CLI provides a `seo mcp` command that launches a standard MCP server communicating over process stdio. |
| FR-2 | The server registers read-only MCP tools providing structured access to site inventory, manifests, findings, performance records, and opportunities. |
| FR-3 | The server provides MCP resource endpoints exposing the latest consolidated reports and technical findings. |
| FR-4 | The server operates exclusively in read-only mode and registers no tools capable of modifying files or initiating crawls. |
| TR-1 | The server adheres strictly to the JSON-RPC 2.0 protocol and MCP specification standards. |
| TR-2 | Tool responses provide token-efficient summaries and optional pagination to prevent overwhelming model context windows. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** the command `seo mcp` **When** started by an MCP client **Then** it initializes standard JSON-RPC communication over stdio and responds to protocol handshake |
| AC-2 | FR-2 | **Given** an audited site **When** an agent calls `get_technical_findings` with `siteId: "sizetune"` **Then** the server returns a list of technical finding objects with severity and URLs |
| AC-3 | FR-2 | **Given** an audited site with opportunity rules evaluated **When** an agent calls `get_opportunities` with `siteId: "sizetune"` **Then** detected opportunity records with explanations are returned |
| AC-4 | FR-3 | **Given** an MCP client requesting resource `seo://sites/sizetune/report` **When** read **Then** the latest consolidated Markdown report content is returned |
| AC-5 | FR-4 | **Given** the full tool catalog exposed by the MCP server **When** inspected **Then** all registered tools have read-only schemas and no mutating commands exist |
| AC-6 | TR-1 | **Given** invalid JSON-RPC messages received over stdio **When** processed **Then** standard JSON-RPC error codes are returned without terminating the server process |
| AC-7 | TR-2 | **Given** an audit with 500 findings **When** `get_technical_findings` is invoked with a severity filter **Then** only matching findings are returned, keeping payload size bounded |

## 7. Edge cases

- EC-1: site configuration exists but no audits have run yet -> tools return an empty collection with an informative message rather than throwing an error
- EC-2: agent requests a site ID that is not configured -> tool returns a clean error message indicating the site was not found
- EC-3: client disconnects or closes standard input -> server detects EOF and exits cleanly with code 0
- EC-4: findings file is empty -> tool returns zero items with success status

## 8. Error and failure scenarios

- ER-1: client sends invalid arguments to a tool -> server returns standard JSON-RPC invalid params error (-32602)
- ER-2: client invokes an unrecognized tool name -> server returns method not found error (-32601)
- ER-3: filesystem read error when accessing an artifact -> server returns a structured tool error response describing the read failure

## 9. Technical considerations

- Implements standard MCP stdio protocol using `@modelcontextprotocol/sdk` or native JSON-RPC stdio reader/writer.
- Reads files directly from local storage paths defined in `SiteConfig`.
- Formatting helper truncates excessive verbose evidence to conserve agent context window budget.

## 10. Security and performance

- Stdio transport ensures the server is accessible only to the parent process and prevents remote network access.
- Strictly read-only file access: all write, spawn, and mutation code paths are omitted from the MCP server module.
- In-memory caching of site configurations ensures responses execute in milliseconds.

## 11. Testing and verification

- Run `pnpm test tests/mcp-server.test.ts` (AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7)
- Run `pnpm test tests/cli.test.ts` (AC-1)

## 12. Assumptions and unresolved decisions

- Assumed: Stdio is the required transport for local AI coding agent integrations (Claude Desktop, Cursor, Antigravity).
- Assumed: Run execution via MCP tools is deferred to post-MVP iterations to guarantee local human control over long-running crawlers.
- Assumed: Default response limit is 50 items per query to maintain model context budget.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
