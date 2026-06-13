# Real-Time Collaborative Code Editor

A browser-based code editor built with React, Monaco Editor, Node.js, Express,
MySQL, Socket.IO, and, in later phases, Upstash Redis.

Phase 1 establishes the single-user foundation: authentication, a protected
editor route, Monaco-powered editing, and snippet persistence in MySQL. Phase 2
adds authenticated realtime collaboration rooms, presence, remote cursors, and a
basic server-ordered text operation protocol. Phase 3 adds authenticated local
code execution for JavaScript, Python, and C++ with persisted run history.
Phase 4 adds snippet version history, run history polish, pandas reports, and
an authenticated analytics dashboard.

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

Not included in Phase 1:

- Redis or Upstash integration
- Full Operational Transformation for concurrent edit conflicts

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

## Phase 3 status

Completed in this phase:

- Execution environment configuration and ignored local runner workspace
- Request validation for supported languages, code size, and stdin size
- Execution job lifecycle model with structured statuses
- Local child-process runner with timeout and output truncation
- JavaScript execution through the configured Node.js binary
- Python execution through the configured Python binary
- C++ compile/run flow with compiler error mapping
- Authenticated `POST /api/executions` endpoint
- Editor Run button, stdin field, and execution result panel
- MySQL-backed `execution_runs` table and recent history endpoint
- Execution architecture notes in `SYSTEM_DESIGN.md`

Current execution limits:

- The runner is intended for a local learning/demo workflow, not public
  untrusted traffic.
- User code runs outside Express, but still on the developer machine.
- Timeout and output limits are enforced; hard memory isolation is documented
  but not OS-enforced yet.
- Stronger sandboxing should use isolated workers, containers, microVMs, or a
  dedicated judge service in production.

## Phase 4 status

Completed in this phase:

- MySQL `snippet_versions` schema for immutable snippet save snapshots
- Snippet create/update transactions now persist version metadata
- Protected snippet history endpoints for listing and loading saved versions
- Client snippet API helper module includes CRUD and version history calls
- Editor sidebar displays saved snippet version history
- History entries can be loaded into the editor as unsaved restore drafts
- Editor execution panel displays recent persisted run history
- Python/pandas analytics script generates local usage report files
- Protected analytics summary endpoint exposes aggregate dashboard metrics
- Editor dashboard shows aggregate snippet and execution metrics
- Dashboard breaks down snippet languages, execution languages, and run results
- Phase 4 history and analytics design documentation

## Phase 5 status

Completed in this phase:

- Upstash Redis environment configuration for realtime room-state caching
- Upstash Redis REST helper with safe disabled-mode fallback
- Realtime room presence/version snapshots are cached in Redis when configured
- Socket.IO bootstrap exposes a realtime scaling mode seam for future adapters
- System design now documents OT, Redis scaling, and sandbox hardening paths
- Final Phase 5 verification checklist and post-roadmap hardening notes

## Repository structure

```text
.
|-- analytics/         Local pandas usage reports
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

Optional Upstash Redis values for Phase 5 realtime scaling:

```env
UPSTASH_REDIS_REST_URL=https://your-upstash-endpoint
UPSTASH_REDIS_REST_TOKEN=replace_with_upstash_token
REDIS_ROOM_STATE_TTL_SECONDS=3600
```

Redis is optional for local single-process development. Without these values,
the server keeps using in-memory realtime room state.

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
- `GET /api/snippets/:id/versions`
- `GET /api/snippets/:id/versions/:versionId`
- `PUT /api/snippets/:id`
- `DELETE /api/snippets/:id`

Snippet payloads use `title`, `language`, and `code`. Supported Phase 1 editor
language options are configured in `client/src/config/editor.js`.

Code execution, protected by `Authorization: Bearer <token>`:

- `GET /api/executions`
- `POST /api/executions`

Execution payloads use `language`, `code`, and optional `stdin`. Supported
execution languages are `javascript`, `python`, and `cpp`.

Analytics, protected by `Authorization: Bearer <token>`:

- `GET /api/analytics/summary`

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

## Manual Phase 3 verification checklist

After Phase 1 and Phase 2 verification passes:

1. Run the latest database migrations.
2. Confirm `server/.env` has the `EXECUTION_*` values from `.env.example`.
3. Start the API server and Vite client.
4. Open the editor while authenticated.
5. Select JavaScript, run `console.log("hello")`, and confirm stdout renders.
6. Select Python, run `print("hello")`, and confirm stdout renders.
7. Select C++, run a small `main` program, and confirm compile/run succeeds.
8. Run code with a runtime error and confirm stderr/error status renders.
9. Run code that loops too long and confirm timeout status renders.
10. Call `GET /api/executions` and confirm recent runs are returned.

## Manual Phase 4 verification checklist

After Phase 3 verification passes:

1. Run the latest database migrations.
2. Save a new snippet and confirm the sidebar history shows `v1`.
3. Edit and save the same snippet again and confirm a new version appears.
4. Select an older history entry and confirm it loads as an unsaved draft.
5. Save the restored draft and confirm it creates a fresh latest version.
6. Run code a few times with mixed success/error outcomes.
7. Confirm the execution panel shows recent persisted runs.
8. Confirm the usage dashboard updates snippet, version, run, and success-rate
   metrics.
9. Call `GET /api/analytics/summary` with a Bearer token and confirm aggregate
   metrics are returned.
10. Optionally install analytics dependencies and run
    `python analytics/usage_report.py --env server/.env --output analytics/output`
    to generate local JSON/CSV reports.

## Manual Phase 5 verification checklist

After Phase 5 changes are committed:

1. Confirm `.env.example` includes the Upstash REST URL, token, and room-state
   TTL variables.
2. Start the server without Upstash values and confirm local single-process
   collaboration still works.
3. Configure Upstash values and confirm the `server:ready` payload reports
   `realtimeMode: "redis-ready"`.
4. Join a saved snippet room and confirm users, presence, cursors, and edits
   still sync normally.
5. Send edits and confirm the room version advances after accepted operations.
6. Confirm Redis room snapshots are short-lived coordination state while MySQL
   remains the durable source of truth.
7. Review `SYSTEM_DESIGN.md` for the OT, Redis scaling, and sandboxing
   interview walkthrough.

## Beyond Phase 5

The planned roadmap is complete. Strong next hardening steps are:

- Full OT transform logic for concurrent overlapping edits
- Socket.IO Redis adapter or equivalent pub/sub bridge for multi-node scaling
- Stronger production sandbox isolation for untrusted code execution
- Deployment, monitoring, rate limiting, and security hardening
- Interview walkthrough cleanup with diagrams, tradeoffs, and demo script

See `SYSTEM_DESIGN.md` for the architectural notes that will guide those
changes.
