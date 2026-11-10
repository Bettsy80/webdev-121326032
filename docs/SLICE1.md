# Slice 1 implementation

## Step 1: Maven skeleton

The root Maven project uses package `bg.taskmanager`, Java 21 and Spring Boot
3.5.16. Spring Boot manages dependency and plugin versions.

Created files:

- `pom.xml`: declares `org.springframework.boot:spring-boot-starter-web` and
  `org.springframework.boot:spring-boot-maven-plugin`.
- `src/main/java/bg/taskmanager/PersonalTaskManagerApplication.java`: application entry point.
- `src/main/resources/application.properties`: application name and `PORT`, defaulting to 8080.
- `docs/SLICE1.md`: incremental implementation and verification notes.

No dependencies have been installed. The Java application has not been compiled
or started: Java and Maven are unavailable in the inspected environment.
Maven Wrapper installation is pending approval. There are no application endpoints,
security configuration, entities, database connections, seed data or application tests yet.
No Slice 1 acceptance criterion is claimed as implemented.

After approval, install JDK 21 and generate the official Maven Wrapper files:
`mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.properties` (script-only wrapper).
Propose the exact Maven and wrapper versions before downloading them.
Also request approval to add `target/` to `.gitignore` before running builds.

Then verify, from the repository root:

```bash
./mvnw dependency:resolve
./mvnw test
./mvnw spring-boot:run
```

At this step `test` verifies compilation but there are no behavior tests.
Confirm a successful application startup on port 8080 (or `PORT`).
An HTTP request to `/` is expected to return 404 because no controller exists.
These Maven commands are planned, not successfully executed commands.

## Remaining Slice 1 plan (requires further approvals)

Add these dependencies as the corresponding behavior is implemented:

- `org.springframework.boot:spring-boot-starter-thymeleaf`
- `org.springframework.boot:spring-boot-starter-security`
- `org.springframework.boot:spring-boot-starter-data-jpa`
- `org.springframework.boot:spring-boot-starter-validation`
- `org.postgresql:postgresql` (runtime)
- `org.flywaydb:flyway-core`
- `org.flywaydb:flyway-database-postgresql`
- `org.springframework.boot:spring-boot-starter-test` (test; JUnit 5 and Mockito)
- `org.springframework.security:spring-security-test` (test)
- `org.testcontainers:junit-jupiter` and `org.testcontainers:postgresql` (test)

Add the `org.jacoco:jacoco-maven-plugin` with service line and branch coverage
of 100% and overall line coverage of 80%. Do not change existing course thresholds.

Planned application files, all under `src/main/java/bg/taskmanager/`:

- `entity/User.java`, `entity/Task.java`, `entity/TaskPriority.java`, `entity/TaskStatus.java`
- `repository/UserRepository.java`, `repository/TaskRepository.java`
- `service/TaskService.java`, `service/TaskSummary.java`
- `config/SecurityConfig.java`, `config/DatabaseUserDetailsService.java`
- `controller/LoginController.java`, `controller/TaskController.java`

Planned resources:

- `src/main/resources/db/migration/V1__create_users_and_tasks.sql`
- `src/main/resources/templates/login.html`
- `src/main/resources/templates/tasks.html`
- `src/main/resources/static/css/application.css`
- `src/main/resources/static/vendor/bootstrap.min.css` (version and download pending approval)

Planned test files:

- `src/test/java/bg/taskmanager/service/TaskServiceTest.java`
- `src/test/java/bg/taskmanager/repository/TaskRepositoryIntegrationTest.java`
- `src/test/java/bg/taskmanager/controller/Slice1IntegrationTest.java`
- `src/test/resources/application-test.properties`

Tests will identify AC-22 through AC-27 and use real PostgreSQL through
Testcontainers. Test fixtures will create two accounts and three tasks for the
primary account. Any manual demo account provisioning will require a separate
reviewed plan; credentials will not be committed.

Before implementing authentication, obtain approval for the exact login,
authorization and logout rules. Database configuration uses environment variables;
changes to `.env.example` require approval. Local PostgreSQL provisioning and CI
changes also require a separate concrete proposal and approval.

The existing CI and Exercise 3 checks use Node/Python conventions. Maven integration
must be approved before modifying that infrastructure. The existing `package.json`
test script is a failing placeholder. Exercise 2 passing is not proof of application
behavior or working CI.

Categories, tags, subtasks, registration, Google sign-in, AI and MCP tool changes
are outside this slice. Preserve the existing course files and MCP implementation.
