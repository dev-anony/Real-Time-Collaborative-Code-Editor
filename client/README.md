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
