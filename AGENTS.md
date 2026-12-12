# Instructions for the agent

Read this file and SPEC.md at the start of the session. Preserve the course infrastructure and existing Java starter files.

## Project

Club Events lets student club organizers publish events and lets students reserve available seats.

## Commands

- Install dependencies, after approval: `npm ci`
- Apply numbered migrations: `npm run migrate`
- Seed development events for an existing organizer: `npm run seed -- organizer@example.test`
- Start: `npm start`
- Tests: `npm test`. Set `TEST_DATABASE_URL` to an isolated PostgreSQL database to include integration tests.
- Course checks: `node checks/ex2.mjs` and `node checks/ex3.mjs`
- MCP: `npm run mcp`
- MCP conformance: `node mcp-server/check.mjs -- npm run --silent mcp`

Report only commands actually executed and distinguish skipped tests from passing tests.

## Conventions

- Use Node.js 22, Express, PostgreSQL via pg, numbered SQL migrations, HTML, CSS, JavaScript and Bootstrap.
- Keep routes thin. Services own validation, permissions and business rules. Repositories own parameterized SQL.
- Enforce capacity and duplicate prevention in PostgreSQL transactions. Keep the event lock in reservation and capacity-changing operations.
- Read configuration from environment variables. Hash passwords and session tokens. Return readable errors without credentials or stack traces.
- Gemini has a timeout and a deterministic fallback. Tests use a fake client. Only an explicit organizer action requests a suggestion and only saving the event persists its description.
- Name every acceptance test with its SPEC.md AC IDs. Use the built-in Node test runner and real PostgreSQL for transaction behavior.
- Preserve the course CI, checks and coverage thresholds. Keep the service coverage target at 100% for lines, functions and branches and the overall line target at 80%.

## The MCP server

Keep the existing stdio protocol and lecture tools. The Club Events tools are `list_events`, `register_for_event` and `cancel_registration`. Project calls authenticate with a scoped, expiring `MCP_TOKEN` and use the same service functions as Express. An MCP tool must never use repositories or SQL directly, trust a caller-supplied user ID, or log secrets or request payloads.

## Always ask before

- Deleting files or folders.
- Editing a migration that has already run.
- Installing or removing dependencies.
- Committing, pushing, tagging or changing CI.
- Touching secrets or `.env` files.
- Changing authentication or authorization rules.
- Adding, renaming or removing an MCP tool.
- Changing a coverage threshold.
- Sending user data to a third-party model.

## Never

- Commit or log credentials, tokens or prompts containing personal data.
- Delete or weaken a test to make the suite pass.
- Bypass service rules from HTTP or MCP or lower a CI threshold.
