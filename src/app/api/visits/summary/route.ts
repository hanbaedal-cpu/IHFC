import { connectDB } from "@/lib/mongodb";
import { requireSystem } from "@/lib/auth";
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

type CountRow = { _id: { day: string; type: string }; count: number };
type UvRow = { _id: string; uv: number };

/** 방문 통계 — 공개(게스트) UV/PV + 직원(관리자) 페이지뷰, 최근 30일 */
export async function GET() {
  const session = await requireSystem();
  if (!session) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const sinceToday = seoulStart(0);
  const since7 = seoulStart(6);
  const since30 = seoulStart(29);

  const guest = { visitorType: "guest" };
  const staff = { visitorType: "admin" };

  const [
    todayPV,
    todayUV,
    days7UV,
    days30UV,
    allPV,
    allUV,
    staffAll,
    countRows,
    uvRows,
  ] = await Promise.all([
    VisitLog.countDocuments({ ...guest, createdAt: { $gte: sinceToday } }),
    VisitLog.distinct("visitorId", {
      ...guest,
      visitorId: { $ne: "" },
      createdAt: { $gte: sinceToday },
    }),
    VisitLog.distinct("visitorId", {
      ...guest,
      visitorId: { $ne: "" },
      createdAt: { $gte: since7 },
    }),
    VisitLog.distinct("visitorId", {
      ...guest,
      visitorId: { $ne: "" },
      createdAt: { $gte: since30 },
    }),
    VisitLog.countDocuments(guest),
    VisitLog.distinct("visitorId", { ...guest, visitorId: { $ne: "" } }),
    VisitLog.countDocuments(staff),
    VisitLog.aggregate<CountRow>([
      { $match: { createdAt: { $gte: since30 } } },
      {
        $group: {
          _id: {
            day: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: SEOUL,
              },
            },
            type: "$visitorType",
          },
          count: { $sum: 1 },
        },
      },
    ]),
    VisitLog.aggregate<UvRow>([
      {
        $match: {
          createdAt: { $gte: since30 },
          visitorType: "guest",
          visitorId: { $ne: "" },
        },
      },
      {
        $group: {
          _id: {
            day: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: SEOUL,
              },
            },
            vid: "$visitorId",
          },
        },
      },
      { $group: { _id: "$_id.day", uv: { $sum: 1 } } },
    ]),
  ]);

  const pvMap = new Map<string, number>();
  const staffMap = new Map<string, number>();
  for (const row of countRows) {
    (row._id.type === "admin" ? staffMap : pvMap).set(row._id.day, row.count);
  }
  const uvMap = new Map(uvRows.map((row) => [row._id, row.uv]));

  const daily: {
    date: string;
    label: string;
    uv: number;
    pv: number;
    staffPv: number;
  }[] = [];
  for (let i = 29; i >= 0; i--) {
    const date = seoulDateKey(seoulStart(i));
    daily.push({
      date,
      label: date.slice(5),
      uv: uvMap.get(date) || 0,
      pv: pvMap.get(date) || 0,
      staffPv: staffMap.get(date) || 0,
    });
  }

  return Response.json({
    totals: {
      todayUV: todayUV.length,
      todayPV,
      days7UV: days7UV.length,
      days30UV: days30UV.length,
      allPV,
      allUV: allUV.length,
      staffAll,
    },
    daily,
  });
}
