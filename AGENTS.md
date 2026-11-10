
# Instructions for the agent

Read this file at the start of every session. Follow SPEC.md and preserve the existing course infrastructure.

## Project

Personal Task Manager is a Java Spring Boot web application that allows authenticated users to organize their personal tasks, categories, tags and subtasks.

See `SPEC.md` for goals, non-goals and acceptance criteria.

## Commands

Planned commands after the Spring Boot Maven project is created:

- Install: `./mvnw dependency:resolve`
- Run: `./mvnw spring-boot:run`
- Test: `./mvnw test`
- Coverage: `./mvnw verify`
- MCP server: use the existing `mcp-server/` setup from Exercise 1; verify its start command before changing it.

Do not claim a command works until it has been executed successfully.

## Conventions

- Programming language: Java.
- Framework: Spring Boot.
- Database: PostgreSQL.
- Persistence: Spring Data JPA.
- Security: Spring Security.
- Views: Thymeleaf and Bootstrap.
- Build system: Maven.
- Use clear Java class names and descriptive method names.
- Keep controllers thin.
- Put business rules and ownership checks in services.
- Use repositories for database operations.
- Validate user input.
- Never expose password hashes or credentials.
- Store configuration in environment variables.
- Return clear validation and authorization errors.
- Keep implementation simple enough to explain during the project defense.
- Preserve the existing `checks/`, `mcp-server/`, documentation and CI configuration.

## Layers

Requests arrive two ways and both end in the same place:

- HTTP controller → service → repository → PostgreSQL
- MCP tool → **the same service** → repository → PostgreSQL

Planned Spring Boot structure:

- Controllers: `src/main/java/.../controller/`
- Services: `src/main/java/.../service/`
- Repositories: `src/main/java/.../repository/`
- Entities: `src/main/java/.../entity/`
- Security: `src/main/java/.../config/`
- Templates: `src/main/resources/templates/`
- Configuration: `src/main/resources/application.properties`
- MCP server: `mcp-server/`

The exact Java package name and concrete file paths will be documented after project creation.

A controller reads the request and converts results into HTTP responses.

A service contains business rules, validation and ownership checks. It must not depend on HTTP or MCP.

Only the repository/data access layer accesses the database.

An MCP tool must never access the database directly.

## The model feature

- Provider: Google Gemini.
- Modality: Text input and text output.
- Purpose: Suggest three to five actionable subtasks for a user's task.
- The provider configuration will be centralized in one dedicated Java configuration file.
- The API key comes from an environment variable named `GEMINI_API_KEY`.
- The key is never committed, printed or logged.
- Every provider request has a timeout.
- On timeout, rate limit or provider failure, return a deterministic, user-friendly error response without modifying task data.
- Validate generated suggestions before displaying them.
- Do not save generated subtasks automatically.
- Tests must use a fake model client and must not call the real provider.

## The MCP server

- Lives in `mcp-server/` and builds on Exercise 1.
- Exposes at least three tools described in `SPEC.md`:
  - `list_tasks`
  - `create_task`
  - `update_task_status`
- Each tool calls the same Java application service logic used by HTTP controllers through an authenticated application interface.
- MCP tools must not access PostgreSQL or repositories directly.
- Every request must carry a verified user identity.
- The same ownership rules apply to HTTP and MCP requests.
- Reject unauthorized access to other users' tasks.
- Ask before adding, renaming or removing tools.
- Keep the existing MCP infrastructure unless a change is explicitly approved.

## Tests and coverage

- Each acceptance criterion in `SPEC.md` has an ID such as `AC-1`.
- Tests must include the corresponding AC ID in their names or descriptions.
- Use JUnit 5 and Spring Boot Test.
- Use Mockito for isolated service tests.
- Use integration tests for database and security behavior.
- Use JaCoCo for Java code coverage.
- The required coverage gate is 100% for the service layer and 80% overall.
- Do not lower coverage thresholds.
- Do not delete or weaken tests to make checks pass.
- CI must verify the application according to the course requirements.
- A test is evidence of application behavior.

## Always ask before

- deleting files or folders
- editing a migration that has already run
- installing or removing dependencies
- pushing, tagging or changing CI
- anything that touches secrets or `.env`
- changing an authentication or authorization rule
- adding, renaming or removing an MCP tool
- changing a coverage threshold
- sending user data to a third-party model

## Never

- commit secrets, passwords, API keys or an OAuth client secret
- weaken or delete a test to make it pass
- lower a coverage threshold or switch off a CI job to make the build green
- add an MCP tool that reaches past the service layer
- log a prompt that contains somebody's personal data
