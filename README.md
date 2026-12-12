# Web Development course · your workspace

This repository is your workspace for the whole course: Exercise 1 in `mcp-server/`, and your project (Exercises 2–5) in the rest of it. Everything runs in your browser through GitHub Codespaces, so nothing needs to be installed on your laptop.

By the end you hand in one working application: a backend and a frontend over a real database, sign-in with a password **and** with a provider, a feature that uses a model, your own MCP server over the same data, a UI that holds up on a phone and a keyboard, and tests that trace to the criteria in your spec. The full target is on the course site under **Resources → The course project**, and the questions you will be asked about it are under **Resources → The defence**. Read both before you start Exercise 2.

## Start

1. On the course template page, click **Use this template → Create a new repository**. Make it **public** and name it `webdev-<your faculty number>`.
2. Your repository is public, so the lecturer and your Exercise 5 review partner can read it without an invitation. That also means **no keys, passwords or client secrets ever go into it**: put them in **Settings → Secrets and variables → Codespaces** instead, where the workspace picks them up as environment variables.
3. Click **Code → Codespaces → Create codespace on main**. The first start takes a few minutes while the tools are installed.
4. When the terminal shows `Workspace ready`, type `gemini` and follow the sign-in steps on the course setup page.
5. Fill in `AGENTS.md` as you go, and add one entry to `AGENT_LOG.md` and `USAGE.md` after every agent session.

The course setup page explains accounts, sign-in, free limits and what to do if something goes wrong.

## What is already here

| Path | What it is for |
|---|---|
| `.devcontainer/` | The workspace definition: Node 22, Python 3.12, SQLite, Docker, GitHub CLI, Gemini CLI |
| `.gemini/settings.json` | Tells Gemini CLI to read `AGENTS.md`, and where it finds your MCP servers (Exercise 1) |
| `.vscode/mcp.json` | The same for Copilot, if you use it (the key is `servers`) |
| `.github/workflows/ci.yml` | Runs your tests, the coverage gate, the MCP conformance check and the spec check on every push |
| `AGENTS.md` | Instructions your agent reads every session |
| `SPEC.md` | Your project specification (Exercise 2) |
| `AGENT_LOG.md`, `USAGE.md` | The logs you keep from Exercise 1 on |
| `mcp-server/` | Exercise 1, with `lectures.json`, `messages.jsonl` and the self-check `check.mjs` |
| `checks/` | One self-check per exercise: `node checks/ex2.mjs`, `ex3`, `ex4`, `ex5`, plus `project.mjs` before the defence |
| `docs/UI.md` | The UI checklist your project is graded against (Exercise 4) |
| `DEFENSE.md` | Your notes for the defence (Exercise 5) |
| `.env.example` | Every environment variable your app needs, with placeholder values |
| `course.json` | How to start your MCP server, and where your deployment answers |

## Fill in `course.json` first

Two facts about your copy that nobody can work out by reading the code:

```json
{
  "mcp": "npm run mcp",
  "liveUrl": "https://webdev-121220001.onrender.com"
}
```

`mcp` is the command that starts your MCP server, which the Exercise 1 check runs, so
add an `mcp` script to `package.json` and leave the default alone. `liveUrl` is filled
in at Exercise 4. The self-checks read both.

## Check yourself before you hand in

Each exercise ships a self-check you run from the repository root:

```bash
node mcp-server/check.mjs -- node mcp-server/server.js   # exercise 1
node checks/ex2.mjs                                       # exercise 2
node checks/ex3.mjs                                       # exercise 3
node checks/ex4.mjs https://your-app.onrender.com         # exercise 4, URL optional
node checks/ex5.mjs                                       # exercise 5
node checks/project.mjs                                   # the night before the defence
```

They check **structure**, not quality: they catch a missing section, an unwritten acceptance criterion or a fix committed without its test. Every check must pass before you hand in: an exercise that fails one comes back to you as incomplete. Passing them all is the minimum, not the point. What the work is worth is decided by the evidence you wrote down and by the defence at the end of the course, where you explain your own code.

## Showing your work

When an exercise is done, commit and push, so your work is on GitHub and CI has run on it. Then ask the assistant to check your work in the room. They go through the exercise page's **What the assistant checks** list with you, at your codespace, and either accept the exercise or tell you exactly what is still missing.

## Save your free quota

Stop the codespace when you finish (**Code → Codespaces → … → Stop codespace**) and delete codespaces you no longer need.

## Club Events development

Run the project with Node.js 22 and PostgreSQL. Set `DATABASE_URL`, apply migrations with
`npm run migrate`, and start with `npm start`. Open `http://localhost:3000` unless
`PORT` is configured. The legacy Java starter is historical course work.

In the existing Codespace, PostgreSQL runs in the `club-events-codespace-db`
Docker container and stores `club_events` in its attached data volume. Keep the
container and volume when stopping development. If the container is stopped,
run `docker start club-events-codespace-db`. Check the current loopback binding
with `docker port club-events-codespace-db 5432/tcp`. If Docker assigns a new
host port, update the port in your local `DATABASE_URL`. Keep connection
credentials in the git-ignored `.env` or Codespaces secrets.

After `npm run migrate` and `npm start`, open **Ports** in Codespaces, find
**3000** (app (Node)), choose **Open in Browser**, and append `/login` to the
forwarded URL. Keep the port private.

Public sign-up creates student accounts. For a development organizer, register a local account
and have a database administrator change that account's role to `organizer`. Run
`npm run seed -- organizer@example.test` with that account's email against the development
database to add sample clubs, venues and events.

For Google sign-in, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `PUBLIC_BASE_URL`,
and register the corresponding `/auth/google/callback` URL with Google. An existing user
signs in locally first and uses **Link Google**. For optional Gemini descriptions,
configure `GEMINI_API_KEY` and optionally `MODEL_NAME` (default `gemini-2.5-flash`).

Run `npm test`. Supply `TEST_DATABASE_URL` for the PostgreSQL integration scenarios.
Point it at a separate test database.
The integration suite creates and drops its own uniquely named schemas inside that test
database. The test account needs permission to create schemas. Google and Gemini tests
use fake clients.

Issue a short-lived MCP credential with an authenticated JSON `POST /api/auth/mcp-token`.
Pass its token to the existing MCP launch command through `MCP_TOKEN`, along with
`DATABASE_URL`. Keep the response and token private. The token expires after eight hours.
The lecture tools continue to work without application credentials.

### Deployment checklist

Exercise 4 uses a Render Docker web service linked to the GitHub repository and
a persistent Neon PostgreSQL database. Supply the Neon connection string as
`DATABASE_URL` in Render Environment. The Docker container applies the numbered
migrations before starting the application. Set the Render health check path to
`/health` and set Auto-Deploy to **After CI Checks Pass**. Set
`PUBLIC_BASE_URL` to the assigned HTTPS origin and register its
`/auth/google/callback` URL in Google Cloud. Configure Google credentials in
Render Environment. The Gemini key is optional and belongs in the same settings.

After deployment, record the actual HTTPS origin in `course.json` and
`READINESS.md`. Open `/health` and `/login` and run `node checks/ex4.mjs`
from a clean checkout of the submission. The exercise script checks whether
`.env` is present on disk, so the local development copy can flag an ignored
`.env` file.
Check the latest GitHub Actions run and verify that a record created before
redeploy is still visible afterward.

[Render deploys](https://render.com/docs/deploys) · [Health checks](https://render.com/docs/health-checks) · [Rollback](https://render.com/docs/rollbacks)
