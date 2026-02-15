# Real-Time Collaborative Code Editor

A browser-based code editor built with React, Monaco Editor, Node.js, Express,
MySQL, and, in later phases, Socket.IO plus Upstash Redis.

Phase 1 establishes the single-user foundation: authentication, a protected
editor route, Monaco-powered editing, and snippet persistence in MySQL. Real-time
collaboration, code execution, Redis-backed scaling, and analytics are planned
for later phases.

## Phase 1 status

Completed in this phase:

- Express API scaffold with centralized environment config and error handling
- MySQL connection pooling and SQL migrations
- User registration, login, JWT issuing, and authenticated `/me` route
- React/Vite client scaffold with app shell and protected routing
- Login/register UI with persisted browser session state
- Monaco Editor integration with starter language templates
- Authenticated snippet create, list, load, update, and delete flow
- Documentation for setup, verification, and the current system design

Not included yet:

- Socket.IO rooms, presence, cursor sync, or OT
- Redis or Upstash integration
- Code execution sandbox
- Run history, dashboards, or analytics scripts

## Repository structure

```text
.
|-- client/            React application
|-- server/            Express API and MySQL access
|-- .env.example       Shared environment variable reference
|-- package.json       npm workspace scripts
|-- README.md          Setup and verification guide
`-- SYSTEM_DESIGN.md   Current architecture and future design notes
```

The repository uses npm workspaces so frontend and backend dependencies can be
managed from the project root.

## Local prerequisites

- Node.js 20.19 or newer
- npm 10 or newer
- MySQL 8 or newer

Docker is intentionally not part of this project's development workflow.

## Environment setup

Use `.env.example` as the source of truth. Real secrets should stay in untracked
`.env` files.

Create `server/.env` with the server and MySQL values:

```env
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_NAME=collaborative_code_editor
DB_USER=root
DB_PASSWORD=replace_with_local_password
DB_CONNECTION_LIMIT=10

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
JWT_ISSUER=collaborative-editor-api
JWT_AUDIENCE=collaborative-editor-client
```

Create `client/.env` with the browser-facing API URL:

```env
VITE_API_URL=http://localhost:5000/api
```

Upstash Redis values are intentionally reserved for the later real-time scaling
phase. They are listed in `.env.example` now so the config surface is predictable
when Redis is introduced.

## Database setup

Create the local database named by `DB_NAME`:

```sql
CREATE DATABASE collaborative_code_editor;
```

Then apply migrations from the project root:

```bash
npm run db:migrate --workspace server
```

The migration runner records applied filenames in `schema_migrations`, so each
SQL migration is applied once.

## Scripts

From the project root:

```bash
npm install
npm run dev
npm run dev:client
npm run dev:server
npm run start
```

Workspace-specific scripts:

```bash
npm run db:migrate --workspace server
npm run dev --workspace server
npm run start --workspace server
npm run dev --workspace client
npm run build --workspace client
npm run preview --workspace client
```

## API summary

Health:

- `GET /api/health`

Authentication:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

Snippets, all protected by `Authorization: Bearer <token>`:

- `GET /api/snippets`
- `POST /api/snippets`
- `GET /api/snippets/:id`
- `PUT /api/snippets/:id`
- `DELETE /api/snippets/:id`

Snippet payloads use `title`, `language`, and `code`. Supported Phase 1 editor
language options are configured in `client/src/config/editor.js`.

## Manual Phase 1 verification checklist

After dependencies, environment files, and MySQL are configured:

1. Run the database migration script.
2. Start the API server.
3. Start the Vite client.
4. Open the client and register a new account.
5. Confirm the app redirects to the editor after registration.
6. Log out, log back in, and confirm the protected editor route loads.
7. Change the snippet title, language, and code.
8. Save the snippet and confirm it appears in the sidebar.
9. Refresh the browser and confirm the saved snippet list is restored.
10. Edit an existing snippet and save again.
11. Delete a snippet and confirm it disappears from the sidebar.
12. Hit `/api/auth/me` with the saved token to confirm the server recognizes the
    session.

## Next roadmap phase

Phase 2 adds collaboration:

- Socket.IO server and client wiring
- Room join/leave lifecycle
- Presence and multiple cursors
- A simple Operational Transformation model for text edits

See `SYSTEM_DESIGN.md` for the architectural notes that will guide those
changes.
