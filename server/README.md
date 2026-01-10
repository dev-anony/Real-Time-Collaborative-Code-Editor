# Server

Express API for authentication, database access, code editing services, and
real-time collaboration.

## Structure

```text
src/
|-- config/       Environment and service configuration
|-- controllers/  HTTP request handlers
|-- middleware/   Express middleware
|-- routes/       API route definitions
|-- app.js        Express application
`-- server.js     HTTP server entry point
```

## Available endpoint

`GET /api/health` returns the API status, process uptime, and current timestamp.

## Scripts

- `npm run dev --workspace server` starts the API with file watching.
- `npm run start --workspace server` starts the API with Node.js.
