# ResilientFlow repository instructions

## Project layout

- `client/` is an independent React 19 + Vite application. It is a single-page dashboard implemented primarily in `client/src/App.jsx`, with styles in `App.css` and `index.css`.
- `server/` is an independent Express 5 + MongoDB application. Start and entry wiring are in `server/server.js`; route modules, controllers, Mongoose models, and resilience services are kept separate.
- The Java folder at `/src` is not used by the application and is excluded by the root `.gitignore`.

## Setup and commands

Run commands from the relevant subdirectory; this repository is not an npm workspace.

Client:

```powershell
cd client
npm install
npm run dev
npm run build
npm run lint
npm run preview
```

The client API base is `VITE_API_URL`, defaulting to `http://localhost:5000/api`. Start with `client/.env.example`.

Server:

```powershell
cd server
npm install
copy .env.example .env
npm run dev
npm start
npm test
```

The server requires MongoDB and uses `MONGODB_URI` from `server/.env`; the example points to local MongoDB. `npm run dev` uses Nodemon, while `npm start` runs `server/server.js`.

Run one server test file:

```powershell
cd server
node --test tests/circuitBreaker.test.js
node --test tests/bulkhead.test.js
```

Run one server test by name:

```powershell
cd server
npm test -- --test-name-pattern="Bulkhead should allow requests within concurrency limit"
```

The server has no lint script. The client currently has lint violations in `src/App.jsx` (unused `err` variables and a React hooks `set-state-in-effect` rule); preserve or resolve these when touching that file.

## Architecture and request flow

- `server/server.js` loads environment variables, connects to MongoDB, registers JSON/CORS middleware, mounts `/api/circuit`, `/api/history`, and `/api/analytics`, and starts on `PORT` (default `5000`).
- Circuit routes enter `server/controllers/circuitController.js`. Executed inventory requests pass through the bulkhead service first and then the Opossum circuit breaker.
- `server/services/bulkhead.js` owns process-local concurrency accounting: five active calls and a five-second queue wait limit. It exposes `execute()` and `getStats()`.
- `server/services/circuitBreaker.js` owns a simulated inventory service and a singleton Opossum breaker with timeout, failure threshold, reset timeout, and rolling statistics configuration.
- `executeRequest` records both successful and failed attempts in the `Request` Mongoose model before returning a response. The MongoDB collection is therefore the source of dashboard history and analytics.
- `analyticsController` computes totals and average response time by querying MongoDB and combines those values with live circuit and bulkhead state.
- The dashboard polls analytics and history every five seconds and uses `VITE_API_URL` for all API calls.

## Key conventions

- Express CommonJS modules use `require`/`module.exports`; the client ES modules use `import`/`export`.
- Keep API route definitions thin: route files map HTTP methods and paths to named controller functions. Controllers coordinate services and models.
- Resilience state is process-local: bulkhead counters and the singleton Opossum breaker reset whenever the server process restarts. MongoDB request history persists separately.
- Circuit state must be derived consistently from the breaker flags: `breaker.opened` is `OPEN`, `breaker.halfOpen` is `HALF-OPEN`, otherwise `CLOSED`.
- Failure simulation is an in-memory switch on the singleton circuit-breaker module. It is intentionally toggled by `/api/circuit/failure/on` and `/api/circuit/failure/off`, not persisted in MongoDB.
- Failed inventory requests intentionally return HTTP 503 and are still saved with `status: "FAILED"` and the circuit state active at the end of the request.
- `Request` records use uppercase `SUCCESS`/`FAILED` and the `CLOSED`/`OPEN`/`HALF-OPEN` circuit-state values. Match these enums in new history-producing code.
- The client uses one `App.jsx` component plus local page/helper components; it does not use a router or a separate state/store library.
