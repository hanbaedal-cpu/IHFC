import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { VisitLog } from "@/models/VisitLog";
import { jsonError } from "@/lib/utils";

export const runtime = "nodejs";

const SEOUL = "Asia/Seoul";

function seoulDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** 서울 기준 오늘 0시에서 daysAgo 일 전 */
function seoulStart(daysAgo: number) {
  const [y, m, d] = seoulDateKey().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) - daysAgo * 86_400_000 - 9 * 3_600_000);
}

/** 방문 통계 — 오늘/7일/30일, 구분, 일별, 많이 본 페이지, 최근 기록 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const since30 = seoulStart(29);
  const since7 = seoulStart(6);
  const sinceToday = seoulStart(0);

  const [today, days7, days30, all, byTypeRows, dailyRows, pathRows, recent] =
    await Promise.all([
      VisitLog.countDocuments({ createdAt: { $gte: sinceToday } }),
      VisitLog.countDocuments({ createdAt: { $gte: since7 } }),
      VisitLog.countDocuments({ createdAt: { $gte: since30 } }),
      VisitLog.countDocuments(),
      VisitLog.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: since30 } } },
        { $group: { _id: "$visitorType", count: { $sum: 1 } } },
      ]),
      VisitLog.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: since30 } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: SEOUL,
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      VisitLog.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: since30 } } },
        { $group: { _id: "$path", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      VisitLog.find({ createdAt: { $gte: since30 } })
        .sort({ createdAt: -1 })
        .limit(200)
        .select("path visitorType username createdAt")
        .lean(),
    ]);

  const byType = Object.fromEntries(byTypeRows.map((row) => [row._id, row.count]));
  const dailyMap = new Map(dailyRows.map((row) => [row._id, row.count]));
  const daily: { date: string; count: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const date = seoulDateKey(seoulStart(i));
    daily.push({ date, count: dailyMap.get(date) || 0 });
  }

  return Response.json({
    totals: { today, days7, days30, all },
    byType: {
      guest: byType.guest || 0,
      admin: byType.admin || 0,
      host: byType.host || 0,
      anonymous: byType.anonymous || 0,
    },
    daily,
    topPaths: pathRows.map((row) => ({ path: row._id || "/", count: row.count })),
    recent,
  });
}
