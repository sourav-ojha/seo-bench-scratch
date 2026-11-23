---
type: feature-spec
id: FEATURE-002
title: CrUX Field-Data Performance Adapter
status: draft
origin: intake
risk: elevated
depends_on: FEATURE-001
delivery: none
source_sha: none
---

# CrUX Field-Data Performance Adapter

## 1. Context and problem statement

The SEO Workflow Orchestrator currently collects synthetic lab performance metrics through Unlighthouse. Lab measurements capture controlled single-run conditions on synthetic hardware, but cannot reflect real-world user device distributions, actual network latencies, or real-user Core Web Vitals (CWV) measured by Google. The Chrome User Experience Report (CrUX) API provides official real-user measurement distributions (LCP, CLS, INP, FCP) aggregated over 28-day rolling windows. Integrating CrUX allows developers to monitor real-user pass/fail thresholds and distinguish laboratory regressions from actual field user experience.

## 2. Objective and expected behavior

Provide a dedicated `CruxAdapter` and normalizer that queries the official Google Chrome User Experience Report API for in-scope URLs and origins, preserves raw API responses under `.seo-data/<site>/runs/<runId>/raw/crux/`, normalizes records under a distinct `dataKind: "field"` schema, handles low-traffic insufficient data gracefully, and integrates field observations into consolidated reports alongside lab data.

## 3. Existing implementation analysis

- `src/technical/tool-adapter.ts`: Defines `ToolAdapter` lifecycle interface (`preflight`, `execute`, `preserveRaw`, `normalize`).
- `src/technical/performance-adapter.ts`: Unlighthouse lab performance runner producing synthetic metrics.
- `src/technical/performance-normalizer.ts`: Normalizes lab data with `dataKind: "lab"`, browser version, and Lighthouse scores.
- `src/workflow/runner.ts`: Orchestrates workflow execution across discovery, technical, performance, and search domains.
- `src/reporting/consolidated-reports.ts`: Renders consolidated Markdown, JSON, and CSV reports.
- `src/config/schema.ts`: Defines `SiteConfig` schema. Needs `crux` integration settings (`enabled`, `apiKey`, `formFactors`).

## 4. Scope and non-goals

In scope:
- `CruxAdapter` implementation adhering to the standard adapter contract.
- Query generation for both URL-level and origin-level CrUX endpoints across `PHONE` and `DESKTOP` form factors.
- Normalization schema `CruxMetricRecord` with literal `dataKind: "field"`, 28-day collection period, p75 values, and percentile distributions for LCP, CLS, INP, and FCP.
- Fallback logic from URL-level to origin-level metrics when URL traffic is insufficient.
- Preserving raw response payloads in immutable run storage.
- Adding field performance sections to Markdown, JSON, and CSV reports.
- CLI integration via `seo audit <site> --type field` and inclusion in full sequential `seo audit <site>`.

Non-goals:
- Ingesting full BigQuery CrUX multi-terabyte raw datasets.
- PageSpeed Insights API aggregation (CrUX API directly supplies the required field CWV distributions).
- Synthesizing or guessing field metrics when Google reports insufficient data.
- Live real-user monitoring (RUM) JavaScript beacon injection.

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The CLI queries the Google CrUX API using a configured API key or environment variable for audited URLs and origins. |
| FR-2 | The adapter supports querying both mobile (`PHONE`) and desktop (`DESKTOP`) form factors independently. |
| FR-3 | Normalization produces versioned `CruxMetricRecord` objects with `dataKind: "field"`, collection period dates, p75 metric values, and good/needs-improvement/poor distribution percentages. |
| FR-4 | The adapter detects insufficient URL-level field data and records an explicit `insufficient_data` status or falls back to origin-level metrics if configured. |
| FR-5 | Consolidated audit reports present field metrics in a dedicated section clearly labeled with availability windows and distinct from lab performance data. |
| TR-1 | Raw CrUX JSON responses are preserved immutably in `<runPath>/raw/crux/` before normalization. |
| TR-2 | CrUX requests implement rate limiting and exponential backoff to respect Google API quota constraints. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** valid Google API credentials and a site with public Chrome traffic **When** `seo audit sizetune --type field` executes **Then** the CrUX adapter fetches metric records and writes raw response JSON to storage |
| AC-2 | FR-2 | **Given** a site configured for mobile and desktop field analysis **When** the CrUX adapter executes **Then** it generates separate metric entries for `PHONE` and `DESKTOP` form factors |
| AC-3 | FR-3 | **Given** raw CrUX API responses **When** normalized **Then** output records include `dataKind: "field"`, 28-day start and end dates, and numeric p75 values for LCP, CLS, and INP |
| AC-4 | FR-4 | **Given** a low-traffic URL with no URL-level CrUX records **When** queried **Then** the adapter marks the URL status as `insufficient_data` without throwing an unhandled exception |
| AC-5 | FR-5 | **Given** an audit run containing both lab and field metrics **When** `seo report sizetune` renders Markdown and JSON **Then** lab and field metrics appear in separate sections with distinct labels and caveats |
| AC-6 | TR-1 | **Given** an executed CrUX audit **When** inspecting the run artifacts **Then** exact raw API JSON payloads are present under `.seo-data/<site>/runs/<runId>/raw/crux/` |
| AC-7 | TR-2 | **Given** HTTP 429 quota responses from the CrUX API **When** requests execute **Then** the adapter retries with exponential backoff up to 3 times before logging a partial failure |

## 7. Edge cases

- EC-1: site domain has zero field data in CrUX -> adapter records domain-level insufficient data note and completes without failing the audit
- EC-2: URL redirects to another path -> adapter queries the canonical target and logs the queried URL
- EC-3: INP metric missing from older CrUX responses -> normalizer sets INP to null while preserving valid LCP, CLS, and FCP data
- EC-4: partial API response missing one form factor -> adapter preserves available form factor and marks missing form factor as unavailable

## 8. Error and failure scenarios

- ER-1: invalid or missing CrUX API key -> adapter records authentication error in manifest step and exits with partial status
- ER-2: network timeout connecting to googleapis.com -> adapter retries, logs timeout error, and records incomplete field domain
- ER-3: malformed JSON response from API -> adapter preserves raw payload, logs format error, and marks step partial

## 9. Technical considerations

- Communicates with `https://chromeuxreport.googleapis.com/v1/records:queryRecord`.
- Uses native `fetch` with AbortController timeout and rate-limited batching (max 5 concurrent requests).
- Stores credentials via `GOOGLE_CRUX_API_KEY` environment variable or site configuration.
- Integrates into `SiteConfig.integrations.crux` and `SiteConfig.audits.fieldPerformance`.

## 10. Security and performance

- API keys are retrieved from environment variables or site configuration and strictly redacted from manifests, reports, and logs.
- Request rate is bounded to avoid hitting Google CrUX per-minute project quotas.
- Raw JSON responses are validated and stored locally without external telemetry transmission.

## 11. Testing and verification

- Run `pnpm test tests/crux-adapter.test.ts` (AC-1, AC-2, AC-4, AC-6, AC-7)
- Run `pnpm test tests/crux-normalizer.test.ts` (AC-3, AC-5)
- Run `pnpm test tests/reports.test.ts` (AC-5)

## 12. Assumptions and unresolved decisions

- Assumed: Google CrUX API authentication uses a standard Google Cloud API key (`GOOGLE_CRUX_API_KEY`) passed as a query parameter or header.
- Assumed: The 28-day rolling window provided by the CrUX API is the canonical time window for field measurements.
- Assumed: Form factors defaults to `PHONE` and `DESKTOP` to match the dual-strategy lab performance model.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
