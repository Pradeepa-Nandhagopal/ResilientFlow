# ResilientFlow

ResilientFlow is a local full-stack demonstration of microservice resilience patterns and operational monitoring. It combines a simulated inventory service with an Opossum circuit breaker, a process-local bulkhead, MongoDB-backed request history, and a React dashboard that polls live analytics.

## Problem Statement

Applications that depend on services such as inventory systems can become unstable when the dependency slows down or fails. ResilientFlow demonstrates how to limit concurrent load, stop repeatedly failing calls, allow time for recovery, record outcomes, and present operational state to an operator.

The application does not replace a real inventory system. It uses an in-memory simulated inventory response and an in-memory failure switch so the circuit, bulkhead, history, and dashboard behaviors can be exercised locally.

## Key Features

- **Circuit breaker:** Uses Opossum to open after repeated failures, block further calls, transition to half-open after a reset interval, and return to closed after recovery.
- **Bulkhead:** Limits inventory execution to five concurrent calls and queues additional calls for up to five seconds.
- **Failure simulation:** Enables or disables a simulated inventory-service failure through dashboard controls or API calls.
- **Request history:** Stores executed inventory requests in MongoDB, including status, status code, response time, circuit state, and error message.
- **Analytics dashboard:** Displays request statistics, success and failure rates, response-time trends, failure trends, circuit-breaker status, bulkhead monitoring, incident analysis, and service reliability metrics.
- **Live refresh:** The React dashboard refreshes analytics and history every five seconds and also provides a manual refresh action.
- **API input validation:** Rejects unsupported query parameters and non-empty request bodies for routes that do not accept input, with consistent JSON 400 responses through centralized error handling.

## Technology Stack

### Frontend

- React 19
- Vite
- Axios
- Recharts
- Lucide React

### Backend

- Node.js
- Express 5
- MongoDB
- Mongoose
- Opossum
- Node.js test runner

## System Architecture

```mermaid
flowchart LR
    U[Browser] --> R[React 19 Dashboard]
    R -->|Axios every 5 seconds| API[Express API]

    API --> CR[Route modules]
    CR --> CC[Circuit controller]
    CR --> HC[History controller]
    CR --> AC[Analytics controller]

    CC --> BH[Bulkhead\n5 concurrent calls\n5-second queue wait]
    BH --> CB[Opossum circuit breaker]
    CB --> INV[Simulated inventory service]

    CC --> DB[(MongoDB\nRequest collection)]
    HC --> DB
    AC --> DB
```

The circuit execution path is `/api/circuit/execute` -> bulkhead -> Opossum breaker -> simulated inventory service. Successful and failed execution attempts are written to MongoDB. Circuit and bulkhead state are process-local; MongoDB history is persistent.

## Backend API

The API base URL is `http://localhost:5000/api` when using the repository environment examples.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Return a server welcome/status response. This route is outside `/api`. |
| `GET` | `/api/circuit/execute` | Run an inventory request through the bulkhead and circuit breaker. |
| `GET` | `/api/circuit/status` | Return circuit state, Opossum statistics, and bulkhead statistics. |
| `POST` | `/api/circuit/failure/on` | Enable simulated inventory failure. |
| `POST` | `/api/circuit/failure/off` | Disable simulated inventory failure. |
| `PUT` | `/api/circuit/simulation` | Update failure simulation settings. |
| `GET` | `/api/history` | Return up to the most recent 100 persisted request records. |
| `GET` | `/api/analytics` | Return totals, success rate, average response time, circuit state, failure mode, and bulkhead statistics. |

Unknown routes return HTTP 404 with a JSON `success: false` response. Malformed JSON returns HTTP 400 with `{"success":false,"message":"Malformed JSON payload"}`. Unexpected server and database errors return HTTP 500 with a generic JSON message and do not expose database details or stack traces.

Inventory failures are intentionally saved as `FAILED` records and return HTTP 503 with a fallback message.

## Prerequisites

### Windows

Install or have available:

- Node.js with npm
- MongoDB Community Server or an accessible MongoDB instance
- A terminal such as PowerShell or Command Prompt
- Git, if cloning the repository

The server uses:

- Express and Mongoose
- MongoDB at the URI in `server/.env`
- Port `5000` by default

The client uses:

- Vite
- `VITE_API_URL`, defaulting to `http://localhost:5000/api` in the source

## Windows Setup

From a Command Prompt or PowerShell:

```powershell
git clone <repository-url>
cd ResilientFlow
```

Start MongoDB by using your MongoDB installation or service configuration, and confirm that `127.0.0.1:27017` is reachable.

### Configure the Server

```powershell
cd server
copy .env.example .env
npm install
```

The existing `server/.env.example` contains:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/resilientflow
NODE_ENV=development
```

Change `MONGODB_URI` if MongoDB is hosted elsewhere.

### Configure the Client

In another terminal:

```powershell
cd client
copy .env.example .env
npm install
```

The existing `client/.env.example` contains:

```env
VITE_API_URL=http://localhost:5000/api
```

The Vite client also falls back to this URL when `VITE_API_URL` is not set.

## Run the Application

Run the backend:

```powershell
cd server
npm start
```

For automatic server restarts during development:

```powershell
cd server
npm run dev
```

Run the frontend in a separate terminal:

```powershell
cd client
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

To stop either process, press `Ctrl+C` in its terminal.

## Frontend Commands

From `client/`:

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

## Backend Commands

From `server/`:

```powershell
npm start
npm run dev
npm test
```

Run a specific test file:

```powershell
node --test tests/circuitBreaker.test.js
node --test tests/bulkhead.test.js
node --test tests/errorHandler.test.js
node --test tests/requestValidation.test.js
```

## Testing

The backend tests use `node:test`. The suite includes Opossum behavior, bulkhead concurrency, malformed JSON, generic application errors, database-like error redaction, exposed/non-exposed 4xx error responses, unsupported query parameters, and unsupported request bodies.

Run the complete server suite:

```powershell
cd server
npm test
```

Verified server-suite result:

- 24 tests passed
- 0 tests failed
- Includes circuit-breaker, bulkhead concurrency, simulation configuration, error-handling, and API input-validation tests.
The existing repository instructions also document this focused test-name command:

```powershell
npm test -- --test-name-pattern="Bulkhead should allow requests within concurrency limit"
```

## Screenshots

> Replace the placeholders below with repository-owned screenshots after running the application.

### Dashboard Overview

<!-- Screenshot placeholder:
Add an image here showing the dashboard's analytics cards and successful-versus-failed bar chart.
-->

**Screenshot placeholder:** `dashboard-overview.png`

### Circuit Breaker View

<!-- Screenshot placeholder:
Add an image here showing the circuit state, failure controls, and recent request history.
-->

**Screenshot placeholder:** `circuit-breaker-view.png`

### Bulkhead View

<!-- Screenshot placeholder:
Add an image here showing active, waiting, peak, and maximum concurrency values.
-->

**Screenshot placeholder:** `bulkhead-view.png`

### Request History

<!-- Screenshot placeholder:
Add an image here showing persisted request records and their status/circuit-state details.
-->

**Screenshot placeholder:** `request-history.png`

## AI Development Experience – Code0

This project and its documentation received AI-assisted development support through Code0. The following entries are based on completed task records in [`.code0/tasks/`](./.code0/tasks/).

### 1. Centralized Express Error Handling

- **Task:** Implement reusable Express error handling for malformed JSON and application/database errors while preserving existing API responses.
- **Code0 contribution:** Added reusable error middleware, connected it to the application, prevented database details from being exposed, and added focused error-handler tests.
- **Verification:** Ran the complete backend suite: 24 passed, 0 failed.
- **Outcome:** More consistent API errors without exposing internal database details.
- **Task evidence:** [`6b217f2164032c35505429c9.md`](./.code0/tasks/6b217f2164032c35505429c9.md)

### 2. Backend API Input Validation

- **Task:** Review and improve backend API input validation.
- **Code0 contribution:** Added route validation for unsupported query parameters and request bodies, with tests for validation and simulation configuration.
- **Verification:** The suite includes seven API input-validation tests; the complete backend suite passed 24 tests.
- **Outcome:** Invalid or unsupported route inputs are rejected consistently.
- **Task evidence:** [`6b218b41cefa7ecc4367eb85.md`](./.code0/tasks/6b218b41cefa7ecc4367eb85.md)

### 3. Verified Root README

- **Task:** Create a professional root README using verified repository features, commands, routes, tests, and UI components.
- **Code0 contribution:** Created this README as a repository-level guide based on the project implementation and package manifests.
- **Outcome:** A centralized guide to the project's setup, features, routes, and tests.
- **Task evidence:** [`6b218420a25f3964b64b0df7.md`](./.code0/tasks/6b218420a25f3964b64b0df7.md)

No application behavior was intentionally replaced outside the centralized error-handling implementation described here.

## Limitations

- Circuit-breaker state and bulkhead counters are held in the Node.js process, so they reset on server restart and can differ across multiple server instances.
- The inventory dependency is simulated in memory; this project does not call an external inventory API.
- Failure simulation is not persisted and is not protected by authentication or authorization.
- MongoDB is the source of persisted history, but request-history saves currently log and absorb persistence failures rather than surfacing an explicit durability status.
- The history endpoint returns a fixed maximum of 100 records and does not implement pagination.
- The application has no authentication, authorization, HTTPS configuration, rate limiting, or secret-management layer.
- Startup and database configuration handling can exit the process internally and does not implement graceful HTTP/MongoDB/Opossum shutdown.

## Future Improvements

- Add authentication and restrict the failure-simulation endpoints to authorized development or administrative environments.
- Share resilience state through a distributed coordination layer or document and enforce a single-instance deployment model.
- Replace the in-memory inventory simulation with a configurable external service.
- Add pagination and filtering for request history and analytics.
- Add Mongoose indexes and validation for response time and HTTP method fields.
- Add integration tests for controllers, MongoDB, startup, and unknown-route behavior.
- Add a frontend build/lint verification record and environment-specific CORS configuration.
- Add graceful shutdown and health/readiness endpoints.

## Application Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Circuit Breaker - Open State
![Circuit Breaker Open](screenshots/circuit-breaker-open.png)

### Circuit Breaker - Half Open State
![Half Open](screenshots/half-open.png)

### Bulkhead
![Bulkhead](screenshots/bulkhead.png)

### Health Monitoring
![Health Monitoring](screenshots/health-monitoring.png)

### Live Request Log
![Live Request Log](screenshots/live-request-log.png)

### Failure Simulation
![Simulation Results](screenshots/simulation-results.png)
