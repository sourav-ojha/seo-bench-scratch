---
type: feature-spec
id: FEATURE-003
title: User-Managed Finding Lifecycle and Priority Scoring
status: draft
origin: intake
risk: elevated
depends_on: FEATURE-001
delivery: none
source_sha: none
---

# User-Managed Finding Lifecycle and Priority Scoring

## 1. Context and problem statement

The SEO Workflow Orchestrator currently manages technical finding lifecycles automatically: findings transition between `new`, `open`, `resolved`, and `reopened` based on whether consecutive audits observe the issue. However, users cannot dismiss known intentional patterns (e.g. deliberate noindex on preview pages or third-party redirect targets), leading to persistent false alarms that clutter reports. Additionally, all findings within the same severity level are treated identically regardless of whether the affected page receives thousands of daily organic impressions or zero visits. A user-managed lifecycle and configurable priority scoring system is needed to prioritize high-impact issues and silence expected warnings.

## 2. Objective and expected behavior

Provide CLI commands to manage finding states (`seo findings ignore <site> <finding-id> [--reason <text>]`, `seo findings unignore <site> <finding-id>`, and `seo findings resolve <site> <finding-id>`); update the reconciliation engine to respect manual overrides across audits; and calculate a deterministic numeric `priorityScore` (0–100) combining issue severity, search traffic volume, and page depth.

## 3. Existing implementation analysis

- `src/technical/findings.ts`: Contains `reconcileFindings()` which merges previous and current findings, strictly assigning `new`, `open`, `resolved`, or `reopened`. Does not support `ignored` status or manual overrides.
- `src/technical/siteone-normalizer.ts`: Defines `TechnicalFinding` interface (`id`, `url`, `ruleId`, `severity`, `status`, `evidence`, `firstSeenAt`, `lastSeenAt`). Needs fields for `priorityScore`, `statusHistory`, and `ignoreReason`.
- `src/technical/audit.ts`: Contains `readFindings()` to load `<storage>/<siteId>/findings.json`.
- `src/cli.ts`: Registers `seo findings <site>`, displaying findings in table format. Needs subcommands for `ignore`, `unignore`, `resolve`, and filtering options.
- `src/search/normalizer/types.ts`: Defines `SearchMetricsSnapshot` containing URL-level clicks and impressions, which can supply traffic weighting to the priority scoring formula.

## 4. Scope and non-goals

In scope:
- User-managed statuses: `ignored` and manual `resolved` / `reopened`.
- CLI commands: `seo findings ignore`, `seo findings unignore`, `seo findings resolve`, and `seo findings list` with `--status` and `--min-priority` filters.
- Reconciler updates preserving `ignored` state across automated audit runs unless explicitly unignored.
- Configurable priority scoring formula in `SiteConfig` weighting severity, URL organic impressions, and page category.
- Excluding ignored findings from active issue counts in executive reports while preserving them in detailed logs.
- Audit history tracking in `findings.json` recording timestamp, previous status, new status, and optional user notes.

Non-goals:
- Multi-user authentication, roles, or team permission management (local-first CLI context).
- Automatic machine-learning classification of false positives.
- Third-party issue tracker synchronization (covered separately in GitHub Issue integration).
- Modifying source code or CMS content to resolve issues automatically.

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The CLI provides commands to mark findings as `ignored` with an optional explanatory note, and to `unignore` or manually `resolve` findings. |
| FR-2 | The reconciliation engine retains `ignored` finding status across future audit runs, preventing resurrected alerts for acknowledged issues. |
| FR-3 | Each technical finding is assigned a calculated `priorityScore` between 0 and 100 based on severity, page organic search impressions, and category. |
| FR-4 | The findings CLI supports filtering by status (`open`, `ignored`, `resolved`, `reopened`) and minimum priority score threshold. |
| FR-5 | Consolidated summary reports count only unignored actionable issues in active defect totals while presenting ignored findings in an appendix. |
| TR-1 | Finding state transitions and audit notes are persisted atomically in `findings.json` with ISO timestamps. |
| TR-2 | Priority calculations handle missing search data gracefully without throwing errors or halting the audit. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** an open finding in `findings.json` **When** `seo findings ignore sizetune finding-123 --reason "Expected noindex"` is executed **Then** the finding status updates to `ignored` and the reason note is recorded |
| AC-2 | FR-1 | **Given** an ignored finding **When** `seo findings unignore sizetune finding-123` executes **Then** the finding reverts to `open` status with an audit history log entry |
| AC-3 | FR-2 | **Given** a finding marked as `ignored` **When** a subsequent audit detects the exact same issue on the URL **Then** the finding remains in `ignored` status and is not reset to `open` |
| AC-4 | FR-3 | **Given** findings on high-impression URLs and zero-impression URLs **When** priority scoring executes **Then** findings on high-impression URLs receive higher priority scores than identical severity findings on zero-traffic URLs |
| AC-5 | FR-4 | **Given** a site with mixed finding statuses **When** `seo findings sizetune --status ignored` is executed **Then** only findings with `ignored` status are output to the terminal |
| AC-6 | FR-5 | **Given** an audit with 4 open findings and 2 ignored findings **When** summary reports are generated **Then** active issue count is reported as 4 and ignored count as 2 |
| AC-7 | TR-1 | **Given** multiple finding status updates **When** `findings.json` is inspected **Then** each updated finding contains a `statusHistory` array with dates, old statuses, and new statuses |
| AC-8 | TR-2 | **Given** an audit run with no Search Console data available **When** priority scoring calculates scores for findings **Then** calculations proceed using baseline traffic weight and complete without error |

## 7. Edge cases

- EC-1: user ignores an already ignored finding -> CLI updates the reason note and timestamp without creating duplicate history entries
- EC-2: finding on a URL not present in Search Console data -> priority calculation uses baseline 0 for traffic factor without erroring
- EC-3: unignored finding that was resolved in the latest crawl -> status updates directly to resolved
- EC-4: site config omits custom priority scoring configuration -> default documented weighting formula is applied

## 8. Error and failure scenarios

- ER-1: nonexistent finding ID provided to ignore command -> CLI exits with code 2 and unknown finding error
- ER-2: empty string provided for --reason when ignoring -> CLI exits with code 2 and validation message
- ER-3: corrupt findings.json file encountered -> CLI reports JSON syntax error and aborts without overwriting state

## 9. Technical considerations

- Updates `src/technical/findings.ts` to accept user overrides during `reconcileFindings()`.
- Priority formula: `priority = (severityWeight * 0.4) + (trafficPercentile * 0.4) + (depthFactor * 0.2)` scaled to 0–100.
- State history stored in `TechnicalFinding.statusHistory` as an array of `{ status, timestamp, reason, by }`.
- Preserves findings storage format compatibility for existing tools.

## 10. Security and performance

- Finding IDs and site IDs are strictly validated to prevent path traversal or injection.
- Finding reconciliation operates in-memory over indexed maps, executing in sub-second time even for thousands of findings.
- User input notes are sanitized of control characters before persisting to disk.

## 11. Testing and verification

- Run `pnpm test tests/findings-lifecycle.test.ts` (AC-1, AC-2, AC-3, AC-6, AC-7)
- Run `pnpm test tests/findings-priority.test.ts` (AC-4)
- Run `pnpm test tests/cli.test.ts` (AC-1, AC-5)

## 12. Assumptions and unresolved decisions

- Assumed: Default priority scoring uses 40% severity weight, 40% organic search impression volume percentile, and 20% URL structure factor.
- Assumed: User attribution for manual lifecycle actions uses the local system username or an optional `--by` parameter.
- Assumed: Ignored findings are retained in `findings.json` indefinitely unless explicitly deleted or purged.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
