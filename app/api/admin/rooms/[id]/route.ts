import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { toApiRoom, toRoom } from "@/lib/normalize";
import { proxy } from "@/lib/proxy";

type Context = { params: Promise<{ id: string }> };

/** The room page is cached for a minute, so a change has to clear it. */
async function change(req: NextRequest, id: string, options: Pick<Parameters<typeof proxy>[1], "method" | "body" | "map">) {
  const res = await proxy(req, { path: `/resources/${encodeURIComponent(id)}`, roles: ["admin"], ...options });
  if (res.ok) revalidatePath(`/resources/${id}`);
  return res;
}

export async function PATCH(req: NextRequest, { params }: Context) {
  const input: unknown = await req.json().catch(() => null);
  return change(req, (await params).id, { method: "PATCH", body: toApiRoom(input), map: toRoom });
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const { id } = await params;
  return change(req, id, { method: "DELETE", map: () => ({ id }) });
}
