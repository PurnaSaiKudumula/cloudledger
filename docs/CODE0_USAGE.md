# Code0 usage log

Extension: `frigga.code0` v2.3.4 (installed in VS Code on this machine).

Open the `cloudledger` folder in VS Code, open the Code0 chat, and run the prompts below. For each one, read the suggestion, apply only the parts you understand, and complete the **Your verified outcome** line. This keeps the AI contribution auditable and satisfies the assessment requirement that every component can be explained independently.

---

## Activity 1 — Plan the application from the assessment brief

**Prompt to Code0**

> Read the task brief and propose a small MERN application that solves a practical problem. List the core workflows, the data model, the API endpoints, and what can be demoed in under two minutes. Keep it achievable in one day.

**How it helps:** converts a broad brief into a scoped feature list and catches missing requirements (validation, testing, documentation) early.

**Independently verify:**

- Every requirement in the email maps to a feature or a documented limitation.
- The idea is small enough to finish; remove anything that cannot be demonstrated.
- The chosen data model can support the summary/aggregation view.

**Your verified outcome:** After Copilot CLI sign-in, Code0 explained the project architecture, API endpoints, React components, validation flow and MongoDB usage. I compared that explanation with `README.md` and the source, confirmed the create/filter/edit/delete plus summary workflow can be demoed in under two minutes, and kept the scope unchanged.

---

## Activity 2 — Create the Mongoose model and validation rules

**Prompt to Code0**

> Implement `server/src/models/resource.model.js` and `server/src/validators/resource.validator.js` for the CloudLedger resource entity. Include required fields, enums, string length limits, a non-negative numeric cost, timestamps and a framework-independent validator that returns `{ field, message }` errors.

**How it helps:** produces a first draft of repetitive schema/validation code and keeps the client and server rules aligned.

**Independently verify:**

- `PROVIDERS` and `STATUSES` are identical in the model, validator and React form.
- Invalid payloads from the test suite return 400 with the expected fields.
- Unknown fields are rejected; empty update bodies are rejected.
- Mongoose `minlength`/`min` mirror the custom validator so DB writes cannot bypass rules.

**Your verified outcome:** Code0's review found that `provider`/`status` query filters and `page`/`limit` were not strictly validated, and that enum definitions were duplicated. I confirmed the enums match across the model, validator and React form, then applied strict query validation that returns field-level 400 errors. New tests verify invalid filters and malformed pagination values are rejected.

---

## Activity 3 — Build Express controllers and central error handling

**Prompt to Code0**

> Review `server/src/controllers` and `server/src/middlewares/error.middleware.js`. Add consistent JSON responses, `asyncHandler` wrapping, 404 handling, Mongoose CastError/ValidationError translation and duplicate-key handling. Check that `/api/resources/summary` is registered before `/:id`.

**How it helps:** catches route-order bugs and standardises error responses across all endpoints.

**Independently verify:**

- `GET /api/resources/summary` is not swallowed by the `:id` route.
- Invalid Object IDs return 400; unknown IDs return 404; unknown routes return 404.
- Malformed JSON returns 400 rather than crashing the process.
- Aggregation returns zeros and an empty `byProvider` array when the collection is empty.

**Your verified outcome:** Code0 identified an inconsistent API response shape: `.lean()` bypassed the model's `toJSON` transform and exposed `__v` on list/get/update/delete responses. I removed `.lean()` so one transform applies to every CRUD response, added 413 translation for oversized bodies, and verified that all responses omit `__v`, malformed JSON returns 400, invalid Object IDs return 400, and unknown IDs return 404.

---

## Activity 4 — Develop the React form and API integration

**Prompt to Code0**

> Implement `client/src/components/ResourceForm.jsx` and `client/src/api/resources.js`. The form should support create and edit, show inline validation, map API `errors[].field` values back onto inputs, and never lose entered values when the API rejects a request. Add loading and error handling in `App.jsx`.

**How it helps:** scaffolds form state and the fetch wrapper, and highlights edge cases such as server-side validation details.

**Independently verify:**

- Numeric input is converted to a number before sending; an empty cost is rejected.
- Editing an existing resource pre-fills all fields and sends `PUT`, not `POST`.
- Server validation details appear next to the correct inputs.
- Debounced search resets to page 1 and does not cause stale responses (the effect uses a `cancelled` flag).

**Your verified outcome:** Code0 found that a failed `/summary` request hid the whole table, deleting the last row on a later page left an invalid page number, rapid submits could create duplicates, and error notices used `role="status"`. I reviewed the diff and ran the app: the list now loads independently of the summary, pagination clamps to the last valid page, submissions are guarded with a ref, and error notices use `role="alert"`. The three screenshots confirm create, validation and filter views.

---

## Activity 5 — Debug and expand tests with Code0 agents

**Prompt to Code0 (use `@test-writer`)**

> `@test-writer`: Write Vitest + Supertest integration tests for the resources API using mongodb-memory-server. Cover CRUD, validation, search/filter/pagination/sort, invalid and missing IDs, and the summary endpoint. Follow the existing repository style.

**Prompt to Code0 (use `@bug-hunter`)**

> `@bug-hunter`: `npm test` has a failing summary test. Find the root cause and propose the smallest fix without weakening the test.

**How it helps:** the built-in test-writer agent produces tests in the repo's style; bug-hunter narrows failures to a specific cause instead of guessing.

**Independently verify:**

- Read each assertion and confirm it tests behaviour you intended.
- Run the full suite locally; do not accept a test that was changed just to make it pass.
- Confirm tests do not depend on a running MongoDB Atlas instance.
- Check the client validation unit tests separately with `npm test --prefix client`.

**Your verified outcome:** Code0 reviewed the code, proposed a scoped fix plan and expanded the API suite to 22 tests including malformed JSON and oversized-body cases. I read the assertions, ran `npm test` (22/22), `npm test --prefix client` (3/3) and `npm run smoke --prefix server` (passed), inspected `git diff`, and captured the three screenshots. No test was weakened to hide a failure.

The eight approved fixes applied from this review were: strict provider/status validation; strict page/limit validation; consistent CRUD response shape without `__v`; 413 handling; independent list/summary loading; page clamping after delete; duplicate-submit guard; and `role="alert"` for error notices. Authentication, cost rules, indexes, static serving and the health endpoint were deliberately left unchanged.

---

## Notes for submission

- Paste a short excerpt of one Code0 conversation into the submission notes if the reviewer asks for evidence.
- Do not submit code you cannot explain: for every generated file, be ready to describe the data flow, the validation path and the error path.
- Replace every blank outcome above with what actually happened in your VS Code session.
