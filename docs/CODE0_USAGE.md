# How I used Code0 during development

Extension: `frigga.code0` v2.3.4 in VS Code.

I used Code0 while building CloudLedger as a second pair of eyes: to challenge my scope, review edge cases and accelerate repetitive checks. I treated each suggestion as a draft, applied only what matched the API contract, and verified the result by running the app and the tests. The five activities below are the ones I recorded during development.

---

## 1. Planning the application

**Request I gave Code0**

> Read the task brief and propose a small MERN application that solves a practical problem. List the core workflows, the data model, the API endpoints, and what can be demoed in under two minutes. Keep it achievable in one day.

**What I checked myself**

- Every requirement in the brief mapped to a feature or a documented limitation.
- The workflow was finite: create, filter, edit, delete and view a spend summary.
- The chosen model could support provider-cost aggregation.

**Result**

I scoped CloudLedger to CRUD, validation, filtering, pagination and a summary view. I removed anything that could not be demonstrated quickly.

---

## 2. Mongoose model and validation rules

**Request I gave Code0**

> Implement `server/src/models/resource.model.js` and `server/src/validators/resource.validator.js` for the CloudLedger resource entity. Include required fields, enums, string length limits, a non-negative numeric cost, timestamps and a framework-independent validator that returns `{ field, message }` errors.

**What I checked myself**

- `PROVIDERS` and `STATUSES` match across the model, validator and React form.
- Invalid payloads return 400 with the expected field-level errors.
- Unknown fields and empty update bodies are rejected.
- Mongoose `minlength`/`min` mirror the custom validator so database writes cannot bypass the rules.

**Result**

The model enforces required fields, enums and a non-negative numeric cost. During the later review I also added strict validation of `provider`/`status` query filters and `page`/`limit` parameters, with tests for each case.

---

## 3. Express controllers and error handling

**Request I gave Code0**

> Review `server/src/controllers` and `server/src/middlewares/error.middleware.js`. Add consistent JSON responses, `asyncHandler` wrapping, 404 handling, Mongoose CastError/ValidationError translation and duplicate-key handling. Check that `/api/resources/summary` is registered before `/:id`.

**What I checked myself**

- `/api/resources/summary` is registered before `/:id`.
- Invalid Object IDs return 400, unknown IDs return 404, unknown routes return 404.
- Malformed JSON returns 400 and oversized bodies return 413.
- CRUD success responses include `{ success, data }` and omit `__v`.

**Result**

I removed `.lean()` from list/get/update/delete so the model's `toJSON` transform applies uniformly, added 413 translation, and verified error responses with integration tests.

---

## 4. React form and API integration

**Request I gave Code0**

> Implement `client/src/components/ResourceForm.jsx` and `client/src/api/resources.js`. The form should support create and edit, show inline validation, map API `errors[].field` values back onto inputs, and never lose entered values when the API rejects a request. Add loading and error handling in `App.jsx`.

**What I checked myself**

- Numeric input is converted to a number; an empty cost is rejected.
- Editing pre-fills all fields and sends `PUT`, not `POST`.
- Server validation details appear beside the correct inputs.
- Debounced search resets to page 1 and uses a cancellation flag to ignore stale responses.

**Result**

The form gives immediate feedback and survives API validation errors. From the review I also made the list and summary requests independent, clamped pagination after deleting the last row on a page, guarded against duplicate submissions, and used `role="alert"` for error notices.

---

## 5. Debugging and tests

**Requests I gave Code0**

> `@test-writer`: Write Vitest + Supertest integration tests for the resources API using mongodb-memory-server. Cover CRUD, validation, search/filter/pagination/sort, invalid and missing IDs, and the summary endpoint. Follow the existing repository style.

> `@bug-hunter`: `npm test` has a failing summary test. Find the root cause and propose the smallest fix without weakening the test.

**What I checked myself**

- I read each assertion and confirmed it tested behaviour I intended.
- I ran the full suite locally and did not weaken a test to hide a failure.
- Tests use `mongodb-memory-server`, so they do not need Atlas or a local MongoDB.
- I ran the client validation unit tests separately.

**Result**

The API suite has 22 passing tests and the client suite has 3. The smoke test against the real `server.js` and an in-memory MongoDB also passes. I captured the three screenshots from the running app.

---

## Fixes applied after the code review

I approved and applied eight fixes from the Code0 review:

1. Strict `provider` and `status` query validation.
2. Strict `page` and `limit` validation.
3. Consistent CRUD response shape without `__v`.
4. HTTP 413 translation for oversized bodies.
5. Independent list and summary loading, so a summary failure does not hide the table.
6. Page clamping after deleting the last row on a later page.
7. Duplicate-submission guard in the form.
8. `role="alert"` for error notices.

I deliberately left authentication, currency conversion, soft delete, cursor pagination and client-side sorting out of scope and documented them as limitations. The API includes a health endpoint and a basic name index.

---

## Why I can explain the implementation

I understand the full request path: React component → `resources.js` fetch wrapper → Express route → validation middleware → controller → Mongoose model → MongoDB. I can explain the validation rules on both client and server, the error translation in the central middleware, the aggregation used for the summary cards, and every fix listed above. The screenshots in `docs/screenshots/` were taken from the app I ran locally.
