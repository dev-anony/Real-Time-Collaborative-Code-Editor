# Client

React frontend for the collaborative code editor.

## Structure

```text
src/
|-- auth/        Authentication state and session restoration
|-- components/  Shared interface and form components
|-- config/      Client environment configuration
|-- hooks/       Reusable client state hooks
|-- layouts/     Route-level application layouts
|-- lib/         Shared browser utilities and API wrappers
|-- pages/       Route-level components
|-- realtime/    Socket.IO client connection state
|-- styles/      Global styles
|-- App.jsx      Application routes
`-- main.jsx     Browser entry point
```

## Scripts

- `npm run dev --workspace client` starts the Vite development server.
- `npm run build --workspace client` creates a production build.
- `npm run preview --workspace client` previews a production build.

## Environment

Set `VITE_API_URL` in `client/.env` when the API is not available at the
default `http://localhost:5000/api` address.

Set `VITE_SOCKET_URL` when the Socket.IO server is not available at the same
origin as the API base URL without `/api`. For local development, the default is
`http://localhost:5000`.

## Realtime room flow

The Socket provider connects after authentication. The editor joins a
collaboration room when a saved snippet is selected or created. Unsaved snippets
do not join rooms until the first successful save gives them a database ID.

Presence updates from the server keep the editor toolbar's active collaborator
strip in sync with the current room membership.

Monaco selection changes are emitted as volatile `cursor:selection-change`
events for the active room. Incoming `cursor:selection-update` events render as
remote caret and selection decorations inside Monaco.

Local Monaco text changes are emitted as `document:operation` events with the
current room version. Accepted remote operations are applied back into Monaco
with echo suppression so they do not bounce back to the server.

## Code execution UI

The editor includes a Run button and optional stdin field. The controls call the
authenticated `/api/executions` endpoint and render run metadata, stdout,
stderr, exit codes, signals, runtime error messages, and recent persisted runs
in the result panel.

The usage dashboard calls `/api/analytics/summary` and shows aggregate snippet,
version, execution, language, and result-status metrics.

## Snippet API helpers

`src/lib/snippetApi.js` centralizes snippet CRUD calls and the Phase 4 snippet
version history endpoints. The editor page uses this module instead of building
snippet request paths inline.

The editor sidebar shows saved version metadata for the active snippet. Selecting
a history entry loads its saved title, language, and code into the editor as an
unsaved draft; saving afterward creates a fresh version snapshot.

The dashboard and history panels are intentionally read-model UI: they consume
protected API summaries and history endpoints, while MySQL remains the durable
source of truth.
