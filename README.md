# Real-Time Collaborative Code Editor

A browser-based code editor built with React, Monaco Editor, Node.js,
Express, Socket.IO, MySQL, and Upstash Redis.

## Planned capabilities

- User registration and JWT-based authentication
- Monaco-powered code editing
- Real-time collaborative rooms, cursors, and presence
- Sandboxed execution for multiple programming languages
- Snippet history and execution logs
- Usage analytics and operational dashboards

## Repository structure

```text
.
|-- client/   React application
|-- server/   Express API and real-time server
|-- .env.example
|-- package.json
`-- README.md
```

The repository uses npm workspaces so frontend and backend dependencies can be
managed from the project root.

## Local prerequisites

- Node.js 20 or newer
- npm 10 or newer
- MySQL 8 or newer

Docker is intentionally not part of this project's development workflow.

## Environment configuration

Use `.env.example` as the reference for local configuration. Real credentials
belong only in untracked `.env` files.

Upstash Redis configuration is reserved for the later real-time scaling phase.

## Development status

Phase 1 is focused on authentication, the single-user editor experience, and
persisting snippets in MySQL.
