import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { AREAS } from "@/lib/roles";

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};

const VALID_ID = /^[\w.:-]{1,128}$/;

export async function middleware(req: NextRequest) {
  const incoming = req.headers.get("x-correlation-id");
  const correlationId = incoming && VALID_ID.test(incoming) ? incoming : crypto.randomUUID();
  const log = logger.child({ correlationId });
  const { pathname } = req.nextUrl;
  log.info({ method: req.method, path: pathname }, "request received");

  const respond = (res: NextResponse) => {
    res.headers.set("x-correlation-id", correlationId);
    return res;
  };

  const area = AREAS.find(({ path }) => path.test(pathname));
  if (area) {
    const session = await getToken({ req });
    if (!session) {
      log.warn({ path: pathname }, "redirected to login");
      const login = new URL("/login", req.url);
      login.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
      return respond(NextResponse.redirect(login));
    }
    if (!area.roles.includes(session.role)) {
      log.warn({ path: pathname, role: session.role }, "blocked: wrong role");
      return respond(NextResponse.redirect(new URL("/forbidden", req.url)));
    }
  }

  const headers = new Headers(req.headers);
  headers.set("x-correlation-id", correlationId);
  return respond(NextResponse.next({ request: { headers } }));
}
