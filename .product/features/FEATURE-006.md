---
type: feature-spec
id: FEATURE-006
title: Automated GitHub Issue Creation and Pull-Request SEO Checks
status: draft
origin: intake
risk: elevated
depends_on: FEATURE-001
delivery: none
source_sha: none
---

# Automated GitHub Issue Creation and Pull-Request SEO Checks

## 1. Context and problem statement

SEO findings and performance regressions identified by audits often require engineering intervention to fix (e.g., broken links, missing canonical tags, uncompressed images, or LCP regressions). Currently, users must manually copy findings into project trackers and manually verify that pull requests do not introduce new regressions. Automating GitHub Issue synchronization for prioritized defects and providing a dedicated pull-request check command enables development teams to integrate SEO monitoring directly into their existing Git pull request workflows.

## 2. Objective and expected behavior

Provide a `seo issues sync <site> [--dry-run]` command that idempotently creates and resolves GitHub Issues for prioritized findings using deterministic issue fingerprinting; and a `seo check-pr <site> [--base-run <runId>]` command that audits PR branch changes against a baseline, outputs GitHub Actions summary annotations, and fails the check if configured regression budgets are violated.

## 3. Existing implementation analysis

- `src/technical/findings.ts`: Maintains findings with stable IDs and status lifecycle (`new`, `open`, `resolved`, `reopened`).
- `src/technical/performance-comparison.ts`: Compares performance runs and calculates regressions.
- `src/storage/local-run-store.ts`: Stores run manifests and artifacts.
- `src/config/schema.ts`: Defines `SiteConfig`. Needs `github` configuration schema (`repository`, `labels`, `minSeverity`, `assignees`, `prBudget`).
- `src/cli.ts`: Entry point. Needs `seo issues` and `seo check-pr` commands.

## 4. Scope and non-goals

In scope:
- `seo issues sync <site>` command with `--dry-run` support.
- Idempotent issue tracking using embedded HTML comment fingerprints (`<!-- seo-finding-id: <id> -->`).
- Automatic issue closure when linked findings transition to `resolved`.
- `seo check-pr <site>` command comparing PR audit against a baseline run.
- GitHub Actions workflow step summary (`$GITHUB_STEP_SUMMARY`) and annotation formatting (`::error::`, `::warning::`).
- Configurable regression budgets (e.g. max allowed performance score drop, max new critical findings).

Non-goals:
- Supporting Jira, Linear, or Asana issue trackers (GitHub Issues only in this slice).
- Automatically modifying source code or opening pull requests with code fixes.
- Two-way comment synchronization or conversational thread replies.

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The CLI provides `seo issues sync <site>` to create and update GitHub Issues for active high-priority findings. |
| FR-2 | Issue synchronization uses embedded finding fingerprints to ensure idempotent operations without creating duplicate issues. |
| FR-3 | The sync command automatically closes corresponding GitHub Issues when a finding is verified as resolved. |
| FR-4 | The CLI provides `seo check-pr <site>` to compare PR audit results against a baseline and generate PR summary reports. |
| FR-5 | `SiteConfig` supports configurable issue labels, minimum severity thresholds, and PR failure budgets. |
| TR-1 | GitHub API requests authenticate using standard `GITHUB_TOKEN` and handle API rate limiting gracefully. |
| TR-2 | PR checks emit GitHub Actions workflow annotations and write Markdown reports to the step summary file when present. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** 2 new critical findings and a valid `GITHUB_TOKEN` **When** `seo issues sync sizetune` executes **Then** 2 distinct GitHub Issues are opened with affected URLs, evidence, and configured labels |
| AC-2 | FR-2 | **Given** an open GitHub Issue for finding `f-404-about` **When** `seo issues sync sizetune` runs again and the finding persists **Then** the existing issue remains open and no duplicate issue is created |
| AC-3 | FR-3 | **Given** an open GitHub Issue linked to a finding **When** the finding is marked resolved in the latest audit and sync runs **Then** the issue is closed with an automated resolution comment |
| AC-4 | FR-4 | **Given** a PR branch audit compared against a baseline run **When** `seo check-pr sizetune --base-run run-100` executes **Then** it generates a markdown comparison table and exits with code 1 if regressions exceed budget |
| AC-5 | FR-5 | **Given** a site configuration with `minSeverity: "critical"` **When** an audit has medium and critical findings **Then** issues are created only for the critical findings |
| AC-6 | TR-1 | **Given** a missing or invalid `GITHUB_TOKEN` **When** issue sync is triggered **Then** an authentication error is displayed and the CLI exits with code 2 |
| AC-7 | TR-2 | **Given** a PR check audit with a detected regression running in GitHub Actions **When** executed **Then** the process outputs `::warning::` workflow annotations and writes markdown to `$GITHUB_STEP_SUMMARY` |

## 7. Edge cases

- EC-1: audit has 0 open findings -> issue sync reports 0 issues to create and exits 0
- EC-2: PR check has identical metrics to baseline -> PR check outputs no-regression message and exits 0
- EC-3: GitHub API returns rate limit response -> sync logs rate limit reset time and exits cleanly without unhandled crash
- EC-4: --dry-run option provided -> issues sync prints formatted issue titles and bodies to stdout without calling the GitHub API

## 8. Error and failure scenarios

- ER-1: invalid repository format in site config -> CLI prints repository format error and exits 2
- ER-2: network disconnect during issue sync -> CLI logs network failure and marks sync step as failed
- ER-3: baseline run specified in --base-run does not exist -> CLI reports unknown baseline run error and exits 2

## 9. Technical considerations

- Uses GitHub REST API (`https://api.github.com/repos/{owner}/{repo}/issues`) via native `fetch`.
- Embedded fingerprint: `<!-- seo-orchestrator-finding: {findingId} -->` inside issue body markdown.
- Supports GitHub Enterprise or custom API endpoints via `GITHUB_API_URL` environment variable.

## 10. Security and performance

- GitHub tokens are accessed only from environment variables (`GITHUB_TOKEN`, `GH_TOKEN`) and never saved to site configuration, manifests, or logs.
- Pagination is implemented to inspect existing open repository issues without unbounded memory consumption.
- Rate limiting headers (`x-ratelimit-remaining`) are monitored to throttle batch requests.

## 11. Testing and verification

- Run `pnpm test tests/github-issues.test.ts` (AC-1, AC-2, AC-3, AC-5, AC-6)
- Run `pnpm test tests/pr-checks.test.ts` (AC-4, AC-7)
- Run `pnpm test tests/cli.test.ts` (AC-1, AC-4)

## 12. Assumptions and unresolved decisions

- Assumed: Standard `GITHUB_TOKEN` provided by GitHub Actions has `issues: write` permission when issue sync is enabled.
- Assumed: Finding fingerprints embedded in issue markdown bodies are sufficient for deduplication without external state storage.
- Assumed: Default PR regression budget fails the PR check if performance score drops by >= 10 points or if any new critical findings are introduced.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
