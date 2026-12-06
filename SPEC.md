
# Personal Task Manager

## Project option

Own project: Personal Task Manager — a web application for managing personal tasks. Lecturer approval is pending.

## Goals

- Allow users to create and manage their own task lists.
- Support task creation, editing, deletion and completion.
- Organize tasks by status, priority, category and tags.
- Support deadlines and subtasks.
- Store information in a relational PostgreSQL database.
- Ensure that users can access only their own data.
- Provide local authentication and Google sign-in.
- Use Gemini AI to suggest smaller steps for complex tasks.
- Expose at least three MCP tools for accessing and managing task data.
- Provide a simple and responsive web interface.

## Non-goals

- No mobile application.
- No payment processing.
- No team collaboration or shared projects.
- No real-time messaging.
- No integration with external calendar services.
- No push notifications.
- No automatic task completion by AI.
- No advanced project management features such as Gantt charts.

## Constraints

- Programming language: Java.
- Backend framework: Spring Boot.
- Database: PostgreSQL.
- Database access: Spring Data JPA and Hibernate.
- Security: Spring Security.
- Frontend: Thymeleaf, HTML, CSS and Bootstrap.
- Build tool: Maven.
- Development environment: GitHub Codespaces.
- AI development assistant: Gemini CLI or OpenAI Codex CLI, subject to lecturer approval.
- The database must contain at least five independent entities.
- Main entities: User, Task, Category, Tag and Subtask.
- A many-to-many relationship must exist between Task and Tag.
- The task_tags join table implements this relationship.
- User passwords must be securely hashed.
- Every task must belong to a user.
- All protected operations must verify task ownership.
- Sensitive credentials must not be committed to Git.
- The application must follow the course requirements for documentation, testing and MCP tools.
- Database schema changes must use numbered migrations.
- Business logic must be separated from HTTP controllers.
- Tests must reference acceptance criterion IDs.
- The application must support automated tests without requiring real AI provider calls.

## The model feature

- Model: Google Gemini, text input and text output.
- Input: The authenticated user provides a task title and optional task description.
- Output: The model suggests three to five smaller actionable steps that can help the user complete the task.
- When it fails: If the model is slow, unavailable, rate-limited or produces invalid output, the application displays a clear error message. The original task remains unchanged. The user may retry the request.

AI-generated suggestions are not automatically saved or executed. The user reviews them before adding them as subtasks.

The model integration must be implemented outside the HTTP controller layer.

Every model request must have a timeout and a deterministic fallback.

Tests must use a fake model client rather than calling the real provider.

## Auth

- Local: Users register and sign in using an email address and password. Passwords are stored as secure hashes using Spring Security.
- Provider: Users can also authenticate through Google using OAuth 2.0.
- Linking: Accounts are identified by a unique verified email address. A Google sign-in using an email already associated with a local account must link securely to the existing account after ownership verification, rather than creating a duplicate account.

Unauthenticated users cannot access protected pages or task data.

Authenticated users can read and modify only their own tasks, categories, tags and subtasks.

HTML pages may redirect unauthenticated visitors to the login page.

Protected API endpoints must return appropriate HTTP error responses.

## MCP tools

The application exposes its own MCP server. MCP tools use the same application service layer as the HTTP controllers and enforce the same authentication, validation and ownership rules.

| Tool | What it does | Who may call it |
| --- | --- | --- |
| list_tasks | Returns the authenticated user's tasks and supports filtering by status or priority. | Authenticated user |
| create_task | Creates a new task for the authenticated user after validating the supplied task information. | Authenticated user |
| update_task_status | Changes the status of a task only after confirming that it belongs to the authenticated user. | Authenticated task owner |

Each MCP operation must reject requests that attempt to access or modify another user's data.

MCP tools must call the shared application service layer rather than accessing the database directly.

The existing MCP server infrastructure from Exercise 1 must be preserved.

## UI

Frontend technologies: Thymeleaf, HTML, CSS and Bootstrap.

Main screens:

1. Registration screen — allows new users to create an account.
2. Login screen — supports local authentication and Google sign-in.
3. My Tasks screen — displays the authenticated user's tasks.
4. Create Task screen — allows users to add new tasks.
5. Edit Task screen — allows users to modify task details.
6. Task Details screen — displays the task description, deadline, category, tags and subtasks.

The interface includes:

- Navigation between the main screens.
- Task status indicators.
- Task priority indicators.
- Filtering by status and priority.
- Clear validation and error messages.
- Responsive layouts for desktop and mobile browsers.
- An AI suggestion button on the task details screen.
- Loading indicators for asynchronous operations.
- Empty states when no tasks are available.
- Readable error messages when an API request fails.

## Architecture

The application follows a layered architecture:

1. Controller layer — handles HTTP requests and returns views or API responses.
2. Service layer — contains business logic, validation and ownership checks.
3. Repository layer — communicates with PostgreSQL using Spring Data JPA.
4. Entity layer — represents the relational database entities.
5. Security configuration — manages authentication and access control.
6. Templates — provide the HTML user interface.
7. Model integration layer — handles external AI provider communication.
8. MCP server — exposes project tools through the shared application services.

Main database entities:

- User: id, email, passwordHash, name.
- Task: id, title, description, deadline, priority, status, userId, categoryId.
- Category: id, name, userId.
- Tag: id, name, userId.
- Subtask: id, title, completed, taskId.

Database relationships:

- User 1:N Task.
- User 1:N Category.
- User 1:N Tag.
- Category 1:N Task.
- Task 1:N Subtask.
- Task M:N Tag, implemented through task_tags.

The application uses a layered request flow:

HTTP Controller -> Service -> Repository -> PostgreSQL

MCP Tool -> Shared Application Service -> Repository -> PostgreSQL

The service layer must enforce validation, business rules and ownership checks.

Database schema changes must be delivered through numbered migrations.

The exact Java classes, file paths and request trace through the layers will be documented during Exercise 3.

Any deviations from the planned architecture must be documented.

## Acceptance criteria

- [AC-1] A visitor who registers with valid information sees a successful registration result, and exactly one new user record exists in the database.

- [AC-2] A user who enters valid local credentials reaches the My Tasks screen, and the database contains no new duplicate user record.

- [AC-3] A visitor who enters an incorrect password sees an authentication error and cannot access protected task data.

- [AC-4] An unauthenticated visitor who opens the My Tasks URL is redirected to the login page and receives no protected task data.

- [AC-5] An authenticated user who opens My Tasks sees only tasks belonging to their user ID, matching the corresponding database records.

- [AC-6] A user who creates a valid task sees it in My Tasks, and one new task record is linked to their account.

- [AC-7] A user who creates a task without a title sees a validation error, and no task record is inserted.

- [AC-8] A user who edits their own task sees the updated values, and the existing database record contains those values.

- [AC-9] A user who deletes their own task no longer sees it, and the corresponding task record is removed from the database.

- [AC-10] A user who marks a task as completed sees its new status, and the database stores COMPLETED.

- [AC-11] A user who filters tasks by HIGH priority sees only their matching tasks, and no task records are modified.

- [AC-12] A user who assigns a category to a task sees the selected category, and the task record references the correct category.

- [AC-13] A user who assigns two tags to a task sees both tags, and two corresponding associations exist in task_tags.

- [AC-14] A user who creates a subtask sees it under the correct task, and the subtask record references that task.

- [AC-15] A user who attempts to open another user's task receives an access denial or not-found response, and the other user's task remains unchanged.

- [AC-16] A user who signs in with an appropriately verified and linked Google account reaches their existing profile, and no duplicate user record is created.

- [AC-17] A user who requests AI suggestions for a valid task sees three to five proposed steps when Gemini returns a valid response, and no task or subtask records are created automatically.

- [AC-18] A user who requests AI suggestions while Gemini is unavailable sees a clear error message, and their existing task data remains unchanged.

- [AC-19] An authenticated user who calls the list_tasks MCP tool receives only their tasks, with no database changes.

- [AC-20] An authenticated user who calls the create_task MCP tool with valid data receives the created task, and exactly one new task record belongs to that user.

- [AC-21] An authenticated user who calls the update_task_status MCP tool for another user's task receives an error, and the target task remains unchanged.

### Slice 1: sign-in and My Tasks list screen

- [AC-22] A visitor who opens `/tasks` without signing in is redirected to `/login`, and no personal task data is displayed.

- [AC-23] A registered user who signs in with valid credentials is redirected to `/tasks` and sees only tasks belonging to their account in the PostgreSQL database.

- [AC-24] After signing in with a seeded test account, `/tasks` displays three seeded tasks, each showing its title, deadline, priority and status.

- [AC-25] Deleting one of the seeded task rows directly from the PostgreSQL database and reloading `/tasks` removes that task from the screen.

- [AC-26] A user who signs in with an incorrect password sees an authentication error, remains unauthenticated and cannot access `/tasks`.

- [AC-27] When User A and User B have different tasks in PostgreSQL, signing in as User A shows only User A's tasks, and no task belonging to User B is displayed.

### Slice 2: Create and manage personal tasks

- [AC-28] An authenticated user who creates a task with a valid title, deadline and priority receives HTTP 201, sees the task in My Tasks, and one new row is saved in the tasks table with their user ID.

- [AC-29] An authenticated user who submits a task without a title receives HTTP 422 with a readable error message, and no new task row is created.

- [AC-30] An authenticated user who attempts to create a second active task with the same normalized title and deadline receives HTTP 409, and no duplicate row is created.

- [AC-31] An authenticated user who changes the status of their own task receives HTTP 200, and the task's new status is stored in PostgreSQL.

- [AC-32] An authenticated user who attempts to modify another user's task receives HTTP 403, and the task remains unchanged in PostgreSQL.

- [AC-33] An unauthenticated visitor who calls the task creation API receives HTTP 401, and no task is created.

- [AC-34] The task creation screen displays loading, empty and error states, including a readable error message when the API rejects a request.

## Traceability

Each acceptance criterion must be linked to an automated test whose name includes the corresponding AC identifier.

The following entries are pending until the automated tests are implemented and verified.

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
| AC-31 | Pending |
| AC-32 | Pending |
| AC-33 | Pending |
| AC-34 | Pending |

## Spec vs result

The initial project specification and repository configuration have been prepared.

Exercise 2 passed all 32 structural self-checks in the previously recorded verification.

The initial Java Spring Boot Maven project skeleton has been created, including the main application entry point and application configuration.

The complete application functionality has not yet been verified.

The initial Exercise 3 self-check reported 5 of 18 checks passing.

Remaining work includes implementing and verifying database migrations, business services, REST endpoints, authentication, user interfaces, automated tests, AI integration and MCP tools.

During Exercise 3, this section must be updated with:

- Acceptance criteria that passed their automated tests.
- Acceptance criteria that failed or were reinterpreted.
- Differences between the specification and the implemented behavior.
- Corrections made to the specification.
- Known limitations and remaining improvements.

Structural checks alone are not evidence that the full application works.
