# SkillSync API

FastAPI + SQLAlchemy, with Supabase Auth identity. PostgreSQL is supported in
production; SQLite is the local default. Passwords and signup/login are handled
by Supabase, not stored or hashed by this API.

## Install and run (Windows)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --require-hashes -r requirements.lock
Copy-Item .env.example .env
# Configure .env before running migrations or the server.
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Use Python 3.11/3.12. Set `DATABASE_URL`, `SUPABASE_URL`, and the public
`SUPABASE_PUBLISHABLE_KEY`. The Supabase project must match the frontend.
`SUPABASE_JWT_AUDIENCE` defaults to `authenticated`; the expected issuer defaults
to `<SUPABASE_URL>/auth/v1`. An optional `SUPABASE_JWT_ISSUER` supports custom
trusted issuer configuration. Never use a service-role/secret key in the browser.

ES256/RS256 tokens are signature-verified with the project's public JWKS and a
ten-minute maximum key-set cache. Legacy HS256 tokens are verified remotely by
Supabase Auth using the public API key. All accepted tokens require issuer,
audience, subject, and expiry. Verification outages return 503; rejected tokens
return a generic 401. The frontend retries a token refresh once without silently
signing users out on backend failures.

## Routes and ownership

`GET /health`, `GET /health/ready`, and `GET /growth/public/passport/{token}` are
public. Interactive docs are available in development by default. The passport route requires an unguessable, unexpired, non-revoked sharing
capability and returns only its selected snapshot. All other application API routes
require `Authorization: Bearer <Supabase access token>`, including stateless
skill-gap comparison. There is no `/auth/token`, local signup, or local login.

- `GET /auth/me`: verified identity
- `GET /dashboard/summary`: current user's summary
- `/workspaces`, `/resume`, `/learning`, `/career`, `/resume-studio`, `/product`:
  user-scoped career data
- `POST /analysis/skill-gap-analysis`: authenticated stateless comparison
- `/growth`: assessments, planning, job imports/matching, interviews, passports,
  private contacts, and reminder/calendar workflows. See `../CAREER_GROWTH.md`.

See the root README and `/docs` for the complete API contract. Data-access queries
must always filter by the verified user ID. User metadata is display-only, not an
authorization source. Configure strict production CORS origins and HTTPS.

### Beta acceptance examples

- In Resume Studio, submit a full edited version. Its content includes
  `basics` (name, email, phone, location and links), `headline`, `summary`,
  `skills` and `evidence` (id, text and requirement per bullet). An incomplete
  update returns 422 and leaves the saved version intact. Editing a version
  created from a local comparison retains its limited-analysis warning.
- Open a legacy incomplete version. The version list returns its recoverable
  fields and an `incomplete_draft` warning. DOCX download returns 409 until the
  user reviews and saves the draft. Reading the version preserves its stored data.
- Move a job from applied to interviewing to rejected. On the next
  `GET /product/analytics`, it counts once as an application that reached
  interviewing. Repeated stage changes on the same job do not increase the count.

## Container deployment

`Dockerfile` is the production entry point. It installs pinned dependencies,
runs `alembic upgrade head`, starts Uvicorn as a non-root user, and includes a
health check. Build it from the repository root:

```powershell
docker build -f backend/Dockerfile -t skillsync-api .
docker run --env-file ./backend/.env -p 8000:8000 skillsync-api
```

Production startup fails fast unless `DATABASE_URL` is PostgreSQL,
`SUPABASE_URL` is HTTPS, and `CORS_ORIGINS` contains exact HTTPS origins
without wildcards. API documentation is disabled by default in production; set
`ENABLE_API_DOCS=true` only when public docs are intentional. See
`../DEPLOYMENT.md` for the complete release order and checklist.

## Verify

```powershell
pytest -q
python -m compileall -q app
pip install pip-audit
python -m pip_audit -r requirements.lock
```

Authentication tests exercise real ES256/RS256 signatures, tampering, required
claims, wrong issuers/audiences, expiry, upstream failures, legacy remote
verification, and bearer requirements. No hosted account is created by tests.
Hosted redirect configuration, email delivery, JWT lifetime, and any exposed
Postgres tables' RLS still need deployment-specific verification.

For beta acceptance, configure a disposable PostgreSQL database for
`ANALYSIS_TEST_DATABASE_URL` and `SECURITY_TEST_DATABASE_URL` before running
pytest. The integration tests create databases, schemas and roles. Use a fresh
database for this purpose. Follow the [first beta deployment checklist](../qa/FIRST_BETA_DEPLOYMENT.md)
for hosted authentication, provider and two-account checks before inviting testers.
