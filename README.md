# Klino Wine Palace

A responsive winery landing page with a built-in Node.js inquiry API. No package installation is required.

## Run locally

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000). Set the `PORT` environment variable to use a different port.

## Build check

```sh
npm run build
```

The app has no compilation step or external dependencies; this command checks the Node.js server and browser JavaScript syntax.

## Pages

- `/` — Home
- `/story` — Our story
- `/wines` — The wines
- `/visit` — Visit inquiry form

## Inquiry API

- `GET /api/health` returns the service status.
- `POST /api/inquiries` validates and stores visit inquiries in `data/inquiries.json`.

The inquiry endpoint accepts `name`, `email`, `date` (optional, `YYYY-MM-DD`), `guests` (1–12), `message` (optional), and the hidden anti-spam `website` field. The `data` directory is created when the first valid inquiry is submitted.

The JSON file store is suitable for local development and small demos; deploy with a database and appropriate retention/access controls before collecting real customer data.
