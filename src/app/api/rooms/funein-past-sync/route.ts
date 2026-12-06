import { requireAdmin } from "@/lib/auth";
import { syncPastRoomsFromFunein } from "@/lib/funein-sync";
import { jsonError } from "@/lib/utils";

/** 지난상가 월별·상세 수집 전용 (현황판과 분리) */
export const maxDuration = 300;

function authorized(request: Request) {
  const secret =
    process.env.CRON_SECRET?.trim() || process.env.FUNEIN_SYNC_SECRET?.trim();
  if (secret) {
    const header = request.headers.get("authorization") || "";
    const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const query = new URL(request.url).searchParams.get("secret") || "";
    if (bearer === secret || query === secret) return true;
  }
  return false;
}

async function run(request: Request, force: boolean) {
  const admin = await requireAdmin();
  if (!admin && !authorized(request)) {
    return jsonError("권한이 없습니다.", 401);
  }
  const result = await syncPastRoomsFromFunein({ force });
  return Response.json(result, { status: result.ok ? 200 : 502 });
}

export async function GET(request: Request) {
  const force = new URL(request.url).searchParams.get("force") !== "0";
  return run(request, force);
}

export async function POST(request: Request) {
  const force = new URL(request.url).searchParams.get("force") !== "0";
  return run(request, force);
}
