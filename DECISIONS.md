# Rendering decisions

| Page | Strategy | Reason |
| --- | --- | --- |
| `/` | SSG (`dynamic = "force-static"`) | The text is the same for everyone and changes only on deploy, so it is built once and served from the CDN. |
| `/resources` | SSR (`dynamic = "force-dynamic"`, `cache: "no-store"`) | The result depends on `q` and `page`, and availability must be current, so each request asks the API. The page is sent at once and the room list streams in through `Suspense`. |
| `/resources/[id]` | ISR (`revalidate = 60`) | Room details rarely change and many people open the same room. The page is cached and refreshed at most once a minute, or straight away when an admin changes the room. An unknown id calls `notFound()` and shows `app/not-found.tsx`. |
| `/dashboard` | Client Component with TanStack Query, inside a static shell | The bookings are private and interactive. The browser needs the query cache for loading and error states, optimistic adds and rollback. |
| `/staff` | SSR (`dynamic = "force-dynamic"`) | The role is read from the session on the server on every request, in addition to the middleware check, so the page is never cached. The booking list inside it is a Client Component. |
| `/admin` | SSR (`dynamic = "force-dynamic"`) | Same as `/staff`, for admins only. The room and people lists inside it are Client Components, because they are edited in place. |
| `/login`, `/signup` | SSR with a Client Component form | The server reads `callbackUrl` from the address on each request. The form calls `signIn` and shows errors without a page reload. |
| `/forbidden` | SSG (`dynamic = "force-static"`) | A fixed message for logged-in users whose role cannot open a page. |

Every other component is a Server Component by default. The navigation bar is a Client Component because it reads the
session. Reading the session in the root layout on the server would make every page dynamic and rule out SSG and ISR.
