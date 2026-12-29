import type { NextRequest } from "next/server";
import { toPeople } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

export function GET(req: NextRequest) {
  return proxy(req, { path: "/users", roles: ["admin"], map: toPeople });
}
