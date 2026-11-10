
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
- AI development assistant: Gemini CLI, as required by the course.
- The database must contain at least five independent entities.
- Main entities: User, Task, Category, Tag and Subtask.
- A many-to-many relationship must exist between Task and Tag.
- The task_tags join table implements this relationship.
- User passwords must be securely hashed.
- Every task must belong to a user.
- All protected operations must verify task ownership.
- Sensitive credentials must not be committed to Git.
- The application must follow the course requirements for documentation, testing and MCP tools.

## The model feature

- Model: Google Gemini, text input and text output.
- Input: The authenticated user provides a task title and optional task description.
- Output: The model suggests three to five smaller actionable steps that can help the user complete the task.
- When it fails: If the model is slow, unavailable, rate-limited or produces invalid output, the application displays a clear error message. The original task remains unchanged. The user may retry the request.

AI-generated suggestions are not automatically saved or executed. The user reviews them before adding them as subtasks.

## Auth

- Local: Users register and sign in using an email address and password. Passwords are stored as secure hashes using Spring Security.
- Provider: Users can also authenticate through Google using OAuth 2.0.
- Linking: Accounts are identified by a unique verified email address. A Google sign-in using an email already associated with a local account must link securely to the existing account after ownership verification, rather than creating a duplicate account.

Unauthenticated users cannot access protected pages or task data.

Authenticated users can read and modify only their own tasks, categories, tags and subtasks.

## MCP tools

The application exposes its own MCP server. MCP tools use the same application service layer as the HTTP controllers and enforce the same authentication, validation and ownership rules.

| Tool | What it does | Who may call it |
| --- | --- | --- |
| list_tasks | Returns the authenticated user's tasks and supports filtering by status or priority. | Authenticated user |
| create_task | Creates a new task for the authenticated user after validating the supplied task information. | Authenticated user |
| update_task_status | Changes the status of a task only after confirming that it belongs to the authenticated user. | Authenticated task owner |

Each MCP operation must reject requests that attempt to access or modify another user's data.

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

## Architecture

The application follows a layered architecture:

1. Controller layer — handles HTTP requests and returns views or API responses.
2. Service layer — contains business logic and ownership validation.
3. Repository layer — communicates with PostgreSQL using Spring Data JPA.
4. Entity layer — represents the relational database entities.
5. Security configuration — manages authentication and access control.
6. Templates — provide the HTML user interface.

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

The exact files and a request trace through every application layer will be documented during Exercise 3.

Any deviations from the planned architecture will also be documented during Exercise 3.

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

## Traceability

The traceability table will be completed during Exercise 3 when automated tests are implemented.

| Criterion | Test |
| --- | --- |
| AC-1 | Pending |
| AC-2 | Pending |
| AC-3 | Pending |
| AC-4 | Pending |
| AC-5 | Pending |
| AC-6 to AC-21 | Pending |

## Spec vs result

Implementation has not started.

After completing Slice 1, this section will document:

- Which acceptance criteria passed.
- Which acceptance criteria failed.
- Any differences between the specification and the generated implementation.
- Corrections made to the specification.
- Remaining limitations and required improvements.
