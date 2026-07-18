# Server

Express API and Socket.IO server for the collaborative code editor.

## Responsibilities

- environment configuration
- HTTP API routing
- request validation
- centralized error handling
- password hashing
- JWT creation and verification
- MySQL connection pooling
- SQL migrations
- repository-level database access
- snippet ownership and collaborator access checks
- Socket.IO authentication
- realtime room state
- local code execution
- execution history persistence
- analytics aggregate queries
- optional Upstash Redis room cache

## Structure

```text
src/
|-- cache/        Optional Redis helpers
|-- config/       Environment and service config
|-- controllers/  HTTP request handlers
|-- database/     SQL migrations and migration runner
|-- errors/       AppError and error helpers
|-- execution/    Job model and language runners
|-- middleware/   Express middleware
|-- realtime/     Socket.IO setup and event handlers
|-- repositories/ SQL query modules
|-- routes/       Express route definitions
|-- utils/        Password and token utilities
|-- validators/   Payload validation
|-- app.js        Express app
`-- server.js     HTTP server entry point
```

## Environment

Create `server/.env`:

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

EXECUTION_WORK_DIR=.runner
EXECUTION_TIMEOUT_MS=3000
EXECUTION_MEMORY_LIMIT_MB=128
EXECUTION_MAX_OUTPUT_BYTES=20000
EXECUTION_MAX_CODE_BYTES=50000
EXECUTION_MAX_STDIN_BYTES=10000
EXECUTION_NODE_BIN=node
EXECUTION_PYTHON_BIN=python
EXECUTION_CPP_COMPILER=g++

UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
REDIS_ROOM_STATE_TTL_SECONDS=3600
```

## Commands

From the project root:

```bash
npm run db:migrate --workspace server
npm run dev --workspace server
npm run start --workspace server
```

Root shortcut:

```bash
npm run dev:server
```

## Database migrations

Migration files live in `src/database/migrations/`.

Current migrations:

- `001_create_users.sql`
- `002_create_snippets.sql`
- `003_.create_execution_runs.sql`
- `004_create_snippet_versions.sql`
- `005_create_snippet_collaborators.sql`

The migration runner records applied files in `schema_migrations`.

## HTTP endpoints

Health:

- `GET /api/health`

Auth:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

Snippets:

- `GET /api/snippets`
- `POST /api/snippets`
- `GET /api/snippets/:id`
- `PUT /api/snippets/:id`
- `DELETE /api/snippets/:id`
- `GET /api/snippets/:id/versions`
- `GET /api/snippets/:id/versions/:versionId`
- `GET /api/snippets/:id/collaborators`
- `POST /api/snippets/:id/collaborators`

Executions:

- `GET /api/executions`
- `POST /api/executions`

Analytics:

- `GET /api/analytics/summary`

Protected endpoints require:

```text
Authorization: Bearer <token>
```

## Socket.IO events

Socket authentication uses `auth.token`.

Room events:

- `room:join`
- `room:leave`
- `room:joined`
- `room:left`
- `room:member-joined`
- `room:member-left`
- `room:error`
- `presence:update`

Cursor events:

- `cursor:selection-change`
- `cursor:selection-update`
- `cursor:error`

Document events:

- `document:operation`
- `document:error`

Room access is checked against snippet ownership/collaboration before a socket
can join.

## Execution runner

Supported languages:

- `javascript`
- `python`
- `cpp`

The runner creates a per-job scratch directory, writes the submitted source,
runs the configured binary/compiler, captures output, persists the run, and
cleans the scratch directory.

Runner protections:

- timeout
- stdout/stderr size limit
- code size limit
- stdin size limit
- minimal child environment
- separate child process

The configured memory limit is part of the policy surface, but this local
no-Docker runner does not enforce a hard OS-level memory cap.

## Redis mode

If `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, room
snapshots are cached in Upstash Redis. If either value is missing, Redis is
disabled and local in-memory room state is used.

Redis stores short-lived collaboration state only. Permanent data stays in
MySQL.
