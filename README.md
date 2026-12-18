# CloudLedger

CloudLedger is a small full-stack MERN application that helps a team keep track of the cloud resources it pays for. Instead of a spreadsheet, resources (name, provider, service, monthly cost, status, region, owner) are stored in MongoDB, exposed through a validated Express API, and managed from a React dashboard with a live spend summary.

## Problem it solves

Cloud spend is usually spread across provider consoles and ad-hoc spreadsheets. CloudLedger gives one place to:

- record what resources exist and what they cost each month,
- mark resources as idle/planned so potential savings are visible,
- filter and search the inventory quickly,
- see a live roll-up of total spend and spend by provider.

## Features and workflows

**Frontend (React)**

- Add, edit and delete resources through a form with inline validation.
- Search by name, service or region (debounced) and filter by provider/status.
- Paginated, filterable resource table with status/provider badges and server-side sorting.
- Summary cards: total monthly spend, resource count, idle spend and top provider.
- Loading, empty, error and success states; responsive layout.

**Backend (Node.js + Express)**

- RESTful endpoints for CRUD, filtering, pagination, sorting and aggregation.
- Central validation with field-level error details (`{ field, message }`).
- Central error handler for 400/404/409/500, Mongoose `CastError` and `ValidationError`.
- MongoDB connection via Mongoose, with indexes and timestamps.

## Technologies used

| Layer | Technology |
| --- | --- |
| Database | MongoDB (Atlas, Docker or in-memory for tests) |
| API | Node.js, Express.js, Mongoose |
| Frontend | React.js, Vite, plain CSS |
| Testing | Vitest, Supertest, mongodb-memory-server |
| Tooling | npm, concurrently, Code0 VS Code extension |

## Application architecture

```
cloudledger/
├── client/                 React + Vite SPA
│   └── src/
│       ├── api/resources.js        fetch wrapper + endpoints
│       ├── components/             SummaryCards, FilterBar, ResourceTable, ResourceForm
│       ├── utils/                  formatting + shared form validation
│       └── App.jsx                 state, effects, orchestration
├── server/                 Express API
│   └── src/
│       ├── config/db.js            Mongoose connection
│       ├── models/resource.model.js  schema, enums, validation, timestamps
│       ├── validators/              framework-independent validation rules
│       ├── middlewares/             validation + error handling
│       ├── controllers/             request handling + aggregation
│       ├── routes/                  /api/resources routes
│       ├── app.js                   Express app
│       └── server.js                bootstrap + graceful shutdown
│   └── tests/                API integration tests (Vitest + Supertest)
├── docker-compose.yml      optional local MongoDB
└── .env.example            example environment file
```

**Data flow:** the React app calls `http://localhost:5000/api/...` (configurable with `VITE_API_URL`); Express validates input, the controller uses Mongoose to query MongoDB, and the response is rendered in the dashboard. The dashboard also requests the global summary after list and CRUD operations so the spend cards stay current.

### API endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/resources` | List with `search`, `provider`, `status`, `sort`, `page`, `limit` |
| GET | `/api/resources/summary` | Totals, counts and provider breakdown |
| GET | `/api/resources/:id` | Get one resource |
| POST | `/api/resources` | Create a resource |
| PUT | `/api/resources/:id` | Update a resource |
| DELETE | `/api/resources/:id` | Delete a resource |

Example payload:

```json
{
  "name": "Production API",
  "provider": "AWS",
  "service": "EC2",
  "monthlyCost": 120,
  "status": "active",
  "region": "us-east-1",
  "owner": "platform-team"
}
```

## Setup and installation

Prerequisites: Node.js 20.19+ and npm. For a persistent database you also need MongoDB — either a free MongoDB Atlas cluster, a local MongoDB instance, or Docker. Zero-config development mode uses an in-memory MongoDB instead.

```bash
git clone https://github.com/PurnaSaiKudumula/cloudledger.git
cd cloudledger
npm run install:all
```

For zero-config development, do not create `server/.env`; `npm run dev` will start a temporary in-memory MongoDB.

For a persistent database, create `server/.env` and set:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/cloudledger?retryWrites=true&w=majority
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

For a local database with Docker instead:

```bash
docker compose up -d
# then set MONGODB_URI=mongodb://localhost:27017/cloudledger
```

## Running the application

```bash
# Terminal 1 (API + React dev server together)
npm run dev

# Or separately:
npm run dev --prefix server
npm run dev --prefix client
```

`npm run dev` works with **zero configuration**: if `server/.env` has no `MONGODB_URI`, it starts a temporary in-memory MongoDB so you can demo the app immediately. Data is not persisted in this mode. The first run downloads a MongoDB binary (cached afterwards), so allow a minute before the API responds. To use a real database, set `MONGODB_URI` in `server/.env` (or run `npm run dev:real --prefix server`).

- Frontend: http://localhost:5173
- API: http://localhost:5000/api/health

Production build:

```bash
npm run build                   # outputs client/dist
npm start --prefix server       # serves the API; serve client/dist with any static host
```

The API does not serve `client/dist` itself; this keeps the Express app focused on API responses.

## Testing

```bash
npm test              # API integration tests (in-memory MongoDB)
npm test --prefix client  # form validation unit tests
npm run test:watch --prefix server
npm run smoke --prefix server # real server.js + in-memory MongoDB smoke test
```

The API suite covers health, create, validation, filtering, pagination, sorting, get/update/delete, invalid IDs, 404s and the summary aggregation. Tests use `mongodb-memory-server`, so no external database is required.

## Screenshots and demonstration

Screenshots captured from the running app:

1. [`docs/screenshots/dashboard.png`](docs/screenshots/dashboard.png) — populated summary cards and resource table.
2. [`docs/screenshots/add-resource.png`](docs/screenshots/add-resource.png) — add form with validation messages visible.
3. [`docs/screenshots/filters.png`](docs/screenshots/filters.png) — filtered table with provider = Azure, status = idle and search = staging.

A short demo script is provided in [`docs/DEMO.md`](docs/DEMO.md) with copy-paste API calls.

## AI development experience (Code0)

I used the **Code0 VS Code extension** (`frigga.code0`, v2.3.4) while developing CloudLedger to review my scope, check edge cases and speed up repetitive work. I treated its suggestions as drafts and verified each one by running the app and the tests. The five activities I recorded are:

| # | Task | How I used Code0 | What I verified myself | Result |
| --- | --- | --- | --- | --- |
| 1 | Project planning and feature breakdown | I asked Code0 to challenge the scope and list the core workflows and API surface | Compared each item with the brief and removed anything I could not demonstrate | Scoped CloudLedger to CRUD + validation + filtering + aggregation |
| 2 | Mongoose model and validation rules | I used Code0 to cross-check the schema, enums and shared validation helpers | Confirmed the rules match across model, validator and client, and tested invalid payloads with Supertest | Model enforces required fields, enums and numeric cost; field-level errors returned |
| 3 | Express controller and error middleware | I asked Code0 to review route order, `asyncHandler` and central error translation | Ran integration tests for invalid Object IDs, 404, malformed JSON and 413 | API errors return consistent JSON with the correct status codes |
| 4 | React form and API integration | I used Code0 to review form state, inline errors and the fetch wrapper | Submitted valid/invalid forms and confirmed server validation details are displayed | Form gives immediate feedback and survives API validation errors |
| 5 | Debugging and test expansion | I used the built-in `test-writer` and `bug-hunter` agents to find edge cases | Ran `npm test`, reviewed each assertion, and applied only the fixes I approved | 22 API tests and 3 client unit tests pass |

The full requests, checks and outcomes are in [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md). I can explain every part of the implementation, including the request flow, validation rules, error handling and summary aggregation.

## Known limitations

- No authentication or multi-user access; the dashboard is intended as a single-team internal tool.
- Currency is fixed to USD; no exchange-rate conversion.
- Pagination is offset-based; very large datasets would benefit from cursor pagination.
- Deletes are permanent (no soft delete/undo).
- The frontend assumes the API is on `localhost:5000` unless `VITE_API_URL` is set.
