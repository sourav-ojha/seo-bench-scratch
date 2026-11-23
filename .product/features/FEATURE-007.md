---
type: feature-spec
id: FEATURE-007
title: Local SEO Web Dashboard and Multi-Site Overview
status: draft
origin: intake
risk: low
depends_on: FEATURE-001
delivery: none
source_sha: none
---

# Local SEO Web Dashboard and Multi-Site Overview

## 1. Context and problem statement

While the command-line interface provides comprehensive reporting across JSON, Markdown, and CSV formats, visualizing multi-audit historical trends, comparing scores across multiple configured websites, and interactively filtering hundreds of technical findings can be cumbersome in terminal windows. A lightweight, local-first web dashboard that reads existing `.seo-data` artifacts without requiring an external database or cloud service gives users an intuitive visual interface to inspect audits, explore historical performance charts, and navigate opportunity action plans.

## 2. Objective and expected behavior

Provide a local web dashboard command (`seo dashboard [--port <port>] [--open]`) that starts a zero-dependency loopback HTTP server and serves a self-contained web application displaying a multi-site overview table, historical performance score timelines, interactive technical finding filters, and opportunity action plan explorers.

## 3. Existing implementation analysis

- `src/storage/local-run-store.ts`: Manages run storage paths under `<storage>/<siteId>/runs/<runId>/`.
- `src/config/sites.ts`: Lists and loads configured sites.
- `src/technical/audit.ts`: Reads findings from `<storage>/<siteId>/findings.json`.
- `src/technical/performance-comparison.ts`: Provides performance snapshot comparison data.
- `src/reporting/consolidated-reports.ts`: Renders executive report summaries.
- `src/cli.ts`: Entry point. Needs `seo dashboard` command.

## 4. Scope and non-goals

In scope:
- `seo dashboard` command supporting `--port <number>` and `--open` options.
- Embedded HTTP server using native `node:http` serving API endpoints and static assets.
- Web UI views:
  - Multi-site overview (sites list, latest audit date, performance score, active issues).
  - Historical performance trends chart (Lighthouse score and CWV progressions over time).
  - Interactive finding explorer (filtering by severity, status, category, and URL search).
  - Opportunity browser (action plan cards, impact confidence, affected queries/pages).
- Read-only REST API endpoints serving local JSON artifacts.

Non-goals:
- Cloud-hosted multi-tenant SaaS application or public internet hosting.
- User authentication, passwords, or role-based access control.
- Editing website configuration or triggering destructive actions through the web UI.
- External database requirement (persists strictly on the local filesystem).

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The CLI provides a `seo dashboard [--port <number>] [--open]` command that launches an embedded local HTTP server. |
| FR-2 | The dashboard UI renders a multi-site overview table displaying all configured sites, latest run statuses, and defect summaries. |
| FR-3 | The dashboard provides visual timeline charts of historical performance scores and finding counts across past runs. |
| FR-4 | The finding explorer allows interactive filtering by severity, category, status, and affected URL text search. |
| FR-5 | The opportunity view displays prioritized action plans with rationale and candidate queries/pages. |
| TR-1 | The local HTTP server binds strictly to the loopback address (`127.0.0.1`) to ensure security. |
| TR-2 | The dashboard REST API delivers responses with sub-100ms latency by reading local storage files. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** the command `seo dashboard --port 3456` **When** executed **Then** a local HTTP server starts on `http://127.0.0.1:3456` and serves the web application |
| AC-2 | FR-2 | **Given** multiple configured sites with audit history **When** the dashboard home page loads **Then** each site appears in the multi-site overview table with its latest performance score and issue count |
| AC-3 | FR-3 | **Given** a site with 3 or more audit runs **When** the user views the site trends page **Then** interactive charts render performance score and finding count progressions across runs |
| AC-4 | FR-4 | **Given** a site with 30 findings across different severities **When** the user filters by `critical` severity in the web UI **Then** only critical findings are rendered in the table |
| AC-5 | FR-5 | **Given** detected opportunities in the latest run **When** the opportunity tab is selected **Then** opportunity cards display the signal type, confidence, and candidate URLs |
| AC-6 | TR-1 | **Given** the dashboard server running **When** inspecting network socket bindings **Then** the server is bound only to `127.0.0.1` and does not accept remote network traffic |
| AC-7 | TR-2 | **Given** an HTTP request `GET /api/sites` **When** received by the server **Then** a JSON response containing site metadata is returned with HTTP 200 within 100ms |

## 7. Edge cases

- EC-1: site storage has no completed runs -> dashboard displays empty state guiding the user to run an audit
- EC-2: configured port is already occupied by another process -> server reports port collision error and suggests alternate port
- EC-3: site has only one audit run -> trend charts display a single baseline point without rendering errors
- EC-4: browser disconnects during API transfer -> server cleans up connection without logging unhandled socket exceptions

## 8. Error and failure scenarios

- ER-1: invalid or privileged port number provided -> CLI prints port validation error and exits with code 2
- ER-2: API request for unknown site ID -> server returns HTTP 404 with structured JSON error message
- ER-3: malformed query parameters in API call -> server returns HTTP 400 with parameter validation details

## HTTP contract

- `GET /api/sites`
- `GET /api/sites/:siteId/runs`
- `GET /api/sites/:siteId/findings`
- `GET /api/sites/:siteId/performance`
- `GET /api/sites/:siteId/opportunities`
- `GET /api/sites/:siteId/reports/:runId`

## 9. Technical considerations

- Uses Node.js built-in `node:http` to avoid heavy web framework dependencies.
- Serves static assets (HTML, CSS, JS) from a compiled `dist/dashboard` or `src/dashboard/public` directory.
- Assets bundle self-contained lightweight charting (e.g. Chart.js or canvas-based visualizer) without external CDN requests.

## 10. Security and performance

- Loopback-only binding (`127.0.0.1`) prevents accidental exposure over local area networks or public interfaces.
- Static file server validates requested paths against directory boundaries to prevent path traversal attacks.
- Read-only endpoints perform no disk writes or system modifications.

## 11. Testing and verification

- Run `pnpm test tests/dashboard-server.test.ts` (AC-1, AC-6, AC-7)
- Run `pnpm test tests/dashboard-api.test.ts` (AC-2, AC-3, AC-4, AC-5)
- Run `pnpm test tests/cli.test.ts` (AC-1)

## 12. Assumptions and unresolved decisions

- Assumed: The dashboard is an on-demand developer tool started locally via CLI rather than a persistent background server.
- Assumed: Loopback binding `127.0.0.1` is sufficient security for local execution without requiring user authentication.
- Assumed: Default port is 3456 with automatic fallback or clear error guidance if occupied.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
