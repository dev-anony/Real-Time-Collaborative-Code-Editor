# System Design

This document describes the current architecture and the intended direction for
execution, caching, scaling, and analytics in later phases.

## Current architecture

```text
Browser
  |
  | React + Monaco Editor + Socket.IO client
  v
Express API + Socket.IO server
  |
  | mysql2 connection pool + local child processes
  v
MySQL + runner workspace
```

### Client

The client is a React/Vite application. It owns:

- route-level layout and navigation
- login/register forms
- browser session restoration through the auth context
- protected editor access
- Monaco Editor rendering
- snippet list, dirty state, save, load, update, and delete interactions
- authenticated Socket.IO connection state
- active collaboration room state
- active collaborator display
- remote cursor rendering with Monaco decorations
- basic remote text operation application with echo suppression
- code execution controls with stdin capture
- execution result display for status, stdout, stderr, timing, and exit details

The client talks to the API through a small `apiRequest` helper that centralizes
JSON parsing, error handling, and bearer-token forwarding.

### API

The server is an Express application organized around routes, controllers,
validators, repositories, middleware, and config modules.

The API exposes:

- health checks
- account registration
- login
- authenticated user lookup
- authenticated snippet CRUD
- authenticated Socket.IO handshakes
- snippet room join/leave lifecycle
- room presence broadcasts
- cursor selection relays
- server-ordered document operation relays
- code execution request validation
- local JavaScript, Python, and C++ execution
- recent execution history lookup

Validation is deliberately kept close to request boundaries. Repositories own
SQL details, while controllers coordinate validation, authentication context, and
HTTP responses.

### Database

MySQL stores durable application state:

- `users` for account identity and password hashes
- `snippets` for user-owned code documents
- `snippet_versions` for immutable snippet save snapshots
- `execution_runs` for durable run history and analytics inputs
- `schema_migrations` for migration tracking

Migrations live as plain SQL files and are applied by the Node.js migration
runner. This keeps the schema visible and easy to explain during interviews.

Snippet create and update requests write the current `snippets` row and its
matching immutable `snippet_versions` snapshot in one database transaction.
Protected history reads expose lightweight version lists and full code snapshots
through snippet-scoped endpoints.

### Authentication

Users authenticate with email and password. Passwords are hashed with bcrypt.
Successful registration or login returns a JWT containing the user id and email.

The browser stores the token for Phase 1 convenience and sends it as:

```text
Authorization: Bearer <token>
```

Protected API routes verify the token, attach the authenticated user to the
request, and reject missing or invalid credentials.

Socket connections use the same JWT. The browser sends it in the Socket.IO
handshake `auth.token` field. The server verifies it, loads the public user, and
stores that user on `socket.data.user`.

## Phase 1 request flow

```text
Register/Login
  -> validate payload
  -> read/write user in MySQL
  -> hash or compare password
  -> issue JWT
  -> client stores session

Open editor
  -> client restores token
  -> GET /api/auth/me
  -> protected route renders Monaco editor

Save snippet
  -> validate title/language/code
  -> write snippet owned by authenticated user
  -> return saved record
  -> client refreshes sidebar state
```

## Current Phase 2 collaboration design

Phase 2 introduces authenticated Socket.IO collaboration around saved snippets.
The goal is not to build a production-grade Google Docs clone; the goal is to
show a correct, explainable collaboration core that can later grow into OT and
Redis-backed scaling.

### Room lifecycle

Each saved snippet maps to one Socket.IO room:

```text
client connects
  -> authenticates socket with JWT
  -> selects or saves a snippet
  -> emits room:join with snippet id
  -> server verifies snippet ownership
  -> socket joins snippet:<id>
  -> server returns room metadata, members, and version
  -> server broadcasts presence updates
```

The in-memory room state tracks:

- current document version
- connected users
- cursor and selection metadata
- recent operations on the client side for application/echo suppression

Room joins are ownership-checked with MySQL. A user can only join a room for a
snippet they own.

### Presence flow

The server stores room membership in memory by room id and socket id.

```text
room:join
  -> add member
  -> emit room:joined to the joining socket
  -> emit room:member-joined to existing members
  -> emit presence:update to the whole room

room:leave/disconnect
  -> remove member
  -> emit room:member-left to remaining members
  -> emit presence:update to the whole room
```

The client displays active collaborators in the editor toolbar with initials and
tooltips.

### Cursor flow

Monaco cursor and selection changes are sent as volatile socket events:

```json
{
  "roomId": "snippet:42",
  "selection": {
    "startLineNumber": 3,
    "startColumn": 1,
    "endLineNumber": 3,
    "endColumn": 8,
    "positionLineNumber": 3,
    "positionColumn": 8
  }
}
```

The server validates the line and column values, then broadcasts
`cursor:selection-update` to every other socket in the same room. The client
renders remote selections and carets as Monaco decorations.

### Document operation flow

Local Monaco content changes are converted into a compact operation payload:

```json
{
  "roomId": "snippet:42",
  "baseVersion": 7,
  "changes": [
    {
      "range": {
        "startLineNumber": 4,
        "startColumn": 10,
        "endLineNumber": 4,
        "endColumn": 10
      },
      "rangeLength": 0,
      "rangeOffset": 82,
      "text": "const "
    }
  ]
}
```

The server validates the Monaco ranges, assigns the next room version, creates an
operation id, acknowledges the sender, and broadcasts `document:operation` to
other room members.

Remote clients apply the operation with Monaco `executeEdits`. While applying a
remote edit, the editor suppresses local echo so the same operation does not
bounce back to the server.

### Current collaboration limits

- Room membership and room versions are in memory.
- Collaboration state disappears when the server restarts.
- The server orders operations but does not transform concurrent edits yet.
- MySQL is only updated when the user explicitly saves the snippet.
- There is no durable operation history table yet.

## Current Phase 3 execution design

Phase 3 adds authenticated code execution without Docker. The implementation is
optimized for a local learning/demo workflow and for interview explanation: user
code never runs inside the Express process, every request is normalized before
execution, and every completed run is stored for later history and analytics.

### Execution request flow

```text
client clicks Run
  -> POST /api/executions with language, code, and stdin
  -> API validates language and byte limits
  -> API creates an in-memory execution job
  -> language runner creates a per-job scratch folder
  -> child process compiles or runs the submitted source
  -> process runner captures stdout, stderr, exit code, signal, timeout, duration
  -> runner removes the scratch folder
  -> API persists execution_runs row
  -> client renders run metadata, stdout, stderr, and errors
```

The public endpoint is protected by the same JWT middleware used by snippets:

```http
POST /api/executions
GET /api/executions?limit=20
Authorization: Bearer <token>
```

The POST response returns two related objects:

- `execution`, the serialized job returned immediately to the UI
- `executionRun`, the database record proving the result was persisted

The history endpoint returns recent persisted runs for the authenticated user.
Repository list queries intentionally omit submitted source code and stdin so a
future dashboard can stay lightweight.

### Job lifecycle

```text
queued -> running -> completed
queued -> running -> failed
queued -> running -> timed_out
```

Result status is separate from job status. For example, a completed job can have
`success`, while failed jobs can distinguish `compile_error`, `runtime_error`,
`timeout`, and `internal_error`.

### Language runners

Each language runner follows the same shape:

- create an ignored scratch workspace under `EXECUTION_WORK_DIR`
- write the submitted source into that workspace
- run a child process with a minimal environment
- map process output back onto the execution job model
- clean up the workspace in a `finally` block

JavaScript writes `main.js` and runs `EXECUTION_NODE_BIN`.
Python writes `main.py` and runs `EXECUTION_PYTHON_BIN`.
C++ writes `main.cpp`, compiles with `EXECUTION_CPP_COMPILER`, maps compiler
failures to `compile_error`, and only runs the produced executable after a
successful compile.

### Process limits and safety model

The current process runner provides pragmatic local limits:

- execution timeout with process kill
- stdout/stderr byte caps with truncation markers
- stdin forwarding through the child process pipe
- no application secrets passed into the child environment
- per-job scratch directories ignored by Git and removed after execution

`EXECUTION_MEMORY_LIMIT_MB` is part of the config surface and documents the
intended resource policy, but this no-Docker Windows-friendly implementation
does not enforce a hard OS memory limit yet. Production execution should move to
a stronger isolation boundary such as a locked-down worker host, container,
microVM, or online judge style sandbox with CPU, memory, filesystem, network,
and process-count limits.

### Persistence model

The `execution_runs` table stores:

- owner id and generated job id
- language, submitted code, and stdin
- status and result status
- stdout, stderr, exit code, signal, error message, and duration
- created, started, finished, updated, and persisted timestamps

This supports three later features without changing the core runner contract:
user-facing run history, Python/pandas analytics, and aggregate error-rate
dashboards.

### Current execution limits

- This is a local demo runner, not a hardened production sandbox.
- Child processes share the developer machine, so malicious code is still a
  real risk if exposed to untrusted users.
- Memory limit configuration exists, but hard enforcement needs an OS-specific
  or containerized isolation layer.
- Run history stores submitted code and stdin; production retention policies
  should account for privacy and storage growth.

## Current Phase 4 history and analytics design

Phase 4 turns saved snippets and executions into a user-visible history and
analytics layer. The goal is to make the application feel like a real coding
workspace: users can inspect previous saves, recover older code, review recent
runs, and see lightweight usage metrics.

### Snippet version flow

```text
create or update snippet
  -> validate title/language/code
  -> open MySQL transaction
  -> write current snippets row
  -> insert immutable snippet_versions row
  -> commit both writes together
  -> return snippet and snippetVersion metadata
```

The `snippet_versions` table stores immutable snapshots:

- snippet id and owner id
- monotonically increasing version number
- title, language, and code at save time
- change type (`create` or `update`)
- creation timestamp

The client lists version metadata in the sidebar. Selecting a history entry
loads the full snapshot into Monaco as an unsaved draft; saving that draft writes
a new latest snippet version instead of mutating the old history row.

### Run history flow

Execution results are already stored in `execution_runs`. Phase 4 exposes recent
runs in the editor so users can see language, result status, duration, and time
without querying the database manually.

The run history list intentionally omits submitted source and stdin. Those fields
remain available in MySQL for analytics and audit-style exploration, but the UI
keeps the recent-run summary lightweight.

### Analytics paths

Phase 4 has two analytics surfaces:

- `analytics/usage_report.py` for local pandas-generated JSON/CSV reports
- `GET /api/analytics/summary` for authenticated dashboard cards in the client

Both read durable MySQL tables instead of transient websocket state. The API
summary is scoped to the authenticated user and returns aggregate counts for:

- snippets and snippet versions
- executions, successful executions, success rate, and average duration
- snippet languages
- execution languages
- execution result statuses

The editor dashboard renders top-line cards plus simple breakdown panels. This
keeps the dashboard explainable while still showing the shape of a production
metrics feature.

## Operational Transformation design path

The current operation event is intentionally shaped so OT can be added without
rewriting the socket contract. The server already assigns an authoritative room
version and operation id for each accepted document operation.

A production OT operation can be represented as:

```json
{
  "type": "insert",
  "position": 42,
  "text": "hello",
  "baseVersion": 7,
  "clientId": "socket-id"
}
```

Delete operations follow the same shape with `length` instead of `text`.

### Server responsibilities

The server should remain the authority for:

- validating operation shape and room ownership
- comparing `baseVersion` to the current room version
- transforming stale operations against accepted operations after `baseVersion`
- assigning the next version
- broadcasting only accepted operations
- persisting durable operation history when operation replay is introduced

### OT rule of thumb

When an operation arrives with an older `baseVersion`, transform it against all
operations already accepted after that version.

Example:

- User A inserts `abc` at position `5`.
- User B deletes two characters starting at position `8`, based on the older
  document.
- The server shifts User B's delete position to account for User A's insert
  before applying and broadcasting it.

The server should remain the authority. Clients send operations, the server
transforms and accepts them, then broadcasts accepted operations with the new
version number.

### Current OT boundary

The current implementation is server-ordered but not fully transformed. This is
intentional for the interview build: it demonstrates the room/version contract
and leaves a clear next step for true concurrent edit conflict resolution.

## Redis and realtime scaling design

Upstash Redis is introduced in Phase 5 as an optional realtime coordination
layer. Local single-process development can still run without Redis; when
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are present, the server
can cache active room snapshots with a configurable TTL.

The server wraps Upstash's REST API behind a tiny cache helper. If Redis is not
configured, helper calls return `null`, which keeps the existing in-memory
single-process path available for local development.

Phase 5 room handlers cache active room snapshots on joins, leaves, and accepted
document operations. A snapshot contains the room id, presence members, current
document version, and cache timestamp. When the last member leaves a room, the
cached snapshot is deleted.

The Socket.IO bootstrap now calls a realtime scaling seam that reports
`single-process` or `redis-ready` mode. It does not yet install a multi-node
Socket.IO adapter; it makes the future pub/sub boundary explicit while keeping
current behavior stable.

Phase 5 is complete at the coordination layer: configuration, the Upstash REST
helper, room snapshot caching, and the scaling seam are implemented. The
remaining scaling work is intentionally separated into a later production
hardening step so the current single-process behavior stays easy to run and
explain.

### Redis responsibilities

- active room metadata
- short-lived presence data
- document version snapshots for hot rooms
- pub/sub fan-out between multiple API/WebSocket instances in a later scaling
  step

Durable user data, snippets, run history, and analytics inputs should remain in
MySQL. Redis should speed up live collaboration, not become the source of truth
for permanent data.

### Scaling path

The intended multi-instance path is:

```text
browser clients
  -> load balancer
  -> API/WebSocket instances
  -> Socket.IO Redis adapter or equivalent pub/sub bridge
  -> Upstash Redis for room coordination
  -> MySQL for durable data
```

Redis should carry ephemeral coordination messages and hot room snapshots. MySQL
should continue to own users, snippets, snippet versions, execution runs, and
analytics inputs.

## Future execution hardening

The current runner keeps the API process safe from direct execution, but it is
not enough for untrusted public traffic. A production version should move code
execution into isolated workers that enforce CPU time, memory, filesystem,
network, process count, and output limits at the operating-system boundary.

### Production sandbox path

A safer production execution path would be:

```text
API accepts run request
  -> persist queued job
  -> enqueue work for isolated runner
  -> runner executes in container/microVM/judge sandbox
  -> runner writes structured result
  -> API returns/polls persisted result
```

The runner boundary should prevent user programs from reading application
secrets, reaching the private network, exhausting disk, spawning unlimited
processes, or running past CPU and memory limits.

## Current analytics design

Analytics will be derived from durable operational tables such as run logs,
language usage, errors, and session activity. Python with pandas generates local
reports, and the API exposes a scoped summary for the in-app dashboard.

Phase 4 includes a local `analytics/usage_report.py` script that reads MySQL,
summarizes execution and snippet history with pandas, and writes JSON/CSV files
under the ignored `analytics/output/` directory.

The API also exposes `GET /api/analytics/summary` for authenticated dashboard
views. It uses MySQL aggregate queries scoped to the current user rather than
reading generated local report files.

Current metrics:

- snippets created per language
- execution count per language
- compile/runtime error rates
- average execution duration
- snippet version counts

## Current tradeoffs

- JWTs are persisted in browser storage for simplicity. This is acceptable for
  the learning build, but production deployments should revisit cookie strategy,
  refresh tokens, and XSS hardening.
- Snippet saves now have immutable snapshot history, but collaboration will
  later need durable operation streams for true multi-user replay.
- The API and WebSocket server are not separated yet. That split can wait until
  the real-time implementation creates enough pressure to justify it.
- No Docker is used by project choice, so local setup depends on a developer
  managed MySQL installation.

## Remaining hardening goals

- Keep real-time collaboration explainable before making it clever.
- Make the server authoritative for document versions.
- Keep MySQL as the durable source of truth.
- Extend Upstash Redis from room snapshots into pub/sub only when multiple
  API/WebSocket instances need it.
- Treat code execution as hostile input from day one.
- Keep Redis limited to live collaboration coordination, not durable history.
