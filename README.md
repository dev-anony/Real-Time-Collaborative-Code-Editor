# Real-Time Collaborative Code Editor

A full-stack collaborative code editor with authentication, Monaco-based code
editing, saved snippets, live collaboration, local code execution, run history,
and usage analytics.

## Tech stack

- React + Vite for the frontend
- Monaco Editor for the browser code editor
- Socket.IO for live rooms, presence, cursor sync, and document operations
- Node.js + Express for the API server
- JWT + bcrypt for authentication
- MySQL for durable users, snippets, versions, collaborators, and run history
- Optional Upstash Redis for live room-state caching
- Python + pandas for offline analytics reports

Docker is not required for this project.

## Repository structure

```text
.
|-- analytics/        Local pandas analytics report script
|-- client/           React/Vite application
|-- server/           Express API, Socket.IO, MySQL, execution runner
|-- .env.example      Environment variable reference
|-- package.json      npm workspace scripts
`-- SYSTEM_DESIGN.md  Architecture and design notes
```

## Requirements

- Node.js 20.19 or newer
- npm 10 or newer
- MySQL 8 or newer
- Python 3 if you want to run analytics reports
- `g++` if you want C++ execution support

## Environment files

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

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Upstash Redis is optional. If the Upstash values are empty, realtime
collaboration still works in single-server mode using in-memory room state.

## Database setup

Create the database in MySQL:

```sql
CREATE DATABASE collaborative_code_editor;
```

Install dependencies and run migrations from the project root:

```bash
npm install
npm run db:migrate --workspace server
```

The migration runner stores applied migration filenames in `schema_migrations`.

## Start commands

From the project root, use two terminals.

Terminal 1:

```bash
npm run start --workspace server
```

Terminal 2:

```bash
npm run dev --workspace client
```

Open:

```text
http://localhost:5173
```

Useful workspace shortcuts:

```bash
npm run dev:server
npm run dev:client
npm run dev
npm run start
```

## Main features

- User registration and login
- Protected editor route
- Snippet create, read, update, delete
- Snippet collaborators by email
- Saved snippet version history
- Monaco language switching
- Socket.IO room join/leave
- Active user presence
- Remote cursor and selection display
- Server-ordered document operations
- JavaScript, Python, and C++ execution
- Execution stdout, stderr, status, timing, and recent run history
- Usage dashboard backed by MySQL aggregate queries
- Optional pandas analytics report generation
- Optional Upstash Redis room snapshot caching

## API summary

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

Protected routes require:

```text
Authorization: Bearer <token>
```

## Socket.IO events

Client to server:

- `room:join`
- `room:leave`
- `cursor:selection-change`
- `document:operation`

Server to client:

- `server:ready`
- `room:joined`
- `room:left`
- `room:member-joined`
- `room:member-left`
- `room:error`
- `presence:update`
- `cursor:selection-update`
- `cursor:error`
- `document:operation`
- `document:error`

## Local troubleshooting

If MySQL is not running:

```powershell
Start-Service MySQL80
```

If port `5000` is already in use:

```powershell
$pid5000 = (Get-NetTCPConnection -LocalPort 5000).OwningProcess
Stop-Process -Id $pid5000
```

If the client cannot connect to the API, confirm:

- the server is running on `http://localhost:5000`
- `client/.env` has `VITE_API_URL=http://localhost:5000/api`
- `server/.env` has `CLIENT_ORIGIN=http://localhost:5173`

If Upstash is not configured, the server should report single-process realtime
mode. That is valid for local development.
