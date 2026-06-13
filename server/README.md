# Server

Express API for authentication, database access, code editing services, and
real-time collaboration.

## Structure

```text
src/
|-- cache/        Optional Redis cache helpers
|-- config/       Environment and service configuration
|-- controllers/  HTTP request handlers
|-- database/     SQL migrations and migration runner
|-- errors/       Application error types
|-- execution/    Execution job lifecycle and runner modules
|-- middleware/   Express middleware
|-- realtime/     Socket.IO server bootstrap and events
|-- repositories/ Database access functions
|-- routes/       API route definitions
|-- utils/        Password and token utilities
|-- validators/   Request validation and normalization
|-- app.js        Express application
`-- server.js     HTTP server entry point
```

## Available endpoint

`GET /api/health` returns the API status, process uptime, and current timestamp.

Authentication endpoints:

- `POST /api/auth/register` creates an account and returns an access token.
- `POST /api/auth/login` verifies credentials and returns an access token.
- `GET /api/auth/me` returns the authenticated user for a Bearer token.

Protected snippet endpoints:

- `GET /api/snippets` lists the current user's snippets.
- `POST /api/snippets` creates a snippet and its first history snapshot.
- `GET /api/snippets/:id` loads one owned snippet.
- `GET /api/snippets/:id/versions` lists saved history snapshots.
- `GET /api/snippets/:id/versions/:versionId` loads one saved snapshot,
  including code.
- `PUT /api/snippets/:id` updates one owned snippet and stores a new history
  snapshot.
- `DELETE /api/snippets/:id` deletes one owned snippet.

Protected execution endpoints:

- `GET /api/executions` lists the current user's recent execution history.
- `POST /api/executions` validates and runs submitted code with the local
  runner, then persists the run metadata.

Protected analytics endpoints:

- `GET /api/analytics/summary` returns aggregate snippet, version, and
  execution metrics for the current user.

Phase 4 adds the history layer with the `snippet_versions` table. It stores
immutable snippet snapshots. Snippet create/update responses include a
`snippetVersion` object with version metadata. History endpoints let the client
list version metadata separately from loading a full code snapshot. Analytics
summary data is generated from MySQL aggregates and is scoped to the
authenticated user.

Snippet history and execution history are durable MySQL records. Socket.IO room
state remains in memory until the later Redis scaling phase.

Socket.IO is attached to the same HTTP server as the Express app. Socket
connections must provide the same JWT used by protected HTTP routes:

```js
io("http://localhost:5000", {
  auth: {
    token: accessToken,
  },
});
```

The current Phase 2 bootstrap authenticates the handshake, stores the public
user on `socket.data.user`, emits `server:ready`, and logs disconnect reasons.

Room lifecycle events:

- `room:join` joins a snippet room with `{ snippetId }`.
- `room:leave` leaves the active room for the socket.
- `room:joined` confirms the socket joined a room.
- `room:left` confirms the socket left a room.
- `room:member-joined` tells existing room members another socket joined.
- `room:member-left` tells existing room members another socket left.
- `room:error` reports invalid room requests.
- `presence:update` broadcasts the current room member list.
- `cursor:selection-change` accepts the sender's active Monaco selection.
- `cursor:selection-update` broadcasts that selection to other room members.
- `cursor:error` reports invalid cursor payloads.
- `document:operation` accepts Monaco text changes for the active room.
- `document:error` reports invalid document operation payloads.

Room joins are guarded by snippet ownership, so a user can only join a room for
a snippet returned by their authenticated snippet API. The current presence
payload includes the room id, socket ids, public user details, and member join
timestamps. Cursor selection updates are volatile and scoped to the sender's
active room.

Document operations use a simple server-ordered version counter per active room.
Each accepted operation receives an operation id and the next room version before
it is broadcast to peers. This is the foundation for the later OT transform
logic; this commit does not yet transform concurrent edits.

## Scripts

- `npm run db:migrate --workspace server` applies pending MySQL migrations.
- `npm run dev --workspace server` starts the API with file watching.
- `npm run start --workspace server` starts the API with Node.js.

## Execution configuration

Phase 3 introduces a local code execution runner and execution history storage.

Environment variables:

- `EXECUTION_WORK_DIR` sets the local scratch directory for runner files.
- `EXECUTION_TIMEOUT_MS` limits how long a submitted program may run.
- `EXECUTION_MEMORY_LIMIT_MB` records the intended memory limit for runner
  processes.
- `EXECUTION_MAX_OUTPUT_BYTES` limits captured stdout/stderr.
- `EXECUTION_MAX_CODE_BYTES` limits submitted source size.
- `EXECUTION_MAX_STDIN_BYTES` limits optional submitted standard input.
- `EXECUTION_NODE_BIN`, `EXECUTION_PYTHON_BIN`, and `EXECUTION_CPP_COMPILER`
  point to local language binaries.

This no-Docker runner is suitable for a local learning/demo workflow only.
Production execution should use stronger process isolation.

Execution requests are normalized before any runner code sees them:

```json
{
  "language": "python",
  "code": "print('hello')",
  "stdin": ""
}
```

Supported execution languages are `javascript`, `python`, and `cpp`.

Execution endpoint:

```http
POST /api/executions
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "language": "javascript",
  "code": "console.log('hello')",
  "stdin": ""
}
```

The response includes the serialized execution job and persisted run metadata:

```json
{
  "success": true,
  "data": {
    "execution": {
      "id": "uuid",
      "language": "javascript",
      "status": "completed",
      "resultStatus": "success",
      "stdout": "hello\n",
      "stderr": "",
      "exitCode": 0,
      "signal": null,
      "durationMs": 42
    },
    "executionRun": {
      "id": 1,
      "jobId": "uuid",
      "language": "javascript",
      "status": "completed",
      "resultStatus": "success",
      "durationMs": 42,
      "persistedAt": "2026-04-11T10:30:00.000Z"
    }
  }
}
```

Recent history endpoint:

```http
GET /api/executions?limit=20
Authorization: Bearer <token>
```

The history response returns the latest persisted runs for the authenticated
user. It omits raw submitted code and stdin so list views can stay lightweight.

Execution jobs use an internal lifecycle model:

```text
queued -> running -> completed
queued -> running -> failed
queued -> running -> timed_out
```

Serialized job responses include stdout, stderr, exit code, signal, duration,
status, result status, and timestamps. Raw submitted source code is intentionally
not included in serialized responses.

The local process runner wraps Node.js `spawn` with:

- stdin forwarding
- execution timeout and process kill
- stdout/stderr capture
- stdout/stderr byte limits with truncation markers
- exit code, signal, timeout, and duration reporting
- a minimal child environment instead of passing application secrets through

The configured memory limit documents the intended policy for the runner, but
hard OS-level memory enforcement is not implemented in this no-Docker local
workflow.

JavaScript execution support writes the submitted source to a per-job `main.js`
inside the ignored runner workspace, runs it with `EXECUTION_NODE_BIN`, maps the
process result back onto the execution job model, and removes the scratch folder
afterward.

Python execution support follows the same workspace pattern with `main.py` and
`EXECUTION_PYTHON_BIN`.

C++ execution support writes `main.cpp`, compiles it with
`EXECUTION_CPP_COMPILER`, maps compiler failures to `compile_error`, and runs
the produced executable only after compilation succeeds.

Completed execution jobs are stored in `execution_runs` with the submitted
language, code, stdin, result status, stdout/stderr, exit metadata, timing, and
owner id. Repository list responses intentionally omit source code and stdin;
the table keeps them available for later run-history and analytics features.

## Redis configuration

Phase 5 introduces optional Upstash Redis configuration for realtime room-state
caching.

Environment variables:

- `UPSTASH_REDIS_REST_URL` is the Upstash REST endpoint.
- `UPSTASH_REDIS_REST_TOKEN` authenticates REST calls.
- `REDIS_ROOM_STATE_TTL_SECONDS` controls how long cached room snapshots live.

When the Upstash URL or token is missing, Redis is treated as disabled and the
server continues using in-memory room state. This keeps local development
working without Docker or a local Redis process.

`src/cache/upstash-redis.js` wraps the Upstash REST API with small JSON helpers.
The wrapper returns `null` when Redis is not configured, so callers can keep a
safe in-memory fallback path.

Realtime room handlers use the Redis helper to cache room snapshots containing
the room id, current presence members, document version, and cache timestamp.
Snapshots are refreshed on joins, leaves, and accepted document operations, then
deleted when the last member leaves a room.

`src/realtime/scaling.js` exposes the current realtime scaling mode to the
Socket.IO bootstrap. Today it reports `single-process` or `redis-ready` and adds
that value to the `server:ready` payload; a later adapter can attach Redis
pub/sub at this seam without rewriting room handlers.

This completes the Phase 5 Redis seam without requiring Docker or a local Redis
process. The current implementation caches room snapshots only; multi-node
Socket.IO pub/sub remains a future production hardening step.

See `SYSTEM_DESIGN.md` for the detailed OT, Redis scaling, and execution
sandboxing paths.

## Database setup

Create the database named by `DB_NAME`, configure the `DB_*` environment
variables, and then run the migration script. Applied filenames are recorded in
the `schema_migrations` table so each migration runs once.
