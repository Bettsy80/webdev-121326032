# Agent log

One entry per agent session, newest at the bottom. Be honest: what went wrong is the useful part.

<!-- Copy this block for each session:

## YYYY-MM-DD · <short title>
- Goal:
- Delegated:
- Checkpoints:
- Went wrong:
- Changed by hand:

-->

## Session — 2026-11-09

**Agent:** OpenAI Codex CLI

**Task:** Inspect SPEC.md and AGENTS.md and prepare an implementation plan for Slice 1 of Personal Task Manager.

**Work performed:** The agent reviewed the project requirements and prepared an implementation plan for a Java Spring Boot application with PostgreSQL, Spring Security and Thymeleaf.

**Result:** An implementation plan was produced. No application code was implemented during this planning session.

**Verification:** The agent session was reviewed manually. Implementation tests were not executed.

**Limitations:** Exact input/output token totals were not available from the Codex CLI session.

## 2026-11-09 · Slice 1 Maven skeleton

- Goal: Begin Slice 1 incrementally while preserving course infrastructure.
- Delegated: No agents.
- Created: pom.xml, the bg.taskmanager application entry point, application.properties and docs/SLICE1.md.
- Verification: pom.xml parsed as XML; git diff --check passed; Exercise 2 passed 32/32.
- Limitations: Java and Maven unavailable. No dependencies installed; build/startup unverified. MCP conformance previously returned 2/8 due to timeouts; no MCP changes made.
- Pending approval: JDK/Maven Wrapper/dependency installation and target/ ignore entry. Authentication, CI and database provisioning require later concrete approvals.

## 2026-12-06 · Club Events Exercise 3

- Goal: Implement the approved Node.js registration slice and satisfy the current SPEC.md and Exercise 3 checks.
- Autonomy: The user approved file edits, the authorization design and three project MCP tools. The user reserved commits and pushes.
- Reviewed plan: Apply numbered PostgreSQL migrations. Write refusal tests and shared services. Wire Express routes and Bootstrap screens. Add optional Gemini descriptions and authenticated MCP tools. Verify the API, concurrency, UI feedback and course checks.
- Changed during review: Use Node.js, Express and PostgreSQL for Club Events and keep the legacy Java starter and lecture tools.
- Checkpoints: Started with tests for a full event and a foreign cancellation, then ran the service tests. Applied migrations to a temporary PostgreSQL 16 database and ran tests through real HTTP and the MCP stdio process.
- What went wrong: The default sandbox denied Node child process communication and Docker API access. The checks were rerun with approval outside that restriction.
- Какво направи агентът без моя поръчка: Added a distinct expiring MCP token purpose so a browser session is not usable by the stdio server. Used a one-time PostgreSQL OAuth state record to bind account linking to the originating browser session.
- Results: Exercise 2 32/32, Exercise 3 18/18, MCP conformance 12/12 and 18/18 tests with PostgreSQL. Without `TEST_DATABASE_URL`, 11 tests pass and seven PostgreSQL tests are skipped.
- Regression evidence: Removing the capacity guard in an isolated copy made AC-9/AC-25 fail. The working copy passed and remained unchanged by that experiment. Startup, repeatable seeding and the authenticated event page were also verified.
- Remaining verification: Real provider credentials, a visual browser review, the service coverage gate, course commits and remote CI.

## 2026-12-12 · Course submission review

- Reviewed the published requirements for Exercises 2–4 against Club Events. Kept the existing authentication, MCP tools, course checks and CI thresholds.
- Added the Docker runtime, a PostgreSQL-aware health route, coverage tests and the Exercise 4 readiness report. Verified the Docker image starts with an isolated PostgreSQL database and responds with HTTP 200 on both health and login.
- Exercise 2 passed 32/32, Exercise 3 passed 18/18 and MCP conformance passed 12/12. All 28 tests passed with PostgreSQL. The service coverage gate reached 100% lines, functions and branches. Overall line coverage with PostgreSQL was 96.64%.
- The original sandbox run could not bind test HTTP sockets. The approved rerun worked. Local Chromium also lacked shared libraries, so browser verification moved to a Docker image.
- No public deployment was attempted. Render, Neon, Google OAuth on the public URL and remote CI still require verification. No unverified claim of a successful deploy was found in this session.
- Chromium in the official Playwright container verified three viewport widths and the keyboard-only student flow. It exposed a duplicate title field ID. After fixing it, captured four events screen states and two model states in docs/evidence with synthetic data.
- Verified the health route returns HTTP 503 after breaking the development-only proxy to the isolated PostgreSQL database.
- Resolved the remaining UI checklist item by showing the footer after the browser renders the first screen. Chromium then measured zero layout shift on sign-in, the populated and failed event list, and the organizer form. The Exercise 4 submission copy now passes every check it can run without a live URL.
