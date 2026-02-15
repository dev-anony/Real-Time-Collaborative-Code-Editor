# System Design

This document describes the current Phase 1 architecture and the intended
direction for collaboration, execution, caching, and analytics in later phases.

## Current Phase 1 architecture

```text
Browser
  |
  | React + Monaco Editor
  v
Express API
  |
  | mysql2 connection pool
  v
MySQL
```

### Client

The client is a React/Vite application. It owns:

- route-level layout and navigation
- login/register forms
- browser session restoration through the auth context
- protected editor access
- Monaco Editor rendering
- snippet list, dirty state, save, load, update, and delete interactions

The client talks to the API through a small `apiRequest` helper that centralizes
JSON parsing, error handling, and bearer-token forwarding.

### API

The server is an Express application organized around routes, controllers,
validators, repositories, middleware, and config modules.

The Phase 1 API exposes:

- health checks
- account registration
- login
- authenticated user lookup
- authenticated snippet CRUD

Validation is deliberately kept close to request boundaries. Repositories own
SQL details, while controllers coordinate validation, authentication context, and
HTTP responses.

### Database

MySQL stores durable application state:

- `users` for account identity and password hashes
- `snippets` for user-owned code documents
- `schema_migrations` for migration tracking

Migrations live as plain SQL files and are applied by the Node.js migration
runner. This keeps the schema visible and easy to explain during interviews.

### Authentication

Users authenticate with email and password. Passwords are hashed with bcrypt.
Successful registration or login returns a JWT containing the user id and email.

The browser stores the token for Phase 1 convenience and sends it as:

```text
Authorization: Bearer <token>
```

Protected API routes verify the token, attach the authenticated user to the
request, and reject missing or invalid credentials.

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

## Planned Phase 2 collaboration design

Phase 2 introduces Socket.IO rooms and a simple Operational Transformation (OT)
model. The goal is not to build a production-grade Google Docs clone; the goal
is to show a correct, explainable collaboration core.

### Room lifecycle

Each editor session will map to one Socket.IO room:

```text
client connects
  -> authenticates socket with JWT
  -> joins room by session/snippet id
  -> receives latest document snapshot and version
  -> broadcasts presence to peers
```

The room state should track:

- document text
- current document version
- connected users
- cursor and selection metadata
- recent operations needed for transformation

### Operation shape

A simple operation can be represented as:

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

### OT rule of thumb

When an operation arrives with an older `baseVersion`, transform it against all
operations already accepted after that version.

Example:

- User A inserts `abc` at position `5`.
- User B deletes two characters starting at position `8`, based on the older
  document.
- The server shifts User B's delete position to account for User A's insert
  before applying and broadcasting it.

For Phase 2, the server can be the authority. Clients send operations, the
server transforms and accepts them, then broadcasts accepted operations with the
new version number.

## Planned Redis and scaling design

Upstash Redis will be used later for active room state and Socket.IO scaling.

Expected Redis responsibilities:

- active room metadata
- short-lived presence data
- document version snapshots for hot rooms
- pub/sub fan-out between multiple API/WebSocket instances

Durable user data, snippets, run history, and analytics inputs should remain in
MySQL. Redis should speed up live collaboration, not become the source of truth
for permanent data.

## Planned execution sandbox design

Code execution is intentionally absent from Phase 1. When added, user code must
not run directly inside the main API process.

The planned execution path:

```text
client run request
  -> API validates language and code size
  -> API creates execution job
  -> isolated runner process compiles/runs code
  -> runner enforces time, memory, and output limits
  -> API stores run result
  -> client displays stdout, stderr, status, and duration
```

For C/C++, the runner should use a dedicated process boundary with strict
resource limits. For interpreted languages such as Python, the same principle
applies: limit CPU time, memory, filesystem access, process count, and output
size.

The API should treat the runner as untrusted infrastructure. Failed executions,
timeouts, compiler errors, and runtime crashes should return structured results
instead of crashing the server.

## Planned analytics design

Analytics will be derived from durable operational tables such as run logs,
language usage, errors, and session activity. Python with pandas can generate
local reports first, then later feed a UI dashboard.

Initial metrics to track:

- snippets created per language
- execution count per language
- compile/runtime error rates
- average execution duration
- active users per day

## Current tradeoffs

- JWTs are persisted in browser storage for simplicity. This is acceptable for
  the learning build, but production deployments should revisit cookie strategy,
  refresh tokens, and XSS hardening.
- Snippets are saved as full document snapshots. Collaboration will later need
  operation streams and versioning.
- The API and WebSocket server are not separated yet. That split can wait until
  the real-time implementation creates enough pressure to justify it.
- No Docker is used by project choice, so local setup depends on a developer
  managed MySQL installation.

## Design goals for upcoming commits

- Keep real-time collaboration explainable before making it clever.
- Make the server authoritative for document versions.
- Keep MySQL as the durable source of truth.
- Use Upstash Redis for live room coordination and scaling, not permanent
  storage.
- Treat code execution as hostile input from day one.
