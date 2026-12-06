import { connectDB } from "@/lib/mongodb";
import { requireAdmin, requireCeo } from "@/lib/auth";
import { Room } from "@/models/Room";
import { dedupeRoomsInDb } from "@/lib/rooms-dedupe";
import { kstDateKey } from "@/lib/time";
import { jsonError } from "@/lib/utils";

/**
 * GET: rooms 중복 진단
 * POST: 같은 빈소·고인·발인일 중복 및 호실만 다른 유령 일정 정리
 */
export async function GET() {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const total = await Room.countDocuments({});
  const docs = await Room.find({})
    .select("roomName deceasedName farewellAt endAt status")
    .lean();

  const exact = new Map<string, number>();
  const person = new Map<string, number>();
  for (const doc of docs) {
    const fare = (doc.farewellAt || doc.endAt) as Date | undefined;
    if (!fare) continue;
    const day = kstDateKey(new Date(fare));
    const ek = `${doc.roomName}|${doc.deceasedName}|${day}`;
    exact.set(ek, (exact.get(ek) || 0) + 1);
    const pk = `${doc.deceasedName}|${day}`;
    person.set(pk, (person.get(pk) || 0) + 1);
  }

  const exactDups = [...exact.entries()].filter(([, c]) => c > 1);
  const personDups = [...person.entries()].filter(([, c]) => c > 1);

  return Response.json({
    total,
    exactDupGroups: exactDups.length,
    exactExtraDocs: exactDups.reduce((n, [, c]) => n + c - 1, 0),
    personDayDupGroups: personDups.length,
    samples: {
      exact: exactDups.slice(0, 15),
      personDay: personDups.slice(0, 15),
    },
  });
}

export async function POST() {
  const session = (await requireCeo()) || (await requireAdmin());
  if (!session) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const result = await dedupeRoomsInDb();
  return Response.json({ ok: true, ...result });
}
