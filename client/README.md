# Client

React/Vite frontend for the collaborative code editor.

## Responsibilities

- app routing
- login and registration screens
- protected editor route
- session restoration
- Monaco Editor integration
- snippet sidebar and editor state
- snippet sharing UI
- snippet version history UI
- Socket.IO client connection
- active user avatars
- remote cursor and selection decorations
- code execution form
- execution result and run history display
- usage dashboard display

## Structure

```text
src/
|-- auth/        Auth context and session state
|-- components/  Shared UI components
|-- config/      Client environment and editor language config
|-- hooks/       Reusable React hooks
|-- layouts/     Route-level layouts
|-- lib/         API helper modules
|-- pages/       Route components
|-- realtime/    Socket.IO client provider
|-- styles/      Global CSS
|-- App.jsx      Route definitions
`-- main.jsx     Browser entry point
```

## Environment

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

## Commands

From the project root:

```bash
npm run dev --workspace client
npm run build --workspace client
npm run preview --workspace client
```

Shortcut from the root:

```bash
npm run dev:client
```

## API modules

Client API calls are grouped under `src/lib/`.

Typical responsibilities:

- attach bearer tokens
- parse JSON responses
- throw readable errors
- keep page components free from raw fetch boilerplate

## Realtime behavior

The Socket.IO client connects after the user is authenticated. A room is joined
only after a saved snippet exists, because unsaved drafts do not have a database
id.

Realtime features:

- room join/leave
- active collaborator list
- colored user avatars
- cursor and selection broadcast
- remote Monaco decorations
- document operation send/apply flow

Remote edits are applied with echo suppression so edits received from the server
do not get sent back as new local edits.

## Editor UI

The editor page contains:

- snippet/sidebar tabs
- sharing panel
- version history panel
- toolbar with language and save controls
- Monaco editor surface
- stdin/run controls
- output/dashboard tabs
- execution result panel
- analytics dashboard panel
- editor status bar

The main page owns vertical scrolling. Result content expands naturally instead
of creating a separate nested scroll area.
