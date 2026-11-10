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
