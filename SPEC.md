
# Club Events

## Project option

Club events.

A web application for organizing student club events. Organizers create events with a limited number of seats, and students register for available events. Registrations are refused when an event is full.

## Goals

- Allow students to register, sign in and view upcoming student club events.
- Allow organizers to create and manage their own events.
- Allow students to register for events when seats are available.
- Prevent duplicate registrations and registrations beyond event capacity.
- Allow students to cancel their own registrations.
- Store users, clubs, venues, events and registrations in PostgreSQL.
- Provide a simple and responsive web interface.
- Implement automated tests for the business rules and API.
- Provide a small AI feature for suggesting event descriptions.
- Expose three project-specific MCP tools.

## Non-goals

- No mobile application.
- No paid tickets or payment processing.
- No email, SMS or push notifications.
- No livestreaming or messaging.
- No waiting lists.
- No calendar synchronization.
- No advanced event analytics.

## Constraints

- Programming language: JavaScript.
- Runtime: Node.js.
- Backend framework: Express.js.
- Database: PostgreSQL.
- Database access: node-postgres (pg).
- Database migrations: numbered SQL migration files.
- Frontend: HTML, CSS and JavaScript.
- Styling: Bootstrap.
- Build and package management: npm.
- Development environment: GitHub Codespaces.
- AI development assistant: ChatGPT.
- Project source code and tests must use a consistent Node.js structure.
- Business logic must be separated from HTTP routes.
- SQL queries must use parameterized statements.
- Passwords must be securely hashed.
- Protected operations must verify authentication and authorization.
- Sensitive credentials must not be committed to Git.
- The database must contain five main entities: User, Club, Venue, Event and Registration.
- Each registration must reference a user and an event.
- The combination of user and event must be unique for active registrations.
- Event capacity must be enforced by the backend within a database transaction.
- Database changes must use numbered migrations.
- Automated tests must include business-rule tests and API tests.
- Test names must reference acceptance criterion IDs.
- Tests must not require real AI provider requests.
- The existing MCP server infrastructure must be preserved.
- MCP tools must reuse the same business service layer as the HTTP API.
- Exercise 2 and Exercise 3 structural checks must continue to pass.

## The model feature

The application uses Google Gemini as an external text-generation provider.

This is the model integrated into the application, not the AI development assistant.

- Model: Google Gemini.
- Input: An organizer provides an event title, date, venue and optional notes.
- Output: A short suggested event description.
- User action: The organizer reviews and edits the suggestion before saving the event.
- Failure behavior: When the API key is missing, the provider is unavailable, the request times out or the response is invalid, the application displays "AI suggestion unavailable; enter the description manually."

The AI integration is implemented in a separate service and is never called directly from an Express route handler.

Each provider request must have a timeout.

The fallback must be deterministic.

The application must remain usable when the AI provider is unavailable.

Automated tests inject a fake model client and do not call the real provider.

AI-generated descriptions must never be saved automatically without the organizer's confirmation.

## Auth

The application supports local authentication and Google sign-in.

### Local authentication

- Users register with a name, email address and password.
- Passwords are stored as secure hashes.
- Users sign in with email and password.
- Sessions identify authenticated users.
- Invalid credentials produce a readable error.
- Protected routes reject unauthenticated requests.

### Google authentication

- Google sign-in uses OAuth 2.0.
- A Google identity may be linked to an existing account only after secure ownership verification.
- Accounts must not be linked solely because an unverified email address matches.
- Securely linked accounts must not create duplicate user records.

### Authorization

- Students can view events and manage only their own registrations.
- Organizers can create events and modify only events they own.
- Unauthorized operations must not modify protected data.
- Protected HTML pages may redirect unauthenticated users to `/login`.
- Protected API routes return HTTP 401 for unauthenticated requests and HTTP 403 for forbidden actions.

## MCP tools

The existing MCP server must be preserved.

The project implements three additional MCP tools that call the same application service layer as the Express API.

| Tool | Description | Access |
| --- | --- | --- |
| list_events | Lists upcoming student club events, including date, venue and remaining capacity. | Authenticated user |
| register_for_event | Registers the authenticated student for an event if seats are available and no duplicate registration exists. | Authenticated student |
| cancel_registration | Cancels an existing registration only when it belongs to the authenticated student. | Registration owner |

MCP tools must:

- Identify the authenticated caller.
- Validate input.
- Enforce the same permissions as the HTTP API.
- Use shared business services.
- Never trust an arbitrary user ID supplied by the caller.
- Return readable errors.
- Never bypass capacity and ownership rules.

## UI

Frontend technologies: HTML, CSS, JavaScript and Bootstrap.

The interface communicates with the Express backend.

Main screens:

1. Registration screen.
2. Login screen with local authentication and Google sign-in.
3. Upcoming Events screen at `/events`.
4. Event Details screen.
5. My Registrations screen.
6. Organizer Event Form.

The Upcoming Events screen displays:

- Event title.
- Date and time.
- Venue.
- Available seats.
- Event details link.

The Event Details screen displays:

- Event information.
- Total capacity.
- Remaining seats.
- Registration action.
- Confirmation or error message.

The My Registrations screen allows students to view and cancel their own registrations.

The Organizer Event Form allows organizers to create and edit their own events and request an AI-generated description suggestion.

The interface must support:

- Navigation between screens.
- Loading states.
- Empty states.
- Validation messages.
- Readable API error messages.
- Responsive layouts.

Capacity validation must be performed by the backend, not only by JavaScript in the browser.

## Architecture

The application uses a layered Node.js architecture.

### Main layers

1. Routes — define HTTP endpoints.
2. Controllers — handle requests and responses.
3. Services — implement business logic and authorization checks.
4. Repositories — execute PostgreSQL queries.
5. Database — stores application data.
6. Middleware — handles authentication, authorization and error handling.
7. Public frontend — contains HTML, CSS and JavaScript.
8. AI integration — communicates with Google Gemini.
9. MCP server — exposes project tools through shared services.

### Planned project structure

```text
src/
  app.js
  server.js
  routes/
  controllers/
  services/
  repositories/
  middleware/
  db/
  ai/
  public/

migrations/
tests/
mcp-server/
```

This structure is planned and may be adjusted to the existing repository.

### Main database entities

User:
- id
- name
- email
- password_hash
- role

Club:
- id
- name

Venue:
- id
- name
- address

Event:
- id
- club_id
- organizer_id
- venue_id
- title
- description
- starts_at
- capacity

Registration:
- id
- user_id
- event_id
- created_at

### Relationships

- Club 1:N Event.
- Venue 1:N Event.
- User 1:N Event as organizer.
- User 1:N Registration.
- Event 1:N Registration.

A student may have only one active registration for a particular event.

### Request flow

HTTP request -> Express route -> Controller -> Service -> Repository -> PostgreSQL

MCP tool -> Shared Service -> Repository -> PostgreSQL

The service layer contains the capacity validation, duplicate-registration checks and ownership rules.

The database transaction must prevent concurrent requests from registering more students than the available capacity.

The database schema is created and updated through numbered SQL migrations.

The actual file paths and request traces must be documented after implementation.

## Acceptance criteria

- [AC-1] A visitor who registers with a valid unique email and password sees a success message, and exactly one new user record exists in PostgreSQL.

- [AC-2] A user who signs in with correct local credentials reaches `/events`, and no duplicate user record is created.

- [AC-3] A user who enters an incorrect password sees an authentication error and cannot access protected event data.

- [AC-4] An unauthenticated visitor who opens `/events` is redirected to `/login` and receives no protected event data.

- [AC-5] An authenticated student who opens `/events` sees upcoming events with title, date, venue and available seats matching PostgreSQL.

- [AC-6] An organizer who creates a valid event sees it in the event list, and exactly one new event record is linked to their organizer ID.

- [AC-7] An organizer who submits an event with zero or negative capacity receives a validation error, and no event is created.

- [AC-8] A student who registers for an event with an available seat receives confirmation, and exactly one registration record is created.

- [AC-9] A student who attempts to register for a full event receives HTTP 409 with a readable message, and no registration is created.

- [AC-10] A student who attempts to register twice for the same event receives HTTP 409, and no duplicate registration is created.

- [AC-11] A student who cancels their own registration no longer sees it in My Registrations, and the available seat count increases by one.

- [AC-12] A student who attempts to cancel another user's registration receives HTTP 403, and the target registration remains unchanged.

- [AC-13] A user who signs in with a securely verified and linked Google identity reaches the existing account without creating a duplicate user.

- [AC-14] An organizer who requests an AI-generated event description receives editable suggested text, and no event data is saved automatically.

- [AC-15] An organizer whose AI request fails or times out receives a readable fallback message, and the event form remains usable.

- [AC-16] An authenticated user who calls the `list_events` MCP tool receives upcoming events with available capacity, and no database records are modified.

- [AC-17] An authenticated student who calls the `register_for_event` MCP tool for a full event receives a refusal, and no registration is created.

- [AC-18] An authenticated student who calls the `cancel_registration` MCP tool for another user's registration receives an authorization error, and the target registration remains unchanged.

### Slice 1: Sign-in and upcoming events list

- [AC-19] An unauthenticated visitor who opens `/events` is redirected to `/login`, and protected event data is not displayed.

- [AC-20] A signed-in student sees three seeded upcoming events on `/events`, each with title, date, venue and remaining seats matching PostgreSQL.

- [AC-21] Removing one seeded event from the test database and reloading `/events` removes that event from the screen while the remaining events stay visible.

- [AC-22] Signing in with an incorrect password displays an authentication error and does not grant access to `/events`.

- [AC-23] An unauthenticated request to `GET /api/events` receives HTTP 401 and no event records.

### Slice 2: Register for an event with seat limits

- [AC-24] An authenticated student who registers for an upcoming event with an available seat receives HTTP 201, sees confirmation, and exactly one registration row is created.

- [AC-25] An authenticated student who attempts to register for an event with no available seats receives HTTP 409, and the number of registrations remains unchanged.

- [AC-26] An authenticated student who attempts to register twice for the same event receives HTTP 409, and no duplicate registration row is created.

- [AC-27] An unauthenticated request to `POST /api/events/{eventId}/registrations` receives HTTP 401, and no registration is created.

- [AC-28] An authenticated student who attempts to cancel a registration belonging to another user receives HTTP 403, and the registration remains unchanged.

- [AC-29] An authenticated student who cancels their own registration receives HTTP 200, and the event's available seat count increases by one.

- [AC-30] The registration UI displays loading, empty and error states, including a readable error message when the API rejects a registration.

## Traceability

Every acceptance criterion must be linked to a real automated test.

Automated test names must contain the corresponding acceptance criterion ID.

The Node.js test suite must be executable using:

`npm test`

PostgreSQL integration tests require `TEST_DATABASE_URL`. Google and Gemini use test doubles.

| Criterion | Test file |
| --- | --- |
| AC-1 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-2 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-3 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-4 | [tests/api.test.js](tests/api.test.js) |
| AC-5 | [tests/postgres.test.js](tests/postgres.test.js), [tests/ui.test.js](tests/ui.test.js) |
| AC-6 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-7 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-8 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-9 | [tests/api.test.js](tests/api.test.js), [tests/postgres.test.js](tests/postgres.test.js), [tests/registrations.test.js](tests/registrations.test.js) |
| AC-10 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-11 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-12 | [tests/api.test.js](tests/api.test.js), [tests/postgres.test.js](tests/postgres.test.js), [tests/registrations.test.js](tests/registrations.test.js) |
| AC-13 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-14 | [tests/api.test.js](tests/api.test.js), [tests/ui.test.js](tests/ui.test.js) |
| AC-15 | [tests/api.test.js](tests/api.test.js), [tests/ui.test.js](tests/ui.test.js) |
| AC-16 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-17 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-18 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-19 | [tests/api.test.js](tests/api.test.js) |
| AC-20 | [tests/postgres.test.js](tests/postgres.test.js), [tests/ui.test.js](tests/ui.test.js) |
| AC-21 | [tests/postgres.test.js](tests/postgres.test.js), [tests/ui.test.js](tests/ui.test.js) |
| AC-22 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-23 | [tests/api.test.js](tests/api.test.js) |
| AC-24 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-25 | [tests/api.test.js](tests/api.test.js), [tests/postgres.test.js](tests/postgres.test.js), [tests/registrations.test.js](tests/registrations.test.js) |
| AC-26 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-27 | [tests/api.test.js](tests/api.test.js), [tests/postgres.test.js](tests/postgres.test.js) |
| AC-28 | [tests/api.test.js](tests/api.test.js), [tests/postgres.test.js](tests/postgres.test.js), [tests/registrations.test.js](tests/registrations.test.js) |
| AC-29 | [tests/postgres.test.js](tests/postgres.test.js) |
| AC-30 | [tests/ui.test.js](tests/ui.test.js) |

## Spec vs result

The repository originally contained a Java Spring Boot starter created for the previous Personal Task Manager project.

The previous version is preserved in the GitHub branch `backup-personal-task-manager`.

The project topic has been changed to Club Events.

The technology stack is now planned as Node.js, Express.js, PostgreSQL, HTML, CSS and JavaScript.

Club Events runs on Node.js, Express and PostgreSQL. The Java starter remains in the repository as course history. The web interface uses Bootstrap and JavaScript.

- The registration action starts in `src/public/app.js` (event details and feedback), uses `src/public/state.js` for UI messages and sends a REST request through `src/public/api.js`.
- `src/routes/api.js` maps the POST request to `registerForEvent` in `src/services/registrations.js`. That service checks the student, event, duplicate registration and capacity, and calls the PostgreSQL repository in `src/repositories/postgres.js`.
- `mcp-server/club-events.js` verifies the token and invokes the same service. The registration repository locks the event row before counting or inserting within the transaction.
- `src/services/descriptions.js` validates suggestions from the Gemini adapter in `src/ai/gemini.js`. Suggestions remain editable until the organizer submits the event.

The UI and HTTP tests exercise the browser modules and REST endpoints. PostgreSQL integration tests exercise persistence, race conditions and MCP authorization. The live Google and Gemini credentials are configured separately.

### Rendering and waiting states

Express serves the same HTML shell for each screen. Its client module renders the interactive content and keeps feedback visible when API requests finish.

| Screen | Rendering and reason | While waiting |
| --- | --- | --- |
| Sign in and registration | Browser renders the forms and displays validation feedback beside them | Loading status during session lookup and a disabled submit button during the request |
| Upcoming events | Browser renders current event cards from the API and can show an empty list | Loading status before the event list |
| Event details | Browser renders the details and updates capacity after registration | Loading status before the details and a disabled action during submission |
| My registrations | Browser refreshes the list after cancellation | Loading status during the request and a disabled cancellation action |
| Organizer event form | Browser renders catalog choices and puts the optional suggestion in the editable description field | Loading status before the form and visible feedback during the suggestion request |
