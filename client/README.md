# Client

React frontend for the collaborative code editor.

## Structure

```text
src/
|-- config/      Client environment configuration
|-- lib/         Shared browser utilities
|-- pages/       Route-level components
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
