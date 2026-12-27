import { createHash, timingSafeEqual } from "node:crypto";
import { adminReady, createAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
const sha = (s: string) => createHash("sha256").update(s).digest();

/** aicandoall reads totals here (students, sales, results per campaign). Read-only, no personal data. */
export async function GET(req: Request) {
  const key = process.env.MARKETING_CONNECT_KEY;
  if (!key || key.length < 24 || !adminReady()) return Response.json({ error: "not set up" }, { status: 503 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!timingSafeEqual(sha(given), sha(key))) return Response.json({ error: "unauthorized" }, { status: 401 });

  const days = Math.min(365, Math.max(1, Math.round(Number(new URL(req.url).searchParams.get("days"))) || 30));
  const { data, error } = await createAdmin().rpc("connect_summary", { days });
  if (error) return Response.json({ error: "unavailable" }, { status: 502 });
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
