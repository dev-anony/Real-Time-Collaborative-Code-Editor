# Server

Express API for authentication, database access, code editing services, and
real-time collaboration.

## Structure

```text
src/
|-- config/       Environment and service configuration
|-- controllers/  HTTP request handlers
|-- database/     SQL migrations and migration runner
|-- errors/       Application error types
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
- `POST /api/snippets` creates a snippet.
- `GET /api/snippets/:id` loads one owned snippet.
- `PUT /api/snippets/:id` updates one owned snippet.
- `DELETE /api/snippets/:id` deletes one owned snippet.

Socket.IO is attached to the same HTTP server as the Express app. The current
Phase 2 bootstrap accepts connections, emits `server:ready`, and logs disconnect
reasons. Authentication, rooms, presence, cursors, and document operations are
added in later Phase 2 commits.

## Scripts

- `npm run db:migrate --workspace server` applies pending MySQL migrations.
- `npm run dev --workspace server` starts the API with file watching.
- `npm run start --workspace server` starts the API with Node.js.

## Database setup

Create the database named by `DB_NAME`, configure the `DB_*` environment
variables, and then run the migration script. Applied filenames are recorded in
the `schema_migrations` table so each migration runs once.
