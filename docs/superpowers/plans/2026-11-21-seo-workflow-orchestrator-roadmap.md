# SEO Workflow Orchestrator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a reliable, local-first SizeTune SEO audit CLI that produces preserved raw evidence, normalized findings, deterministic opportunities, and comparable reports.

**Architecture:** Treat every external tool as a replaceable adapter. The core owns configuration, URL inventory, run manifests, normalized versioned records, snapshots, comparisons, and reports; adapters only validate availability, execute a bounded tool invocation, and preserve/translate its output. Use filesystem storage throughout the MVP and model partial completion explicitly in the run manifest.

**Tech Stack:** Node.js 24 LTS (verify final support floor during Phase 0), TypeScript strict mode, pnpm workspaces, Commander, Zod, Pino, Vitest, YAML, native `fetch`, and filesystem storage.

**Spec:** `PRD.md`

## Global Constraints

- Adopt before building; record every selected or rejected tool in `docs/tool-evaluation/`.
- The MVP is local-first, CLI-only, filesystem-backed, and must not require an LLM, database, dashboard, background service, or commercial SEO API.
- Preserve raw tool output immutably and maintain a manifest with timestamps, tool versions, inputs, status, and errors.
- Treat crawled HTML, crawler output, and remote URLs as untrusted; validate targets, enforce allow-lists, redact secrets, and bound network/process resource use.
- A partial run is never reported as fully successful; unaffected steps may finish and must remain reportable.
- Measured facts, inferred opportunity signals, and recommendations must remain separately labeled in every report.
- Do not add MCP, CrUX, custom rule plugins, schedules, or GitHub Issue creation before the MVP exit gate.

## Review Focus

- A sitemap index contains malformed children, duplicates, redirects, and URL variants: inventory retains provenance and does not silently discard auditable URLs.
- A URL list or redirected URL crosses the configured host boundary: execution rejects it before an adapter can fetch it.
- SiteOne or Unlighthouse exits after writing partial output: the run is `partial` or `failed`, raw evidence is retained, and unrelated completed steps remain visible.
- GSC returns only top rows or omits dates with no data: reports expose completeness/freshness rather than treating absence as zero or a complete export.
- A finding is absent in a later incomplete run: comparison does not mark it resolved until the owning audit completed successfully.

---

## Research conclusions and decisions to lock in

### Adopted direction

| Area | Decision | Why it is the smallest safe MVP choice |
| --- | --- | --- |
| Product boundary | Build the CLI orchestration layer; do not embed or depend on CrawlSEO. | CrawlSEO is already a self-hosted Next.js/PostgreSQL dashboard with its own crawler, worker, scheduler, and MCP layer. That conflicts with the PRD's local filesystem and CLI boundary. It is a useful capability benchmark only. |
| Technical crawl | Evaluate SiteOne first through a fixture-backed and SizeTune POC, behind `TechnicalCrawlerAdapter`. | It is a self-contained cross-platform binary, supports bounded URL lists, CI exit behavior, and JSON output. Do not assume every PRD finding is available until the POC maps source evidence to the normalized schema. |
| Lab performance | Use a version-pinned Unlighthouse adapter after a clean-environment POC; retain a direct Lighthouse fallback only for diagnostic development, not a second site-wide runner. | Current Unlighthouse v1 is beta, requires Node 24.13.1+, and downloads browser/runtime assets. It supports sitemap/explicit URLs, bounded routes, repeated samples, a CI runner, and raw artifacts, but those runtime characteristics need an operational gate. |
| Search data | Use the official Search Console `searchAnalytics.query` endpoint with read-only OAuth first. | It has explicit read-only scope and supports dimensions required by the PRD, but returns top rows rather than a guaranteed complete data set and is subject to quotas. |
| Field data | Defer CrUX to post-MVP. | It is independent of the MVP end-to-end workflow and requires clear unavailable-data semantics; lab and field data must not be conflated. |
| CI regression gate | Add Lighthouse CI only after stable baseline reports exist. | It supplies assertions/budgets for a deliberately selected smoke URL set; it should not duplicate Unlighthouse's full-site scan. |

### ADRs required before Phase 1 exits

1. **ADR-001 — package shape:** the PRD proposes a pnpm monorepo; this plan recommends one publishable package with internal modules for the MVP because there is only one CLI consumer. Record the monorepo proposal and this explicit MVP rejection in the ADR. Revisit when a second independently versioned consumer exists.
2. **ADR-002 — tool contract:** define the adapter lifecycle as `preflight → execute → preserveRaw → normalize`, with no adapter allowed to write normalized or report files directly.
3. **ADR-003 — storage identity:** use a generated `runId`, immutable `runs/<runId>/raw`, schema-versioned normalized records, and a separate derived history index. Never infer a resolved finding from a non-complete source step.
4. **ADR-004 — auth and secrets:** use local OAuth authorization-code flow and OS-backed secret storage where available; a service-account mode is a separately documented optional provider only after validating property permissions. Never put tokens in site YAML, manifests, raw exports, or logs.
5. **ADR-005 — URL safety:** the configured canonical origin plus explicit include patterns is the fetch allow-list. Resolve redirects for evidence, but do not recursively crawl or pass off-origin targets to subprocess adapters.

### Evidence used in the recommendations

- [SiteOne documentation](https://github.com/janreges/siteone-crawler/blob/main/README.md) documents a self-contained macOS/Linux/Windows binary, JSON output, bounded URL-list mode, and CI exit behavior.
- [Unlighthouse v1 installation documentation](https://unlighthouse.dev/v1/guide/getting-started/installation) identifies its beta status, Node 24.13.1+ requirement, first-use runtime/browser downloads, explicit/sitemap URL discovery, sample median behavior, and CI JSON runner.
- [Google Search Analytics API reference](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) confirms the read-only scope, supported grouping dimensions, pagination parameters, and its top-row/coverage limitation; [quota guidance](https://developers.google.com/webmaster-tools/limits) requires range-aware, cache-aware request scheduling.
- [CrawlSEO](https://github.com/crawlseo/crawlseo) is MIT-licensed but deliberately out of scope as an adopted dependency because it is a Docker/Next.js/PostgreSQL application with a worker and dashboard.
- [Lighthouse CI](https://googlechrome.github.io/lighthouse-ci/docs/configuration.html) supports assertions and budgets, making it suitable for a later, small CI regression set rather than the bulk audit path.

## Phased roadmap

| Phase | Outcome | Exit gate | Explicitly deferred |
| --- | --- | --- | --- |
| 0. Discovery and architecture | Tool choices are evidence-backed and the contracts are frozen. | POCs produce real SizeTune output, evaluation docs, ADRs, fixture corpus, and go/no-go decisions for SiteOne and Unlighthouse. | Production workflow and OAuth UI. |
| 1. Trustworthy foundation | A configured site can be initialized, validated, safely discovered from sitemaps and user-provided URL lists, and stored as an inventory/run. | `seo init`, `seo config validate`, and `seo discover` work from fixtures and against SizeTune without credentials. | Internal crawling (defer until after MVP), audits, GSC, reports. |
| 2. Technical vertical slice | A SiteOne run yields raw evidence plus normalized technical findings. | `seo audit <site> --type technical` writes a complete/partial manifest and deterministic JSON/Markdown/CSV findings. | Performance and search audit paths. |
| 3. Performance vertical slice | A bounded Unlighthouse run yields labeled mobile/desktop lab results and regressions. | `seo audit <site> --type performance` preserves raw artifacts, records environment/version, and compares only complete matching strategies. | CrUX, thresholds that fail CI. |
| 4. Search intelligence and first full audit | Read-only GSC data drives explainable opportunity rules and `seo audit <site>` runs the three domains sequentially. | OAuth setup works locally; a full run continues after an optional integration failure and report states coverage/freshness/completeness. | Cannibalization as a conclusive claim, automatic remediation. |
| 5. Operationalize the MVP | The CLI is repeatable in GitHub Actions and usable by humans/agents via stable artifacts. | Clean-environment smoke run, test suite, sample workflow, retention behavior, CLI help/exit codes, and release checklist all pass. | Scheduler service, dashboard, MCP server, notifications, Issue creation. |

## Phase 0 — technical discovery and architecture (decision gate)

**Deliverables**

- `docs/tool-evaluation/{siteone,unlighthouse,search-console,crawlseo}.md`, each covering the PRD's 13 evaluation criteria and a clear adopt/reject/defer decision.
- A non-secret SizeTune POC record for SiteOne and Unlighthouse under a disposable, gitignored data path, plus sanitized JSON fixtures under `tests/fixtures/`.
- The five ADRs above and a data-contract document defining `RunManifest`, `UrlInventoryRecord`, `NormalizedFinding`, `PerformanceRecord`, `SearchMetricRecord`, and `OpportunityRecord`.
- An execution budget: max pages, per-host request rate, process timeout, storage ceiling, retention policy, and the Node/browser/binary version matrix.

**Tasks**

- [ ] Run SiteOne against a bounded SizeTune URL list, confirm JSON coverage for the required technical categories, capture tool version/exit code, and document unsupported categories rather than synthesizing them.
- [ ] Run Unlighthouse in a clean supported Node environment on a capped SizeTune route set with mobile and desktop strategies; record install time, cache behavior, raw artifact shape, sample behavior, memory, and failure modes.
- [ ] Exercise GSC query requests against a non-production test property or mocked transport; verify dimension combinations, pagination, timezone semantics, quota/backoff behavior, and completeness fields.
- [ ] Decide the tool versions and package model in ADRs; reject one overlapping crawler path before implementation begins.
- [ ] Build fixture generators/redaction rules from POC outputs; no live credential, cookie, or token may enter the repository.

**Exit criteria**

- One confirmed technical crawler and one confirmed bulk performance runner have machine-readable fixtures and a documented fallback/disable behavior.
- All schema keys used by later phases are frozen at `v1alpha1`; source-specific fields are nested, not leaked into core records.

## Phase 1 — CLI, configuration, safe discovery, and storage

**Deliverable:** A user can scaffold SizeTune, validate a YAML configuration, discover sitemap/sitemap-index and user-provided URL-list URLs, and inspect a persisted inventory. Internal link crawling is explicitly deferred until after MVP; SiteOne's technical audit may follow links as part of its bounded audit, but that output does not replace the core discovery inventory.

**Implementation slices**

1. Bootstrap strict TypeScript/pnpm/Vitest and the Commander entrypoint. Implement stdout/stderr conventions, JSON logging, `--verbose`, `--quiet`, `--dry-run`, and meaningful process exit codes.
2. Define the Zod-backed site configuration and resolver. Support environment-variable references only for secret-capable integration fields; fail with path-specific validation errors for invalid URL patterns, non-HTTPS production origins, contradictory include/exclude rules, or out-of-range limits.
3. Implement `LocalRunStore` and atomic manifest writes. A run starts `running`, ends `complete`, `partial`, or `failed`, and records each step's input fingerprint, timing, tool version, outputs, and redacted error.
4. Implement sitemap and sitemap-index fetching/parsing plus user-provided newline-delimited URL lists, URL canonicalization policy, inclusion/exclusion filtering, source aggregation, and inventory persistence. Keep redirects/canonicals as observations, not destructive rewriting.
5. Publish the sample SizeTune configuration and `seo init`, `seo sites list`, `seo sites show`, `seo config validate`, `seo discover`, `seo tools list`, and `seo tools check` help/documentation. The tools commands report configured integrations, detected versions, availability, and actionable missing-tool guidance without starting an audit.

**Required tests**

- Schema diagnostics, environment-reference redaction, and no-secret serialization.
- Sitemap cycles, malformed XML, duplicate/relative URLs, encoded URLs, URL-limit behavior, and include/exclude precedence.
- URL-list parsing, source provenance, duplicate merging, and rejection of off-origin or malformed entries.
- Atomic storage recovery and a partial discovery run that cannot masquerade as complete.

**Exit criteria**

- A non-credentialed command produces `.seo-data/sizetune/runs/<runId>/manifest.json` and normalized inventory with source provenance.
- Fixtures prove no off-origin URL reaches the fetch or subprocess boundary.

## Phase 2 — technical audit and normalized findings

**Deliverable:** SiteOne data becomes stable, attributable technical findings without guessing unsupported facts.

**Implementation slices**

1. Implement `ToolAdapter` and the SiteOne preflight/runner: resolve a configured binary, check its version, write only a bounded temporary URL list/config, execute with timeout/resource controls, and preserve stdout/stderr/raw JSON.
2. Implement `SiteOneNormalizer` with a source-to-rule mapping table. Each normalized record carries `schemaVersion`, stable identity inputs, severity, source tool/finding ID, affected URL, and evidence.
3. Implement finding identity/deduplication and first-seen/last-seen indexing. Equivalent output from a repeat run updates the same stable issue; a missed record is not resolved until a completed audit says so.
4. Implement JSON, Markdown, and CSV report projections for the technical domain, keeping evidence links/path references to immutable raw output.
5. Wire `seo audit <site> --type technical`, `seo findings <site>`, and `seo report <site>`.

**Required tests**

- Spawn contract and failures: missing binary, nonzero exit with raw output, timeout, malformed JSON, and no leaked command secrets.
- Mapping fixtures for status errors, redirect chains/loops, missing/duplicate metadata, heading/canonical/robots evidence, and an explicit unsupported-category case.
- Stable IDs across ordering changes and comparison behavior for a partial technical run.

**Exit criteria**

- A real SizeTune technical audit creates a reviewable report with only source-supported findings, plus a manifest that distinguishes tool failure from zero findings.
- MVP lifecycle support is limited to automatic `new`/`open`/`resolved`/`reopened` transitions derived from comparable complete runs. User-managed `ignored` status and manual lifecycle controls are deferred to post-MVP.

## Phase 3 — bulk lab performance and comparison

**Deliverable:** The CLI produces reproducible-enough labeled lab-performance observations without treating them as field data.

**Implementation slices**

1. Implement the Unlighthouse adapter behind the same lifecycle: preflight runtime/cache directory permissions, cap routes/concurrency, write strategy-specific config, run the CI reporter, and retain all raw artifacts.
2. Normalize per-URL and aggregate score/metric records with `strategy`, `sampleCount`, `selectedSample`, browser/Lighthouse/Unlighthouse versions, environment, and a literal `dataKind: "lab"`.
3. Extend snapshots/comparison to compare only like-for-like completed runs (same strategy and compatible metric schema); mark changed configuration as incomparable.
4. Extend reports with mobile/desktop lab sections and clearly worded variance/limited-evidence notes.
5. Add `seo audit <site> --type performance` and `seo compare <site>`.

**Required tests**

- Explicit sitemap/URL-list input for JavaScript-rendered route discovery, route cap, config fingerprinting, and runtime download/cache preflight.
- Median/multiple-sample output normalization, missing INP, malformed artifacts, and comparison refusal when strategies differ.
- A run with incomplete performance cannot cause a false performance improvement or resolution.

**Exit criteria**

- The same bounded URL set can run twice and produce raw reports, normalized metrics, and a truthful comparison labelled as lab data.

## Phase 4 — GSC and deterministic opportunities; compose the MVP workflow

**Deliverable:** The user can authenticate locally, collect attributable GSC metrics, receive explainable signals, and run one sequential end-to-end audit.

**Implementation slices**

1. Implement a pluggable credential store and local OAuth callback flow using `webmasters.readonly`; add property selection/validation and token redaction/revocation instructions.
2. Implement the GSC adapter with request plans by date range and dimension, bounded concurrency, retry/backoff, pagination, freshness timestamps, property/timezone metadata, row-coverage limitations, and raw response preservation.
3. Normalize immutable search metric records; distinguish zero-valued rows from absent/partial data. Do not model the Search Analytics response as a complete keyword/page database.
4. Implement configuration-backed deterministic rules: high impressions/low CTR, striking distance, declining clicks/impressions, high impressions/low clicks, and cannibalization candidates. Every result includes inputs, thresholds, comparison period, confidence, and a `candidate` label where required.
5. Compose `seo audit <site>` as sequential discover → technical → performance → search → normalize → snapshot → report. The planner declares dependencies and records skipped/failed downstream steps; it does not silently substitute tools.
6. Add `seo opportunities <site>` plus the consolidated executive/action-plan report sections.

**Required tests**

- OAuth callback state errors, missing/expired/revoked credentials, and token/log redaction.
- GSC pagination, quota/retry, omitted date, empty result, partial/top-row data, and date-timezone boundaries.
- Boundary tests for every opportunity threshold, prior-period comparisons, overlap-only cannibalization candidates, and reason/explanation stability.
- Full-workflow fixture: one optional integration fails, completed results and reports persist, manifest is `partial`, process exit is nonzero, and report names the incomplete domain.

**Exit criteria**

- With authorized SizeTune access, a single command delivers one complete or explicitly partial audit with all PRD MVP report formats and deterministic opportunity results.

## Phase 5 — hardening, CI compatibility, and MVP release

**Deliverable:** The project is portable across macOS/Linux, safe to automate externally, and documented for repeatable operation.

**Implementation slices**

1. Add retention/pruning as an explicit command with preview mode; preserve referenced raw evidence and never delete a run without an explicit retention decision.
2. Add a GitHub Actions sample that installs the pinned toolchain, restores only safe caches, supplies secrets through GitHub secrets, runs a bounded audit, uploads artifacts privately, and always publishes the manifest on failure.
3. Add a small Lighthouse CI smoke-budget example for a chosen fixed URL set; keep it separate from the full-site Unlighthouse audit and start with warning-only baselines.
4. Complete CLI reference, sample config, tool installation/troubleshooting, OAuth setup, schema documentation, raw-data/retention guidance, and integration limitation statements.
5. Run the release qualification matrix: unit tests, adapter fixture tests, clean-environment CLI smoke test, macOS/Linux install test, SizeTune POC, security/redaction checks, and a deliberate partial-failure drill.

**Required tests**

- Retention preview/delete parity and protection of historical raw evidence used by current comparison/report indexes.
- GitHub Actions environment with no credentials, invalid credentials, and a valid secrets path; all must leave understandable artifacts and no leaked secret.
- Cross-platform binary resolution and missing optional integration behavior.

**Exit criteria**

- The 16 MVP acceptance criteria in `PRD.md` have a linked test, POC, or manual acceptance record.
- A new developer can initialize SizeTune, run a bounded audit locally or in Actions, inspect an incomplete result safely, and compare two complete runs without hidden state.

## Post-MVP order

1. CrUX field-data adapter with explicit availability windows and a separate `dataKind: "field"` schema.
2. User-managed finding lifecycle controls, including `ignored` and manual reopen/resolve actions, plus configurable, documented priority scoring after users validate basic reports. MVP automatic lifecycle transitions are defined in Phase 2.
3. External scheduler templates, notifications, and regression policy configuration.
4. Read-only MCP/agent context that serves the already-stable artifacts; no run-triggering tool in the first iteration.
5. GitHub Issue/PR checks only after the false-positive and ownership model are agreed.
6. Any dashboard only after CLI-report consumption demonstrates a persistent workflow limitation.

## Dependencies and sequencing

```text
Phase 0: tool POCs + ADRs + fixtures
    ↓
Phase 1: config + storage + sitemap inventory
    ├── Phase 2: SiteOne technical audit ────┐
    └── Phase 3: Unlighthouse performance ───┼── Phase 4: GSC + workflow + reports
                                              ↓
                                   Phase 5: automation + release gate
```

Phases 2 and 3 may proceed in parallel only after Phase 1's data contracts and storage semantics are frozen. Phase 4 begins only when both adapters provide fixture-backed normalized records. Keep runtime execution sequential for the MVP even if implementation of the two adapters occurs in parallel.

## Decisions required from the product owner before implementation starts

1. Confirm the initial SizeTune canonical origin(s), crawl authorization, maximum page budget, and whether authenticated routes are in scope. The default recommendation is public, anonymous pages only.
2. Confirm the maximum raw-data retention period and storage budget. Recommendation: 90 days for routine raw artifacts, retain manifests/normalized reports indefinitely until a documented migration.
3. Confirm OAuth consent setup ownership and where the local callback is allowed to bind. Recommendation: loopback-only callback with `webmasters.readonly`.
4. Confirm whether GitHub Actions is allowed to access the live site and GSC credentials in the MVP. Recommendation: begin with a public, bounded technical/performance audit; add GSC after secret governance is approved.
5. Confirm that the initial Node floor may be set by the selected, pinned Unlighthouse release. Recommendation: use Node 24 LTS if the Phase 0 POC succeeds; otherwise evaluate the compatible maintained release before changing the architecture.

## Spec coverage check

- P0 requirements are covered across Phases 0–5: multi-site config, sitemap/inventory, technical and performance adapters, GSC, normalized records, reports, CLI, snapshots/comparisons, opportunity rules, and Actions compatibility.
- P1/P2 requirements are intentionally ordered after the MVP except the foundational workflow runner required to make `seo audit <site>` work.
- The PRD's post-MVP dashboard, advanced orchestration, scheduler service, paid-data integrations, automatic changes, and LLM dependency remain excluded.
- The only necessary scope clarification is the operational budget/authorization for SizeTune and GSC; implementation must not guess those values.
