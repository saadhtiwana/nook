import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";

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

  const isStaffArea = /^\/staff(\/|$)/.test(pathname);
  if (isStaffArea || /^\/dashboard(\/|$)/.test(pathname)) {
    const session = await getToken({ req });
    if (!session) {
      log.warn({ path: pathname }, "redirected to login");
      const login = new URL("/login", req.url);
      login.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
      return respond(NextResponse.redirect(login));
    }
    if (isStaffArea && session.role !== "staff") {
      log.warn({ path: pathname, role: session.role }, "blocked: staff only");
      return respond(NextResponse.redirect(new URL("/forbidden", req.url)));
    }
  }

  const headers = new Headers(req.headers);
  headers.set("x-correlation-id", correlationId);
  return respond(NextResponse.next({ request: { headers } }));
}
