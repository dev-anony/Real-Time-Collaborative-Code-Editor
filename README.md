# Real-Time Collaborative Code Editor

A browser-based code editor built with React, Monaco Editor, Node.js, Express,
MySQL, Socket.IO, and, in later phases, Upstash Redis.

Phase 1 establishes the single-user foundation: authentication, a protected
editor route, Monaco-powered editing, and snippet persistence in MySQL. Phase 2
adds authenticated realtime collaboration rooms, presence, remote cursors, and a
basic server-ordered text operation protocol.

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

- Redis or Upstash integration
- Full Operational Transformation for concurrent edit conflicts
- Code execution sandbox
- Run history, dashboards, or analytics scripts

## Phase 2 status

Completed in this phase:

- Socket.IO dependencies and backend bootstrap
- JWT authentication for socket handshakes
- Ownership-checked snippet collaboration rooms
- Room join/leave lifecycle events
- In-memory room presence updates
- Active collaborator display in the editor
- Remote cursor selection broadcast and Monaco cursor decorations
- Basic document operation event flow with server-assigned room versions

Current collaboration limits:

- Realtime state is in memory, so it only works correctly on one server process.
- Document operations are server-ordered and versioned, but concurrent edits are
  not transformed yet.
- MySQL still stores full snippet snapshots only when the user clicks Save.
- Redis/Upstash pub/sub and durable operation history are planned later.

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
VITE_SOCKET_URL=http://localhost:5000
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

## Realtime event summary

Socket connections authenticate with the same JWT used by protected HTTP routes:

```js
io("http://localhost:5000", {
  auth: {
    token: accessToken,
  },
});
```

Room and presence events:

- `room:join`
- `room:leave`
- `room:joined`
- `room:left`
- `room:member-joined`
- `room:member-left`
- `presence:update`

Cursor and document events:

- `cursor:selection-change`
- `cursor:selection-update`
- `cursor:error`
- `document:operation`
- `document:error`

See `SYSTEM_DESIGN.md` for the protocol shape, limitations, and scaling path.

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

## Manual Phase 2 verification checklist

After Phase 1 verification passes:

1. Open two browser windows with authenticated sessions.
2. Open or save the same snippet in both windows.
3. Confirm both windows show the active collaborator count.
4. Move the cursor or select text in one window.
5. Confirm the other window shows the remote cursor/selection decoration.
6. Type a small edit in one window.
7. Confirm the edit appears in the other window through the realtime operation
   event.
8. Close one window and confirm the other window's presence list updates.

## Next roadmap phase

Phase 3 adds code execution:

- isolated runner process
- compile/run support for C++, Python, and one more language
- time, memory, and output limits
- structured execution results returned to the UI

See `SYSTEM_DESIGN.md` for the architectural notes that will guide those
changes.
