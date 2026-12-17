# Demonstration script

Use this to record a short demo or to verify the app manually after `npm run dev`.

## UI walkthrough

1. Open http://localhost:5173. Confirm the four summary cards render (all zero on a fresh database).
2. Click **+ Add resource**. Submit an empty form to show inline validation.
3. Fill in:
   - Name: `Production API`
   - Provider: `AWS`
   - Service: `EC2`
   - Monthly cost: `120`
   - Status: `active`
   - Region: `us-east-1`
   - Owner: `platform-team`
4. Click **Add resource**. The table row and summary totals update.
5. Add `Staging DB` / `Azure` / `PostgreSQL` / `45` / `idle`. Note that idle spend becomes $45.
6. Filter provider = `Azure` and status = `idle`; search for `staging`.
7. Click **Edit** on Staging DB, change the monthly cost to `30`, save and watch totals update.
8. Click **Delete** and confirm. Summary returns to the AWS-only totals.

## API walkthrough (curl)

```bash
# Health
curl http://localhost:5000/api/health

# Create
curl -X POST http://localhost:5000/api/resources \
  -H "Content-Type: application/json" \
  -d '{"name":"Production API","provider":"AWS","service":"EC2","monthlyCost":120,"status":"active","region":"us-east-1","owner":"platform-team"}'

# Validation error (expect 400)
curl -X POST http://localhost:5000/api/resources \
  -H "Content-Type: application/json" \
  -d '{"name":"x","provider":"Oracle","monthlyCost":-5}'

# Filter and paginate
curl "http://localhost:5000/api/resources?provider=AWS&status=active&page=1&limit=5&sort=-monthlyCost"

# Summary
curl http://localhost:5000/api/resources/summary
```

## Screenshots to capture

Save images into `docs/screenshots/`:

- `dashboard.png` — populated table and summary cards
- `add-resource.png` — form with validation messages
- `filters.png` — filtered view
