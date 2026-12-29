# Nook

Book a campus study room in a minute. Students pick a room and a time, staff confirm it, and no room is ever booked twice for the same slot.

**[Open the live site](https://nook-campus.vercel.app)**

![The Nook landing page](evidence/screenshots/desktop-01-home.png)

## What it does

- **Find a room.** Search by name or building, and see seats and availability.
- **Book it.** The booking shows in your list straight away. If the slot is taken, it is removed again and the reason appears by the form.
- **Keep track.** See what is coming up, add it to your calendar, or cancel it.
- **Run it.** Staff confirm, complete and cancel bookings. Admins manage rooms and people.

| Booking a room | Staff view |
| --- | --- |
| ![The booking form beside a list of bookings](evidence/screenshots/desktop-08-booked.png) | ![Bookings grouped by day, with buttons to complete or cancel](evidence/screenshots/desktop-10-staff.png) |

## Try it

| Role | Username | Password | Can do |
| --- | --- | --- | --- |
| Student | `student1` | `pass1234` | Book rooms and cancel their own bookings |
| Teacher (`staff` in the API) | `staff1` | `pass1234` | Confirm, complete or cancel any booking |
| Admin | `admin` | `admin123` | Add, edit, close and delete rooms, and change roles |

You can also sign up. New accounts are always students.

The API runs on a free server that sleeps when nobody uses it, so the first visit can take up to a minute.

> [!WARNING]
> These passwords are public and only suit a demo. The API creates these accounts when it starts, so change them in
> `backend/server.mjs` before you run your own copy for real people.

## Built with

| Part | Tools |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Data and login | TanStack Query, NextAuth |
| API | Node.js HTTP server, PostgreSQL |
| Tests | Jest, React Testing Library, Playwright, Node test runner |
| Logs | pino, with one correlation ID per request |
| Hosting | Vercel (frontend), Render (API and database) |

## Run it on your computer

You need Node.js 24.2 or newer. You do not need a database: without `DATABASE_URL`, the API uses Postgres in memory and starts empty each time.

```bash
git clone https://github.com/saadhtiwana/nook.git
cd nook
npm install
npm install --prefix backend
cp .env.example .env.local
```

Set `NEXTAUTH_SECRET` in `.env.local` to the output of `openssl rand -base64 32`. Then start the API and the site, each in its own terminal:

```bash
npm run api
```

```bash
npm run dev
```

Open http://localhost:3000.

## How it works

```mermaid
flowchart LR
  B[Browser] --> N[Next.js on Vercel]
  N -->|access token added here| A[API on Render]
  A --> D[(PostgreSQL)]
```

- **The access token stays on the server.** The browser calls this app's route handlers, and `lib/proxy.ts` adds the token before calling the API.
- **Roles are checked more than once.** `middleware.ts` guards the pages, the staff and admin pages and the route handlers check again, and the API reads the role from the database on every request.
- **The database prevents double bookings.** A Postgres exclusion constraint refuses overlapping times, even when two requests arrive together.
- **Every request can be traced.** `middleware.ts` reads or creates an `x-correlation-id`, returns it, and puts it on the log lines.

[DECISIONS.md](DECISIONS.md) explains how each page is rendered and why.

<details>
<summary>API endpoints</summary>

Everything is under `/api/v1`.

| Method | Path | Who |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Anyone |
| GET | `/resources`, `/resources/:id` | Anyone |
| POST | `/resources` | Admin |
| PATCH, DELETE | `/resources/:id` | Admin |
| GET | `/bookings/mine` | Student |
| POST | `/bookings` | Student |
| GET | `/bookings` | Staff |
| PATCH | `/bookings/:id/status` | Staff |
| DELETE | `/bookings/:id` | Student (own), staff |
| GET | `/users` | Admin |
| PATCH | `/users/:id/role` | Admin |
| GET | `/health` | Anyone |

</details>

## Tests

| Command | What it checks |
| --- | --- |
| `npm test` | Components and helpers |
| `npm run test:e2e` | The whole app in Chrome, against a production build |
| `npm run test:api` | The API, including many bookings for one slot at once |
| `npm run lint`, `npm run typecheck` | Code style and types |

## Deploy your own

1. **API:** on Render, choose New, then Blueprint, and pick your copy of this repository. `render.yaml` creates the server and its database.
2. **Frontend:** import the repository on Vercel, then set `API_BASE_URL` (your Render address), `NEXTAUTH_URL` (your site address) and `NEXTAUTH_SECRET`.

## Contributing

Issues and pull requests are welcome. Please run the commands under Tests before you open one.

## Licence

[MIT](LICENSE)

Made by Malik Saad Hayat, FA23-BCS-046, as the lab final for CSC337 Advanced Web Technologies. Test output, logs and more screenshots are in [`evidence/`](evidence), and the report is in [`submission/`](submission).
