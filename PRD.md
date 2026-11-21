# Product Requirements Document (PRD)

# SEO Workflow Orchestrator

**Status:** Draft  
**Version:** 1.0  
**Product Type:** Internal Developer Tool / CLI / Automation Framework  
**Initial Website:** SizeTune  
**Primary Technology:** TypeScript / Node.js  
**Primary Users:** Developers, technical SEO practitioners, website owners

---

## 1. Executive Summary

### 1.1 Product Vision

Build a reusable SEO workflow orchestration system that combines proven open-source SEO tools, official APIs, and custom automation into one unified workflow.

Instead of developing another crawler, Lighthouse engine, analytics platform, or keyword research tool, the system will integrate existing solutions and build the missing capabilities required to operate them together.

The system should enable a developer or website owner to execute comprehensive SEO audits, analyze organic search performance, identify actionable opportunities, prioritize technical and content improvements, and monitor changes over time.

### 1.2 Core Philosophy

**Adopt before building. Integrate before duplicating. Automate what remains.**

We should not reinvent capabilities that already exist in reliable open-source projects.

Examples:

- Unlighthouse for bulk Lighthouse auditing.
- SiteOne Crawler for technical SEO crawling.
- Google Search Console API for organic search performance.
- Lighthouse CI for performance regression testing.
- CrUX API for real-user Core Web Vitals data.
- Existing libraries for sitemap processing, HTML parsing, and data analysis.

Our engineering effort should focus on connecting these tools and solving workflow gaps.

### 1.3 Problem Statement

SEO operations currently involve multiple disconnected tools and data sources.

A typical workflow requires manually:

1. Extracting URLs from sitemaps.
2. Discovering additional URLs through crawling.
3. Running Lighthouse audits.
4. Checking metadata, canonical URLs, redirects, and broken links.
5. Exporting Search Console performance data.
6. Comparing current and historical reports.
7. Identifying SEO opportunities.
8. Prioritizing issues based on potential impact.
9. Creating actionable development or content tasks.
10. Repeating the process periodically.

These activities are fragmented, repetitive, and difficult to maintain consistently across multiple websites.

Existing tools solve individual problems, but we need a unified and reusable workflow.

### 1.4 Product Objective

Provide a single command-line interface through which users can execute repeatable SEO workflows using multiple underlying tools.

Example:

```bash
seo audit sizetune
```

This should:

- Discover website URLs.
- Execute configured audits.
- Collect Search Console data when configured.
- Normalize results.
- Identify issues and opportunities.
- Compare against previous audit snapshots.
- Generate consolidated reports.
- Preserve historical results.

---

## 2. Goals and Non-Goals

### 2.1 Goals

1. Integrate existing open-source SEO tools instead of rebuilding them.
2. Provide a unified CLI for executing SEO workflows.
3. Support multiple websites through configuration.
4. Discover and maintain a normalized URL inventory.
5. Run technical SEO and performance audits.
6. Integrate Google Search Console.
7. Identify actionable SEO opportunities using deterministic rules.
8. Compare audit results over time.
9. Generate machine-readable and human-readable reports.
10. Support scheduled execution and CI/CD integration.
11. Provide reusable automation that can be used across different projects.
12. Expose normalized results to AI coding agents through documented outputs and optional MCP integration.

### 2.2 Non-Goals

The initial product will NOT:

- Build a proprietary search engine or crawler.
- Build a Lighthouse replacement.
- Build a proprietary keyword database.
- Build a backlink index.
- Replicate Ahrefs, Semrush, or Moz.
- Provide a public multi-tenant SaaS dashboard.
- Automatically modify website content or production infrastructure.
- Guarantee Google rankings or traffic improvements.
- Generate AI-written content as a primary feature.
- Depend on expensive commercial SEO APIs for core functionality.

Paid data providers may be integrated later through optional adapters.

---

## 3. Target Users and Use Cases

### 3.1 Primary User: Developer / Website Owner

A developer managing one or more websites who wants to automate technical SEO operations.

Needs:

- Run comprehensive audits without manually operating multiple tools.
- Identify technical problems.
- Monitor performance regressions.
- Understand organic search performance.
- Prioritize issues.
- Export reports for further analysis.

### 3.2 Secondary User: Technical SEO Practitioner

Needs:

- Crawl websites.
- Identify indexing and metadata issues.
- Analyze URL-level SEO performance.
- Compare historical audits.
- Build repeatable monitoring workflows.

### 3.3 AI Coding Agent

An AI coding agent should be able to consume the generated outputs to:

- Understand technical SEO problems.
- Identify relevant pages and files.
- Recommend implementation changes.
- Generate development tasks.
- Compare results after changes.

The initial integration should use structured JSON and Markdown outputs rather than introducing an elaborate agent framework.

---

## 4. Product Architecture

### 4.1 High-Level Architecture

```text
                    SEO WORKFLOW ORCHESTRATOR
                              |
                              |
                    Site Configuration
                              |
                              v
                    URL Discovery Engine
                              |
             +----------------+----------------+
             |                |                |
          Sitemap            GSC           Internal Crawl
             |                |                |
             +----------------+----------------+
                              |
                              v
                      URL Inventory
                              |
                              v
                     Execution Engine
                              |
          +-------------------+-------------------+
          |                   |                   |
      SiteOne             Unlighthouse        GSC API
      Crawler              Lighthouse       Search Data
          |                   |                   |
          +-------------------+-------------------+
                              |
                              v
                     Result Normalization
                              |
                              v
                    Analysis and Intelligence
                              |
          +-------------------+-------------------+
          |                   |                   |
       Technical           Performance          Search
        Analysis             Analysis          Analysis
          |                   |                   |
          +-------------------+-------------------+
                              |
                              v
                     Prioritization Engine
                              |
                              v
                       Report Generator
                              |
          +-------------------+-------------------+
          |                   |                   |
        JSON               Markdown             CSV
          |                   |                   |
          +-------------------+-------------------+
                              |
                              v
                    Historical Snapshots
                              |
                              v
                    Comparison / Monitoring
```

### 4.2 Architectural Principles

- Modular architecture.
- Tool adapters instead of hard-coded integrations.
- Deterministic analysis wherever possible.
- Raw output preservation.
- Normalized output schemas.
- Configurable execution.
- Idempotent workflow execution where practical.
- Graceful handling of optional integrations.
- No mandatory database for the initial version.
- No dependency on an LLM for core functionality.
- Local-first execution.

---

## 5. Open-Source Tool Integration Strategy

The project must maintain a clear distinction between adopted capabilities and custom-built capabilities.

### 5.1 Initial Tool Candidates

| Tool                      | Responsibility                   | Integration Priority |
| ------------------------- | -------------------------------- | -------------------- |
| Unlighthouse              | Site-wide Lighthouse audits      | P0                   |
| SiteOne Crawler           | Technical SEO crawling           | P0                   |
| Google Search Console API | Search performance data          | P0                   |
| Lighthouse CI             | Performance regression checks    | P1                   |
| CrUX API                  | Real-user performance metrics    | P1                   |
| advertools                | Custom SEO data processing       | P1                   |
| Linkinator                | Broken-link checks               | P2                   |
| crawlseo                  | Existing capability evaluation   | P0                   |
| SerpBear                  | Keyword rank tracking            | P2                   |
| sitespeed.io              | Advanced performance diagnostics | P2                   |

These are candidates, not mandatory dependencies.

### 5.2 Tool Evaluation Requirements

Before integrating a tool, evaluate:

1. Open-source license.
2. Repository activity and maintenance.
3. Release history.
4. Installation complexity.
5. CLI availability.
6. Headless execution support.
7. JSON/CSV output availability.
8. API or programmatic integration support.
9. Performance on larger websites.
10. Resource consumption.
11. Rate limits and external dependencies.
12. Security implications.
13. Compatibility with Node.js and our execution environment.
14. Whether the functionality overlaps with an existing selected tool.

Maintain a tool evaluation document:

```text
docs/
  tool-evaluation/
    unlighthouse.md
    siteone.md
    crawlseo.md
    search-console.md
```

Each evaluation must contain:

- Capabilities.
- Limitations.
- Installation instructions.
- Example execution.
- Output format.
- License.
- Maintenance status.
- Integration recommendation.
- Known risks.

### 5.3 Build-versus-Adopt Rule

Before implementing any new feature:

1. Search for existing open-source projects.
2. Check npm and relevant language package ecosystems.
3. Evaluate whether an existing tool already solves the problem.
4. Determine whether the existing tool can be integrated.
5. Build custom functionality only when a genuine gap exists.

Avoid maintaining multiple integrations that perform the same job without a demonstrated reason.

---

## 6. Functional Requirements

## FR-01: Multi-Site Configuration

**Priority:** P0

The system must support multiple websites through independent configuration files.

Example:

```yaml
version: 1

site:
  id: sizetune
  name: SizeTune
  domain: https://sizetune.com

discovery:
  sitemap:
    enabled: true
    urls:
      - https://sizetune.com/sitemap.xml

  crawl:
    enabled: true
    maxPages: 500
    respectRobotsTxt: true

  include:
    - "https://sizetune.com/**"

  exclude:
    - "https://sizetune.com/admin/**"
    - "https://sizetune.com/api/**"

integrations:
  unlighthouse:
    enabled: true
    strategy:
      - mobile
      - desktop

  siteone:
    enabled: true

  searchConsole:
    enabled: true
    property: "sc-domain:sizetune.com"

audits:
  technical: true
  performance: true
  searchPerformance: true

reporting:
  formats:
    - json
    - markdown
    - csv

storage:
  type: local
  path: .seo-data
```

Requirements:

- Validate configuration against a schema.
- Provide useful validation errors.
- Support environment-variable references for secrets.
- Never commit credentials.
- Support per-site overrides.
- Provide a sample configuration.

Command:

```bash
seo init
```

Expected output:

- Creates site configuration.
- Creates required working directories.
- Validates configuration.
- Provides integration setup instructions.

## FR-02: URL Discovery and Inventory

**Priority:** P0

The URL discovery engine must collect URLs from:

1. XML sitemaps.
2. Sitemap indexes.
3. Internal website crawling.
4. Google Search Console page data.
5. User-provided URL lists.

Requirements:

- Normalize URL formats.
- Remove duplicates.
- Respect configured include/exclude patterns.
- Track URL discovery source.
- Preserve query parameters when they are meaningful.
- Normalize trailing slash behavior according to configuration.
- Handle redirects and canonical URLs separately.
- Detect sitemap errors.
- Support URL limits.
- Produce a consolidated inventory.

Each discovered URL should include:

```json
{
  "url": "https://sizetune.com/image-compressor",
  "sources": ["sitemap", "crawl"],
  "firstDiscoveredAt": "2026-11-21T00:00:00Z",
  "lastSeenAt": "2026-11-21T00:00:00Z",
  "status": "discovered"
}
```

Do not automatically discard redirected or non-canonical URLs. Preserve them as useful audit findings.

## FR-03: Technical SEO Audit

**Priority:** P0

Use SiteOne Crawler as the initial technical crawling candidate.

The orchestrator must execute the selected crawler and normalize its findings.

Audit categories:

- HTTP status codes.
- Broken internal links.
- Broken external links, where supported.
- Redirect chains.
- Redirect loops.
- Missing title tags.
- Duplicate title tags.
- Missing meta descriptions.
- Duplicate meta descriptions.
- Missing H1.
- Multiple H1 elements.
- Canonical URL issues.
- Missing canonical tags.
- Robots directives.
- Robots.txt issues.
- Sitemap inconsistencies.
- Noindex pages.
- Orphan-page candidates where sufficient data exists.
- Image alt attributes.
- Oversized resources where supported.
- HTML and page structure problems.

Requirements:

- Store raw crawler output.
- Normalize supported findings.
- Preserve source tool identifiers.
- Avoid inventing findings that the source tool cannot establish.
- Distinguish warnings from errors.
- Include affected URLs and supporting evidence.

## FR-04: Bulk Performance Audit

**Priority:** P0

Use Unlighthouse as the primary site-wide Lighthouse runner.

Requirements:

- Discover eligible URLs.
- Run mobile and desktop audits.
- Support configurable concurrency.
- Support URL inclusion and exclusion.
- Capture Lighthouse categories.
- Capture important audit opportunities and diagnostics.
- Preserve raw Lighthouse reports.
- Generate URL-level and site-level summaries.
- Compare against previous runs.

Track at least:

- Performance score.
- Accessibility score.
- Best Practices score.
- SEO score.
- Largest Contentful Paint.
- Interaction to Next Paint, where available.
- Cumulative Layout Shift.
- First Contentful Paint.
- Speed Index.
- Total Blocking Time.

Important:

- Do not treat lab metrics as field data.
- Label the source and audit environment.
- Avoid treating a single Lighthouse run as definitive evidence.
- Make thresholds configurable.
- Record the browser and Lighthouse version.

## FR-05: Google Search Console Integration

**Priority:** P0

Integrate with the official Google Search Console API.

Requirements:

- OAuth-based authentication.
- Secure token storage.
- Property selection.
- Query performance data.
- Page performance data.
- Country dimensions.
- Device dimensions.
- Search appearance dimensions where supported.
- Date-range selection.
- Pagination where supported.
- Quota-aware requests.
- Retry and error handling.
- Data freshness tracking.

Collect:

- Clicks.
- Impressions.
- CTR.
- Average position.
- Query.
- Page.
- Date.
- Device.
- Country.

The system must clearly document API limitations, including incomplete result coverage and aggregation constraints.

### Initial SEO opportunity rules

Implement deterministic rules.

**Rule 1: High impressions, low CTR**

Identify pages or queries with meaningful impressions but relatively weak CTR.

**Rule 2: Striking-distance keywords**

Identify queries with average positions within a configurable range, such as positions 4–20.

**Rule 3: Declining performance**

Identify pages with significant drops in clicks or impressions compared with an appropriate previous period.

**Rule 4: High-impression, low-click pages**

Find pages with substantial impressions but little organic traffic.

**Rule 5: Query cannibalization candidates**

Identify multiple pages receiving impressions for similar queries.

This must be treated as a candidate signal, not proof of cannibalization.

All rules must be configurable, documented, and explainable.

## FR-06: Core Web Vitals Field Data

**Priority:** P1

Integrate the Chrome UX Report API where appropriate.

Requirements:

- Retrieve origin-level and URL-level field metrics when available.
- Support historical data where available.
- Distinguish unavailable data from passing data.
- Preserve collection period and source.
- Label data as field data.

Do not assume every URL has sufficient CrUX data.

Do not use PageSpeed Insights as the only long-term field-data source.

## FR-07: Result Normalization

**Priority:** P0

All integrations must produce normalized records.

Example:

```json
{
  "id": "finding_001",
  "siteId": "sizetune",
  "url": "https://sizetune.com/image-compressor",
  "category": "technical",
  "ruleId": "missing-meta-description",
  "severity": "warning",
  "title": "Missing meta description",
  "description": "The page does not contain a meta description.",
  "source": {
    "tool": "siteone",
    "findingId": "source-finding-id"
  },
  "evidence": {},
  "detectedAt": "2026-11-21T00:00:00Z"
}
```

Requirements:

- Define versioned schemas.
- Preserve source-specific metadata.
- Deduplicate equivalent findings.
- Keep original raw output.
- Track first-seen and last-seen timestamps.
- Support issue status tracking.
- Maintain stable finding identifiers where possible.

Potential finding lifecycle:

```text
New
 |
 v
Open
 |
 +------> Resolved
 |
 +------> Ignored
 |
 +------> Reopened
```

A resolved issue must not disappear from historical records.

## FR-08: Prioritization Engine

**Priority:** P1

The system must prioritize findings based on understandable criteria.

Suggested dimensions:

- Severity.
- Potential SEO impact.
- Affected URL count.
- Search impressions.
- Search clicks.
- Performance impact.
- Estimated implementation effort.
- Confidence in the finding.

Example:

```json
{
  "findingId": "finding_001",
  "priority": "high",
  "impact": "medium",
  "effort": "low",
  "confidence": "high",
  "score": 82,
  "reason": [
    "Affects 18 indexed pages",
    "Pages collectively receive meaningful impressions",
    "Fix is relatively straightforward"
  ]
}
```

Requirements:

- Make scoring deterministic.
- Document the formula.
- Make weights configurable.
- Include reasons for every score.
- Do not claim that scores predict ranking improvements.
- Separate measured impact from estimated impact.

## FR-09: Historical Snapshots and Comparison

**Priority:** P1

Every audit execution must produce a snapshot.

The system must support:

- Previous versus current comparison.
- New issues.
- Resolved issues.
- Persistent issues.
- Reopened issues.
- Performance regressions.
- Performance improvements.
- Search performance changes.
- URL inventory changes.

Example:

```bash
seo compare sizetune
```

Comparison should be based on normalized records rather than comparing raw files alone.

## FR-10: Reporting Engine

**Priority:** P0

Generate:

1. JSON report.
2. Markdown report.
3. CSV exports.

The report should include:

### Executive Summary

- Total URLs discovered.
- Total URLs audited.
- Audit execution status.
- Technical issues by severity.
- Performance summary.
- Search performance summary.
- Top opportunities.
- Critical regressions.

### Technical SEO

- Issue categories.
- Affected URLs.
- Evidence.
- Recommended actions.

### Performance

- Mobile performance summary.
- Desktop performance summary.
- Core Web Vitals.
- Pages requiring attention.

### Search Performance

- Click and impression trends.
- Low-CTR opportunities.
- Striking-distance keywords.
- Declining pages.

### Action Plan

- Priority.
- Finding.
- Impact.
- Effort.
- Affected pages.
- Recommended next action.

Reports must distinguish between measured facts, inferred opportunities, and recommendations.

## FR-11: CLI Interface

**Priority:** P0

The CLI is the primary interface.

Proposed command structure:

```bash
seo init

seo sites list
seo sites show sizetune

seo discover sizetune

seo audit sizetune
seo audit sizetune --type technical
seo audit sizetune --type performance
seo audit sizetune --type search

seo report sizetune
seo report sizetune --format json

seo compare sizetune

seo opportunities sizetune

seo findings sizetune
seo findings sizetune --status open

seo config validate sizetune

seo tools list
seo tools check
```

Requirements:

- Helpful terminal output.
- Clear progress indicators.
- Meaningful exit codes.
- Structured logs.
- Verbose and quiet modes.
- Dry-run support where appropriate.
- Graceful handling of missing optional integrations.
- Clear error messages.
- CLI help for every command.

## FR-12: Workflow Orchestration

**Priority:** P1

Support reusable workflow definitions.

Example:

```yaml
name: full-seo-audit

steps:
  - discover:
      site: sizetune

  - technicalAudit:
      tool: siteone

  - performanceAudit:
      tool: unlighthouse
      strategy:
        - mobile
        - desktop

  - searchPerformance:
      integration: search-console

  - normalize: true

  - prioritize: true

  - snapshot: true

  - report:
      formats:
        - json
        - markdown
        - csv
```

Requirements:

- Sequential execution initially.
- Dependency-aware execution.
- Configurable retries.
- Timeout support.
- Partial failure handling.
- Step-level execution logs.
- Reusable workflow files.

Parallel execution may be introduced for independent steps after resource limits and execution behavior are validated.

## FR-13: Scheduled Monitoring

**Priority:** P2

Support scheduled execution through external schedulers initially.

Potential options:

- Cron.
- GitHub Actions.
- Local scheduled execution.

The orchestrator should not require its own background service.

Example:

- Weekly technical audit.
- Weekly performance audit.
- Weekly GSC analysis.
- Monthly historical comparison.

Notifications can be added later through configurable integrations.

## FR-14: AI-Agent Compatibility

**Priority:** P2

The system should produce outputs that coding agents can consume.

Requirements:

- Machine-readable JSON.
- Human-readable Markdown.
- Stable finding identifiers.
- Evidence and source attribution.
- Clear remediation suggestions.
- Relevant URLs.
- Optional MCP interface later.

Potential future commands:

```bash
seo agent-context sizetune
seo findings sizetune --format json
```

Do not make an LLM mandatory for audit execution, prioritization, or report generation.

---

## 7. Non-Functional Requirements

### 7.1 Performance

- Support websites containing hundreds to thousands of URLs.
- Make concurrency configurable.
- Avoid unnecessary repeated crawling.
- Support resuming interrupted workflows where practical.
- Avoid excessive memory consumption.
- Provide execution timing per integration.

### 7.2 Reliability

- A failed integration should not automatically fail unrelated audit steps.
- Preserve successfully collected results.
- Support retry policies.
- Provide actionable failure information.
- Track incomplete audits.
- Never silently report an incomplete audit as successful.

### 7.3 Security

- Store credentials securely.
- Do not commit OAuth tokens.
- Redact secrets from logs.
- Validate target URLs.
- Protect against SSRF when crawling.
- Restrict local file access.
- Apply reasonable network and execution timeouts.
- Treat website content as untrusted input.
- Do not execute arbitrary website scripts outside the controlled browser environment.

### 7.4 Maintainability

- TypeScript with strict typing.
- Modular package boundaries.
- Schema validation.
- Unit and integration tests.
- Adapter-based integrations.
- Documented configuration.
- Versioned output schemas.
- Consistent error handling.

### 7.5 Portability

Initial support:

- macOS.
- Linux.
- Node.js supported LTS versions.

Windows support can be evaluated after the initial release.

---

## 8. Technical Architecture

### 8.1 Proposed Stack

| Layer             | Technology                            |
| ----------------- | ------------------------------------- |
| Runtime           | Node.js                               |
| Language          | TypeScript                            |
| CLI framework     | Commander.js or equivalent            |
| Configuration     | YAML                                  |
| Schema validation | Zod                                   |
| Logging           | Pino                                  |
| Process execution | Node child_process                    |
| HTTP              | Native fetch / compatible HTTP client |
| HTML parsing      | Cheerio                               |
| Testing           | Vitest                                |
| Package manager   | pnpm                                  |
| Distribution      | npm                                   |
| Initial storage   | Filesystem                            |
| Reporting         | Markdown / JSON / CSV                 |

These are initial technical choices, not hard dependencies. The implementation agent should evaluate whether an existing package is better before introducing a new dependency.

### 8.2 Proposed Repository Structure

```text
seo-workflow/
│
├── apps/
│   └── cli/
│
├── packages/
│   ├── core/
│   ├── config/
│   ├── discovery/
│   ├── integrations/
│   │   ├── siteone/
│   │   ├── unlighthouse/
│   │   ├── search-console/
│   │   ├── lighthouse-ci/
│   │   └── crux/
│   ├── normalization/
│   ├── analysis/
│   ├── prioritization/
│   ├── comparison/
│   ├── reporting/
│   └── storage/
│
├── workflows/
│   ├── full-audit.yaml
│   └── weekly-monitoring.yaml
│
├── sites/
│   └── sizetune.yaml
│
├── schemas/
│
├── docs/
│   ├── architecture/
│   ├── integrations/
│   ├── tool-evaluation/
│   └── decisions/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
│
├── examples/
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

### 8.3 Storage Structure

The initial version should use filesystem-based storage.

```text
.seo-data/
  sizetune/
    inventory/
      latest.json

    runs/
      2026-11-21-001/
        manifest.json
        raw/
          siteone/
          unlighthouse/
          search-console/
        normalized/
          findings.json
          performance.json
          search-performance.json
        reports/
          summary.md
          report.json
          findings.csv

    history/
      findings.json
```

Requirements:

- Never overwrite raw historical audit data.
- Maintain a run manifest.
- Store timestamps and tool versions.
- Support retention policies.
- Make storage independent of execution logic.

A database should only be introduced when filesystem storage creates a demonstrated limitation.

---

## 9. MVP Scope

The MVP should establish one reliable end-to-end workflow.

### 9.1 Included

| Feature                             | MVP                        |
| ----------------------------------- | -------------------------- |
| Multi-site configuration            | Yes                        |
| Sitemap discovery                   | Yes                        |
| URL inventory                       | Yes                        |
| SiteOne integration                 | Yes, subject to evaluation |
| Unlighthouse integration            | Yes                        |
| GSC integration                     | Yes                        |
| Normalized findings                 | Yes                        |
| JSON reporting                      | Yes                        |
| Markdown reporting                  | Yes                        |
| CSV exports                         | Yes                        |
| Local historical snapshots          | Yes                        |
| Basic comparisons                   | Yes                        |
| Deterministic SEO opportunity rules | Yes                        |
| CLI                                 | Yes                        |
| GitHub Actions compatibility        | Yes                        |

### 9.2 Excluded from MVP

- Web dashboard.
- Multi-user authentication.
- Cloud hosting.
- SaaS billing.
- Keyword database.
- Backlink monitoring.
- Automated content generation.
- Automatic website modifications.
- Advanced agent orchestration.
- Complex notification system.
- Custom distributed job scheduler.

### 9.3 MVP Acceptance Criteria

The MVP is complete when:

1. A user can initialize a website configuration.
2. Configuration validation catches invalid settings.
3. The system discovers URLs from a sitemap.
4. It can execute the selected technical crawler.
5. It can execute Unlighthouse for the configured URL set.
6. It can fetch GSC data when authentication is configured.
7. Raw integration results are preserved.
8. Findings are normalized into a common schema.
9. Basic SEO opportunity rules execute deterministically.
10. A consolidated Markdown report is generated.
11. JSON and CSV exports are available.
12. Audit snapshots are stored locally.
13. A second run can be compared with a previous run.
14. An integration failure is reported without silently discarding successful results.
15. The full workflow can run through a single CLI command.
16. A sample GitHub Actions workflow can execute the audit.

---

## 10. Post-MVP Roadmap

### Phase 2: Better SEO Intelligence

- Advanced GSC opportunity detection.
- Query cannibalization candidates.
- Search trend comparisons.
- Content decay detection.
- Orphan-page analysis.
- CrUX integration.
- More advanced prioritization.
- Issue lifecycle tracking.

### Phase 3: Automation and Monitoring

- Configurable schedules.
- GitHub Actions templates.
- Change notifications.
- Regression detection.
- Configurable thresholds.
- Automatic report publishing.
- Historical trend analysis.

### Phase 4: Developer and AI Agent Workflows

- MCP server.
- Agent-readable SEO context.
- GitHub issue creation.
- Pull-request SEO checks.
- Remediation suggestions.
- Repository-aware technical recommendations.
- Before-and-after verification workflows.

### Phase 5: Optional User Interface

Only if CLI workflows prove insufficient:

- Local dashboard.
- Multi-site overview.
- Historical charts.
- Issue management.
- Audit exploration.
- Opportunity tracking.

A dashboard should not be built simply because other SEO products have one.

---

## 11. Success Metrics

The system should be measured by operational usefulness, not vanity metrics.

### Operational Metrics

- Time required to execute a full SEO audit.
- Number of manual steps eliminated.
- Percentage of discovered URLs successfully audited.
- Percentage of integrations successfully executed.
- Report generation success rate.
- Repeatability of audit results.

### Intelligence Metrics

- Number of actionable issues identified.
- Number of issues resolved.
- Number of regressions caught.
- Number of GSC opportunities identified.
- Percentage of recommendations accepted.

### Business/Website Metrics

These are downstream outcomes, not guaranteed outcomes of this tool:

- Organic clicks.
- Organic impressions.
- Organic landing-page traffic.
- Indexed-page coverage.
- Conversion rate from organic traffic.
- Revenue attributable to organic traffic, where measurable.

The tool must not claim that its audit scores directly cause organic growth.

---

## 12. Risks and Mitigations

| Risk                                           | Mitigation                                     |
| ---------------------------------------------- | ---------------------------------------------- |
| Open-source dependency becomes unmaintained    | Adapter abstraction and version pinning        |
| Tools return incompatible data                 | Versioned normalization schemas                |
| Large crawls consume excessive resources       | Configurable concurrency and limits            |
| Search Console quotas                          | Caching, pagination and rate limiting          |
| Incomplete Search Console data                 | Explicit completeness and freshness indicators |
| Lighthouse results fluctuate                   | Repeated measurements and environment metadata |
| Duplicate findings                             | Stable identifiers and deduplication           |
| False SEO recommendations                      | Deterministic, evidence-backed rules           |
| Excessive engineering scope                    | Strict MVP boundaries                          |
| Existing project already provides a capability | Mandatory build-versus-adopt evaluation        |

---

## 13. Key Product Decisions

| Decision                  | Initial Direction         |
| ------------------------- | ------------------------- |
| Product approach          | Adopt and orchestrate     |
| Primary interface         | CLI                       |
| Primary language          | TypeScript                |
| Runtime                   | Node.js                   |
| Initial distribution      | npm                       |
| Initial storage           | Local filesystem          |
| Configuration             | YAML                      |
| Primary crawler candidate | SiteOne                   |
| Bulk Lighthouse           | Unlighthouse              |
| Organic search data       | Google Search Console API |
| Field performance data    | CrUX API                  |
| Reporting                 | Markdown, JSON, CSV       |
| AI dependency             | Optional                  |
| Initial user              | Website owner / developer |
| Initial website           | SizeTune                  |
| Hosting                   | Local-first               |
| SaaS direction            | Not in scope              |

---

## 14. Open Questions

These decisions must be finalized during technical discovery.

1. Should SiteOne be the primary crawler, or does crawlseo already cover enough of our requirements?
2. Should the initial package be a single npm package or a pnpm monorepo?
3. Should raw reports be stored indefinitely or governed by a retention policy?
4. Should GSC authentication use a local OAuth flow or a service account where supported by property permissions?
5. Should workflow execution initially be strictly sequential or allow independent audit jobs to run in parallel?
6. Should the first version support arbitrary custom rules?
7. Should findings be exported into GitHub Issues in Phase 2 or later?
8. Should we expose an MCP server in the initial release or defer it until the JSON schema stabilizes?

The implementation agent must document its recommendations and decisions.

---

## 15. Instructions for Implementation

This PRD defines product intent and requirements. It does not authorize blindly implementing every listed feature.

Implementation must follow these principles:

1. Inspect candidate open-source tools before writing equivalent functionality.
2. Verify their current documentation, releases, licenses, and compatibility.
3. Run a proof of concept against SizeTune.
4. Record tool evaluation results.
5. Produce an architecture decision record for major integration choices.
6. Build only the minimum abstraction needed to integrate the selected tools.
7. Do not introduce unnecessary infrastructure.
8. Do not build a dashboard in the MVP.
9. Do not introduce LLM dependencies into deterministic processing.
10. Test integrations against real output samples.
11. Preserve raw outputs for debugging and future schema evolution.
12. Keep all integrations replaceable.
13. Deliver the complete MVP workflow before expanding scope.

### Final Product Principle

**We are not building another SEO platform. We are building the automation layer that makes existing SEO tools work together as one coherent engineering workflow.**

The success of this project is not measured by how much code we write. It is measured by how much repetitive SEO work we eliminate and how effectively we turn fragmented data into actionable improvements.
