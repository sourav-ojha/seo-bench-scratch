---
type: feature-spec
id: FEATURE-008
title: About command prints version and runtime
status: implemented
origin: intake
risk: low
depends_on:
delivery: complete
source_sha: none
---

# About command prints version and runtime

## 1. Context and problem statement

Operators and support staff cannot tell which build of the orchestrator is installed or which Node runtime it runs on without opening `package.json` or running separate commands. Bug reports therefore arrive without version information.

## 2. Objective and expected behavior

`seo about` prints the orchestrator name, its package version and the Node.js runtime version, one `key: value` line each, and exits 0. `seo about --json` prints the same three values as one JSON object.

## 3. Existing implementation analysis

- `src/cli.ts` builds the commander program: `const cli = new Command().name('seo')...version('0.1.0')` and registers each command with `cli.command(...)`.
- `tests/cli.test.ts` runs the CLI through `tsx` in a temporary directory and asserts on status and output.
- `package.json` holds `name` and `version` (`0.1.0`).

## 4. Scope and non-goals

In scope: a new `about` command in `src/cli.ts` with a `--json` option, and tests in `tests/cli.test.ts`.

Non-goals: network calls, update checks, changes to the existing `--version` flag, any other command.

## 5. Functional and technical requirements

| ID | Requirement |
|----|-------------|
| FR-1 | `seo about` prints `name: seo-workflow-orchestrator`, `version: <package version>` and `node: <process.version>` on separate lines and exits 0. |
| FR-2 | `seo about --json` prints one JSON object with the keys `name`, `version` and `node` and exits 0. |
| TR-1 | The version is read from `package.json` at run time, not hard coded a second time. |

## 6. Acceptance criteria

| ID | Requirement | Criterion |
|----|-------------|-----------|
| AC-1 | FR-1 | **Given** the installed CLI **When** `seo about` runs **Then** stdout has the lines `name: seo-workflow-orchestrator`, `version: 0.1.0` and `node: ` followed by the running Node version, and the exit status is 0 |
| AC-2 | FR-2 | **Given** the installed CLI **When** `seo about --json` runs **Then** stdout parses as a JSON object whose `name`, `version` and `node` match the values of AC-1 |
| AC-3 | TR-1 | **Given** the package version changes **When** `seo about` runs **Then** the printed version equals the new `package.json` version |

## 7. Edge cases

- EC-1: an unknown option such as `seo about --bogus` -> commander reports the unknown option and exits with a non-zero status, printing no version lines

## 8. Error and failure scenarios

- ER-1: `package.json` cannot be read -> the command prints an `error:` line on stderr and exits with a non-zero status

## CLI contract

- `seo about`
- `seo about --json`
- `seo about --bogus`

## 9. Technical considerations

Read `package.json` with `node:fs` relative to the module location; no new dependency.

## 10. Security and performance

Prints only the package name and the version strings. Runs in well under a second and makes no network calls.

## 11. Testing and verification

- Run `pnpm test tests/cli.test.ts` (AC-1, AC-2, AC-3)
- Run `pnpm run build` (type check)

## 12. Assumptions and unresolved decisions

- Assumed: the package name printed is the `name` field of `package.json`.

## 13. Approval history

| Date | Action | By | Note | Content hash |
|------|--------|----|------|--------------|
| 2026-11-25 | approve | sourav-ojha | Approve and run | sha256:e3807d2a2859a922d3393255e32b39084811e5be6be0436d1838ce5a4725a14e |
| 2026-11-28 | reopen | sourav-ojha | Add CLI contract for the cli scenario kind bench | sha256:e3807d2a2859a922d3393255e32b39084811e5be6be0436d1838ce5a4725a14e |
| 2026-11-28 | approve | sourav-ojha | Start the bench run | sha256:b5d30162a83b2000fca273a4b2c0f368e9dd014f7feb0d7a5da626e1fbe16222 |

## Delivery log
| Date | Branch / PR | Delivered | Pending (code) | Pending (non-code) | Notes |
|---|---|---|---|---|---|
| 2026-11-28 | feat/feature-008-about-command-prints-version-and-runtime (commit 60d88cd) | AC-1, AC-2, AC-3 | none | none | ER-1 (unreadable package.json) implemented but not covered by an automated test; no opportunity, so no pi transition |
