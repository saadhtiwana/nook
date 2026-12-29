# Nook

Campus study room booking. Next.js frontend for the Campus Resource Booking Service. CSC337 lab final, variant 2 (study rooms and bookings).

Malik Saad Hayat, FA23-BCS-046

The repository has two parts: the Next.js frontend in the root, and the API it talks to in `backend/`.

## Run it

```bash
npm install
npm install --prefix backend
cp .env.example .env.local   # then set NEXTAUTH_SECRET
npm run api                  # the API on port 4100, in its own terminal
npm run dev
```

Without `DATABASE_URL` the API runs on Postgres in memory (PGlite) and starts empty each time.

## Roles

| Role | Test account | Can do |
| --- | --- | --- |
| Student | `student1` / `pass1234` | Book a room (a teacher confirms it) and cancel their own bookings |
| Teacher (`staff` in the API) | `staff1` / `pass1234` | Book without waiting, and confirm, complete or cancel any booking |
| Admin | `admin` / `admin123` | Everything a teacher can, plus add, edit, close and delete rooms, and change anyone's role |

New accounts can be made on `/signup` and are always students. These passwords are public, so they suit a demo only.

## Deploy

1. API on Render: New, Blueprint, choose this repository. `render.yaml` creates the web service and its Postgres database.
2. Frontend on Vercel: set `API_BASE_URL` (the Render address), `NEXTAUTH_URL` and `NEXTAUTH_SECRET` in the project settings.

## Checks

| Command | What it does |
| --- | --- |
| `npm test` | Component and unit tests (Jest, React Testing Library) |
| `npm run test:e2e` | Browser tests (Playwright with installed Chrome) against a production build and the API |
| `npm run test:api` | API tests, including many bookings arriving for one slot at once |
| `npm run lint`, `npm run typecheck` | Static checks |

## How it fits together

- The browser calls only this app's route handlers. They add the access token and forward the request to the API
  (`lib/proxy.ts`). The token is never sent to page code.
- `lib/normalize.ts` is the one place that knows the API's field names.
- `middleware.ts` sets `x-correlation-id`, logs each request, and protects `/dashboard`, `/staff` and `/admin`. The
  staff and admin pages and their route handlers check the role again, and the API reads it from the database each time.
- `GET /api/health` returns 200 when the API answers and 503 when it does not.

Rendering choices are in [DECISIONS.md](DECISIONS.md). Test output, logs and screenshots are in `evidence/`. They were
captured locally.

## API

Everything is under `/api/v1`. It follows the endpoint table in the exam, plus these additions:

- `POST /auth/register` and `GET /health`
- `GET /bookings` for teachers and admins, and `DELETE /bookings/:id` to cancel
- `POST /resources`, `PATCH /resources/:id` and `DELETE /resources/:id` for admins
- `GET /users` and `PATCH /users/:id/role` for admins

A Postgres exclusion constraint stops two bookings of one room from
overlapping, even when they arrive at the same moment.
