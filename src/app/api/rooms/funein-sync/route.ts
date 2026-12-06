import { requireAdmin } from "@/lib/auth";
import { syncRoomsFromFunein } from "@/lib/funein-sync";
import { jsonError } from "@/lib/utils";

/** 지난상가 월별 수집에 시간 필요 (Render) */
export const maxDuration = 120;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET?.trim() || process.env.FUNEIN_SYNC_SECRET?.trim();
  if (secret) {
    const header = request.headers.get("authorization") || "";
    const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const query = new URL(request.url).searchParams.get("secret") || "";
    if (bearer === secret || query === secret) return true;
  }
  return false;
}

async function run(request: Request, force: boolean, includePast: boolean) {
  const admin = await requireAdmin();
  if (!admin && !authorized(request)) {
    return jsonError("권한이 없습니다.", 401);
  }
  const result = await syncRoomsFromFunein({ force, includePast });
  return Response.json(result, { status: result.ok ? 200 : 502 });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const includePast = url.searchParams.get("includePast") === "1";
  return run(request, force, includePast);
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const includePast = url.searchParams.get("includePast") === "1";
  return run(request, force, includePast);
}
