
# Club Events

## Project option

Club events.

## Goals

- Allow students to sign in, view upcoming student club events and register when seats are available.
- Allow organizers to publish events with a title, date, location and capacity and to view registrations.
- Refuse registrations when an event is full or the student is already registered.
- Persist users, clubs, events, venues and registrations in a relational database.
- Keep the application small and focused on the course exercises, with verifiable functionality, tests and documentation.

## Non-goals

- No paid tickets, payments or refunds; all events are free.
- No mobile application; a responsive web page is sufficient.
- No email, SMS or push notifications.
- No event livestreaming or chat.
- No calendar synchronization or recommendation feed.
- No waiting list or automatic promotion after cancellation.

## Constraints

- Language and backend: Java 21 with Spring Boot and Maven, reusing the repository's existing starter structure.
- Database: PostgreSQL with Spring Data JPA; schema changes use numbered migrations.
- UI: server-rendered Thymeleaf templates with HTML, CSS and Bootstrap; JavaScript may be used for asynchronous states.
- Authentication and authorization: Spring Security, local hashed passwords and Google OAuth 2.0 sign-in.
- Users may modify only their own registrations; only an event's organizer may edit that event.
- Do not commit credentials or real API keys; use environment variables and `.env.example` placeholders.
- Keep HTTP controllers, business services, persistence and model integration separate.
- Write automated service and API tests; test names must reference their acceptance-criterion IDs.
- The model provider must be replaceable by a fake client in tests; calls must have a timeout and deterministic fallback.
- Keep the MCP server from Exercise 1 and connect project tools to the shared business service layer.
- The course self-check commands remain `node checks/ex2.mjs` and `node checks/ex3.mjs`; real Java tests use Maven/JUnit. If the course runner also requires `npm test`, configure it to execute real tests, not a placeholder.

## The model feature

- Model: Google Gemini, text input and text output, called through a model client in the service/integration layer rather than directly from an HTTP controller.
- Input: An organizer enters an event title, date, venue and short notes; no student data is sent to the model.
- Output: A suggested short event description that the organizer can edit before saving.
- When it fails: If the key is missing, a timeout occurs, a request is rate-limited, or the provider returns invalid output, show "AI suggestion unavailable; enter the description manually." The event form stays usable and nothing is saved automatically.

The model call must have a bounded timeout and a deterministic failure result. Tests inject a fake model client and never call the live provider.

## Auth

- Local: Users sign in with email and password; passwords are stored as secure hashes, never as plaintext.
- Provider: Sign in with Google via OAuth 2.0 authorization-code flow on the server.
- Linking: Link a Google identity to an existing local account only after secure account-ownership verification; an unverified Google email is never sufficient for automatic linking. Do not create a duplicate user for a verified, securely linked identity.

Students may view upcoming events and manage only their own registrations. Organizers may create events and edit only events they own. Protected HTML pages redirect unauthenticated visitors to `/login`; protected API endpoints return `401` when the user is unauthenticated and `403` for forbidden actions.

## MCP tools

The existing MCP server infrastructure must be preserved. Each project tool identifies the caller, applies the same authorization rules as the HTTP API and delegates to the shared application service layer rather than querying the database directly.

| Tool | What it does | Who may call it |
| --- | --- | --- |
| list_events | Lists upcoming club events, including their date, venue and remaining capacity, through the shared event service. | Authenticated student or organizer |
| register_for_event | Registers the authenticated student for an event only if it has an available seat and the student is not already registered. | Authenticated student |
| cancel_registration | Cancels only a registration belonging to the authenticated student, using the same registration service as the API. | Authenticated registration owner |

An MCP caller must never be able to impersonate another user by supplying an arbitrary user ID.

## UI

Frontend technologies: Thymeleaf, HTML, CSS, Bootstrap and minimal JavaScript where needed.

Main screens:

1. Login screen with local sign-in and Google sign-in.
2. Upcoming Events screen at `/events`, showing each upcoming event's title, date, venue and free seats.
3. Event Details screen with capacity information and a registration action.
4. My Registrations screen with a cancellation action.
5. Organizer Event Form for creating an event and editing one's own event.

The registration interface shows loading, empty and error states. It displays readable messages for a full event, a duplicate registration, and access denial. No rule about capacity is enforced only in the browser.

## Architecture

Planned layers:

1. HTTP controllers: handle requests, sessions, validation errors and response status codes.
2. Services: contain registration capacity checks, duplicate checks and ownership rules.
3. Repositories: persist and query records in PostgreSQL using Spring Data JPA.
4. Entities: represent the relational data model.
5. Security: authenticates callers and controls protected operations.
6. Templates/UI: render pages and call the HTTP API where needed.
7. Model integration: makes bounded Gemini calls and supplies a deterministic fallback.
8. MCP server: exposes tools that call the same services as the HTTP API.

Planned main entities:

- User: id, email, passwordHash, name, role.
- Club: id, name.
- Venue: id, name, address.
- Event: id, clubId, organizerId, venueId, title, description, startsAt, capacity.
- Registration: id, eventId, userId, createdAt; one active registration per user and event.

Relationships: Club 1:N Event; Venue 1:N Event; User 1:N Event as organizer; User 1:N Registration; Event 1:N Registration.

Request paths:

- HTTP controller -> registration service -> repositories -> PostgreSQL.
- MCP tool -> the same registration service -> repositories -> PostgreSQL.

The service must protect capacity and duplicate registration rules within a transaction so concurrent requests cannot exceed capacity. The exact file names and a verified request trace, including UI state and actual differences from the planned architecture, will be recorded after the code exists in Exercise 3. This is a plan, not a claim that those layers already work.

## Acceptance criteria

- [AC-1] A visitor who registers with a valid unique email and password sees a success message, and exactly one new user row exists.
- [AC-2] A user who signs in with correct local credentials reaches `/events`, and no duplicate user row is created.
- [AC-3] A user who enters a wrong password sees a login error and cannot access protected event data.
- [AC-4] An unauthenticated visitor who opens `/events` is redirected to `/login` and sees no protected event list.
- [AC-5] An authenticated student opening `/events` sees upcoming events with their title, date, venue and calculated number of free seats, matching the database.
- [AC-6] An organizer who creates an event with valid title, future date, venue and positive capacity sees it in the upcoming events list, and one event row is stored with their organizer ID.
- [AC-7] An organizer who submits an event with a zero or negative capacity sees a validation error, and no event row is added.
- [AC-8] A student registering for an event with a free seat sees confirmation and exactly one registration row linked to their user and event IDs.
- [AC-9] A student attempting to register for a full event sees "This event is full", receives HTTP 409 from the API, and no new registration row is created.
- [AC-10] A student attempting to register twice for the same event receives HTTP 409 with a readable duplicate message, and only one active registration remains.
- [AC-11] A student who cancels their own registration sees it disappear from My Registrations, and the database no longer counts it among occupied seats.
- [AC-12] A student attempting to cancel another student's registration receives HTTP 403, and that registration remains unchanged.
- [AC-13] A user who signs in with a securely verified and linked Google identity reaches the existing account, and no duplicate user row is created.
- [AC-14] An organizer who requests a Gemini description suggestion sees editable text, and no event is created or changed until they explicitly save it.
- [AC-15] An organizer whose Gemini request times out or fails sees the manual-entry fallback, and no event data is changed automatically.
- [AC-16] An authenticated user calling the `list_events` MCP tool sees upcoming events with free seats, and no database rows are changed.
- [AC-17] An authenticated student calling `register_for_event` for a full event receives a readable refusal, and no registration is inserted.
- [AC-18] An authenticated student calling `cancel_registration` for another user's registration receives a refusal, and the target row is unchanged.

### Slice 1: sign-in and the upcoming events list

- [AC-19] A visitor opening `/events` without a session is redirected to `/login` and sees no event records.
- [AC-20] After signing in with a seeded student account, `/events` shows three seeded upcoming events, each with a title, date, venue and free-seat count matching PostgreSQL.
- [AC-21] Deleting one of those seeded events from the test database and reloading `/events` removes it from the page; the other events remain.
- [AC-22] A wrong local password displays an authentication error and does not grant access to `/events`.
- [AC-23] An API request to `GET /api/events` without authentication receives HTTP 401 and no event records.

### Slice 2: register for an event with seat limits

- [AC-24] An authenticated student registering for an upcoming event with a free seat receives HTTP 201, sees confirmation in the UI, and one new registration row is stored for that student and event.
- [AC-25] An authenticated student registering when every seat is taken receives HTTP 409 with "This event is full", and the registration count remains unchanged.
- [AC-26] An authenticated student registering for the same event twice receives HTTP 409, and no duplicate registration row is added.
- [AC-27] An unauthenticated request to `POST /api/events/{eventId}/registrations` receives HTTP 401, and no row is added.
- [AC-28] An authenticated student trying to cancel a registration owned by someone else receives HTTP 403, and that row remains unchanged.
- [AC-29] An authenticated student cancelling their own registration receives HTTP 200, and the event's free-seat count increases by one.
- [AC-30] The registration UI shows loading while a request is pending, an explanatory empty state when there are no events, and a readable error when registration fails.

## Traceability

Every acceptance criterion must be linked to a real automated test whose name includes its AC ID. The entries below remain Pending until the corresponding tests are implemented and verified; do not mark them Passed based only on structural checks.

| Criterion | Test |
| --- | --- |
| AC-1 | Pending |
| AC-2 | Pending |
| AC-3 | Pending |
| AC-4 | Pending |
| AC-5 | Pending |
| AC-6 | Pending |
| AC-7 | Pending |
| AC-8 | Pending |
| AC-9 | Pending |
| AC-10 | Pending |
| AC-11 | Pending |
| AC-12 | Pending |
| AC-13 | Pending |
| AC-14 | Pending |
| AC-15 | Pending |
| AC-16 | Pending |
| AC-17 | Pending |
| AC-18 | Pending |
| AC-19 | Pending |
| AC-20 | Pending |
| AC-21 | Pending |
| AC-22 | Pending |
| AC-23 | Pending |
| AC-24 | Pending |
| AC-25 | Pending |
| AC-26 | Pending |
| AC-27 | Pending |
| AC-28 | Pending |
| AC-29 | Pending |
| AC-30 | Pending |

## Spec vs result

- The repository and initial documentation were previously prepared for Personal Task Manager; that state is preserved on the remote branch `backup-personal-task-manager`.
- The specification is now being changed to the course's built-in Club events option. This is a change in requirements, not proof that the new application has been implemented.
- The previous Exercise 2 self-check reported 32/32 structural checks for the old topic; the new Club Events specification has not yet been checked.
- The previous Exercise 3 self-check reported 5/18 checks for the old topic. These numbers do not establish the status of Club Events.
- Not yet verified for Club Events: running application, database migration and seeded data, sign-in, event list, registration rules, HTTP status codes, UI states, service/API tests, Gemini integration, MCP integration and CI.
- After each slice is implemented, record the real passing and failing criteria, the evidence from UI/API/database/tests, any misunderstood requirement and the precise specification change made after review.

Structural self-checks are a minimum requirement, not proof of working functionality.
