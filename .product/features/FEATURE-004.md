---
type: feature-spec
id: FEATURE-004
title: External Scheduler Templates and Change Notifications
status: draft
origin: intake
risk: low
depends_on: FEATURE-001
delivery: none
source_sha: none
---

# External Scheduler Templates and Change Notifications

## 1. Context and problem statement

Currently, the SEO Workflow Orchestrator must be invoked manually from the command line. While Phase 5 introduces a sample CI workflow, website owners need recurring scheduled monitoring (daily or weekly) and proactive alerts when performance drops, new broken links or crawl errors appear, or significant organic search trends emerge. Instead of building an unnecessary persistent daemon service with complex state, the orchestrator should provide production-ready scheduling templates for standard operating system schedulers (cron, systemd) and CI platforms, coupled with a lightweight notification dispatcher that evaluates configurable regression policies and alerts users via webhooks.

## 2. Objective and expected behavior

Provide documented execution templates for cron, systemd timers, and scheduled GitHub Actions workflows; define configurable regression policies in `SiteConfig` (detecting performance drops, new critical findings, or search declines); implement a notification dispatcher supporting HTTP webhooks (Slack, Discord, generic webhooks); and add a `seo notify <site> [--dry-run]` command that evaluates audit outcomes and sends alerts.

## 3. Existing implementation analysis

- `src/config/schema.ts`: Defines `SiteConfig`. Needs `notifications` schema (channels, webhook URLs) and `regressionPolicies` (thresholds for score drops, new critical findings).
- `src/technical/performance-comparison.ts`: Contains comparison logic between latest and previous performance runs, identifying regressions.
- `src/workflow/runner.ts`: Orchestrates audits and returns `WorkflowResult`. Can invoke notification evaluation at the conclusion of an audit run.
- `src/cli.ts`: Entry point for CLI commands. Needs `seo notify` command.

## 4. Scope and non-goals

In scope:
- Scheduler configuration templates under `templates/scheduler/` for Linux cron, systemd timer/service units, and GitHub Actions scheduled workflow (`.github/workflows/scheduled-audit.yml`).
- Configurable regression policies in `SiteConfig` defining alert triggers (performance score degradation >= X, new critical/high findings >= Y, click decline >= Z%).
- Notification dispatcher supporting HTTP POST webhooks (Slack and Discord payload formatting) and terminal event logs.
- `seo notify <site> [--dry-run]` CLI command to preview or test alert dispatches.
- Automatic optional notification dispatch upon completion of `seo audit <site>`.

Non-goals:
- Building an internal long-running scheduling daemon or job queue service.
- Two-way interactive chat bots (Slack/Discord bot apps).
- SMS or telephonic paging integrations (PagerDuty, Twilio).
- Proprietary cloud notification brokers.

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | The project provides ready-to-use scheduling templates for cron, systemd timers, and recurring GitHub Actions workflows. |
| FR-2 | The system includes a notification dispatcher that sends formatted alert payloads to configured HTTP webhooks (Slack, Discord, generic). |
| FR-3 | `SiteConfig` supports configurable regression policies specifying numeric thresholds for performance degradation and new critical findings. |
| FR-4 | The CLI provides `seo notify <site> [--dry-run]` and automatically evaluates regression rules at the conclusion of `seo audit <site>`. |
| TR-1 | Notification payloads format alerts into structured Markdown and JSON summaries containing site ID, trigger reason, and report references. |
| TR-2 | Webhook dispatch enforces request timeouts (10 seconds) and failure isolation, ensuring notification errors never crash the audit process. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** the scheduler templates directory **When** inspected **Then** ready-to-use configuration files exist for cron, systemd timer/service units, and GitHub Actions schedule |
| AC-2 | FR-2 | **Given** a site configured with a webhook URL **When** an audit triggers a regression alert **Then** a formatted JSON payload is dispatched via HTTP POST to the configured endpoint |
| AC-3 | FR-3 | **Given** a site with a performance regression threshold of 5 points **When** a new audit records a score drop of 8 points compared to the baseline **Then** a regression alert is generated |
| AC-4 | FR-3 | **Given** an audit where the performance score drop is below the configured threshold **When** regression policies evaluate **Then** no alert is generated |
| AC-5 | FR-4 | **Given** a configured site with pending alerts **When** `seo notify sizetune --dry-run` executes **Then** the generated notification payload is printed to stdout without sending HTTP requests |
| AC-6 | TR-1 | **Given** a generated alert payload **When** inspected **Then** it includes the site ID, audit timestamp, specific regression metric, and local report path |
| AC-7 | TR-2 | **Given** a webhook endpoint that times out or responds with HTTP 500 **When** notification dispatch runs **Then** the failure is logged and the process finishes cleanly without uncaught exceptions |

## 7. Edge cases

- EC-1: site has no previous audit run for comparison -> regression policy skips differential comparison and checks only absolute critical finding counts
- EC-2: multiple regression triggers trip in a single audit -> dispatcher consolidates all alerts into a single cohesive notification message
- EC-3: audit completes with zero regressions or critical findings -> dispatcher logs no alerts needed and skips webhook transmission
- EC-4: webhook URL configured as loopback during tests -> dispatcher dispatches locally without external internet requirements

## 8. Error and failure scenarios

- ER-1: invalid webhook URL in configuration -> validation error is reported and notification step is marked failed
- ER-2: network failure during webhook HTTP POST -> error is caught, logged as a warning, and audit workflow completes normally
- ER-3: malformed regression policy threshold values (e.g. negative numbers) -> site config validation rejects configuration with path-specific error

## 9. Technical considerations

- Uses native `fetch` with AbortSignal timeout for webhook dispatch.
- Supports Slack Block Kit formatting or standard Markdown text payload depending on webhook URL structure.
- Templates provide parameterized variables (e.g., node path, project root, audit flags).

## 10. Security and performance

- Webhook URLs are treated as sensitive integration configuration, read from environment variables where preferred, and redacted from public manifests.
- Webhook dispatch runs asynchronously after report generation, adding less than 1 second to total audit workflow duration.
- Payload contains only summary findings and metrics; sensitive credentials and tokens are strictly excluded.

## 11. Testing and verification

- Run `pnpm test tests/notifications.test.ts` (AC-2, AC-3, AC-4, AC-6, AC-7)
- Run `pnpm test tests/cli.test.ts` (AC-5)
- Run `pnpm test tests/scheduler-templates.test.ts` (AC-1)

## 12. Assumptions and unresolved decisions

- Assumed: HTTP POST webhooks compatible with Slack, Discord, and standard webhooks satisfy the primary notification requirements.
- Assumed: Scheduling relies on external OS facilities (cron, systemd, GitHub Actions) rather than an embedded Node.js process daemon.
- Assumed: Default regression policy alerts when performance drops by >= 10 points or when any new critical technical findings are introduced.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
