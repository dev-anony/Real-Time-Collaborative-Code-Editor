# System Design

This document explains the architecture, data ownership, realtime model,
execution model, and scaling boundaries for the collaborative code editor.

## High-level architecture

```text
Browser
  |
  | React, Monaco Editor, Socket.IO client
  v
Express API + Socket.IO server
  |
  | mysql2 pool, local runner, optional Upstash REST calls
  v
MySQL + runner workspace + optional Upstash Redis
```

## Core responsibilities

### Client

The client is responsible for:

- routing and protected pages
- login/register forms
- browser session restoration
- Monaco Editor rendering
- snippet list and editor state
- snippet save/load/delete actions
- collaborator sharing form
- Socket.IO connection lifecycle
- room presence display
- remote cursor decorations
- remote document operation application
- stdin input and code-run controls
- execution result rendering
- run history and usage dashboard rendering

### Server

The server is responsible for:

- Express application setup
- request validation
- JWT verification
- password hashing and comparison
- MySQL connection pooling
- SQL repositories
- snippet access control
- collaborator access control
- Socket.IO authentication
- realtime room membership
- cursor and operation event validation
- local code execution through child processes
- execution history persistence
- analytics aggregate queries
- optional Upstash Redis room-state caching

### MySQL

MySQL is the durable source of truth for:

- users
- snippets
- snippet collaborators
- immutable snippet versions
- execution runs
- migration state

Realtime presence and cursor data are intentionally not durable.

### Redis

Upstash Redis is optional. When configured, it stores short-lived room snapshots:

- room id
- connected members
- current room version
- cache timestamp

Redis is not used as permanent storage. MySQL remains the source of truth.

## Authentication model

Users authenticate with email and password.

Password flow:

```text
register
  -> validate payload
  -> hash password with bcrypt
  -> insert user
  -> issue JWT

login
  -> validate payload
  -> find user by email
  -> compare password with bcrypt
  -> issue JWT
```

HTTP protected routes expect:

```text
Authorization: Bearer <token>
```

Socket.IO uses the same token in the handshake:

```js
io("http://localhost:5000", {
  auth: {
    token: accessToken,
  },
});
```

After verification, the server stores the authenticated public user on
`socket.data.user`.

## Snippet ownership and collaboration

Every snippet has an owner. A snippet can also have collaborators.

Access rules:

- owners can read, update, delete, and share their snippets
- collaborators can read and update shared snippets
- collaborators cannot delete snippets
- collaborators cannot add more collaborators
- unauthenticated users cannot access snippets
- users who are neither owner nor collaborator cannot join the room

The snippet list includes both owned and shared snippets, with an access role so
the UI can show the correct controls.

## Snippet versioning

Snippet create and update operations store two records in one transaction:

```text
snippets
  -> current latest title, language, and code

snippet_versions
  -> immutable snapshot for history
```

This makes the editor simple:

- the `snippets` table loads the latest version quickly
- the `snippet_versions` table keeps restore points
- loading an older version puts it into the editor as an unsaved draft
- saving that draft creates a new latest version

## Realtime collaboration model

Each saved snippet maps to one Socket.IO room:

```text
snippet:<snippetId>
```

Room join flow:

```text
client selects saved snippet
  -> emits room:join
  -> server verifies snippet access
  -> socket joins snippet room
  -> server returns room state
  -> server broadcasts presence update
```

Room state tracks:

- connected socket ids
- public user information
- join timestamps
- cursor selections
- current document version

## Cursor sync

The client sends Monaco selection coordinates:

```json
{
  "roomId": "snippet:42",
  "selection": {
    "startLineNumber": 1,
    "startColumn": 1,
    "endLineNumber": 1,
    "endColumn": 5,
    "positionLineNumber": 1,
    "positionColumn": 5
  }
}
```

The server validates the payload and broadcasts it to every other socket in the
same room. Other clients render the cursor and selection as Monaco decorations.

## Document operation model

Local Monaco edits are sent as document operations:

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

The server:

1. verifies the socket is in the room
2. validates operation shape
3. assigns the next room version
4. acknowledges the sender
5. broadcasts the accepted operation to peers

The client applies remote edits with Monaco `executeEdits`. While applying a
remote edit, local echo is suppressed so the same operation does not bounce back
to the server.

## Operational Transformation boundary

The current operation contract is ready for OT because every operation includes:

- room id
- base version
- Monaco range metadata
- inserted text
- server-assigned accepted version

A complete OT implementation would transform stale operations against all
accepted operations after the submitted `baseVersion`.

Example:

```text
current version: 7
operation A inserts 3 characters at position 5 and becomes version 8
operation B was based on version 7 and edits position 10
server transforms B against A before accepting it as version 9
```

The server should remain authoritative for accepted operation ordering.

## Code execution model

Execution requests are protected by JWT and normalized before runner code is
called.

Flow:

```text
POST /api/executions
  -> validate language, code size, stdin size
  -> create execution job
  -> create per-job scratch directory
  -> write source file
  -> run child process
  -> capture stdout, stderr, exit code, signal, duration
  -> truncate large output
  -> delete scratch directory
  -> persist execution_runs row
  -> return structured result
```

Supported languages:

- JavaScript through `EXECUTION_NODE_BIN`
- Python through `EXECUTION_PYTHON_BIN`
- C++ through `EXECUTION_CPP_COMPILER`

The runner uses:

- child process execution outside the Express process
- timeout and process kill
- stdout/stderr byte limits
- stdin forwarding
- minimal child environment
- ignored per-job workspace folders

The local runner is suitable for controlled development use. Public production
execution should use stronger isolation such as a worker service, container,
microVM, or judge-style sandbox with CPU, memory, filesystem, network, and
process-count limits.

## Analytics model

Analytics are derived from durable MySQL tables.

The API dashboard endpoint returns user-scoped aggregates:

- snippet count
- snippet version count
- execution count
- successful execution count
- success rate
- average duration
- snippet language breakdown
- execution language breakdown
- execution result breakdown

The Python report script can generate offline JSON/CSV files from the same
tables. The browser dashboard does not depend on generated files.

## Scaling model

Current local mode:

```text
one API/WebSocket process
  -> in-memory room state
  -> MySQL durable storage
```

Optional Redis mode:

```text
one API/WebSocket process
  -> in-memory room state
  -> Upstash Redis cached room snapshots
  -> MySQL durable storage
```

Production multi-instance path:

```text
browser clients
  -> load balancer
  -> API/WebSocket instances
  -> Socket.IO Redis adapter or equivalent pub/sub
  -> Upstash Redis for live coordination
  -> MySQL for durable data
```

Redis should carry ephemeral collaboration state and pub/sub messages. MySQL
should continue to own permanent records.

## Important tradeoffs

- Browser storage is simple for JWT persistence, but production should consider
  hardened cookie/session strategy.
- Current collaboration is server-ordered; full OT conflict handling is the next
  correctness upgrade.
- Code execution is separated from Express but not fully sandboxed.
- Redis is optional and currently caches room snapshots; multi-node pub/sub is a
  separate scaling step.
- MySQL transactions are used where current snippet state and version history
  must stay consistent.
