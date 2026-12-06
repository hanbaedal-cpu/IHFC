import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { Settlement } from "@/models/Settlement";
import { serializeSettlement } from "@/lib/funein-settlement-sync";
import { jsonError } from "@/lib/utils";
import { ROOM_OPTIONS } from "@/lib/rooms";

function parseDayStart(ymd: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return null;
  return new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00+09:00`);
}

function parseDayEndExclusive(ymd: string) {
  const start = parseDayStart(ymd);
  if (!start) return null;
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

function monthBounds(yearMonth: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  const start = new Date(
    `${year}-${String(month).padStart(2, "0")}-01T00:00:00+09:00`
  );
  const endMonth = month === 12 ? 1 : month + 1;
  const endYear = month === 12 ? year + 1 : year;
  const end = new Date(
    `${endYear}-${String(endMonth).padStart(2, "0")}-01T00:00:00+09:00`
  );
  return { start, end, yearMonth: `${year}-${String(month).padStart(2, "0")}` };
}

export async function GET(request: Request) {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month")?.trim() || "";
    const from = searchParams.get("from")?.trim() || "";
    const to = searchParams.get("to")?.trim() || "";
    const room = searchParams.get("room")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";

    const filter: Record<string, unknown> = {};

    if (month) {
      const bounds = monthBounds(month);
      if (!bounds) return jsonError("월 형식이 올바르지 않습니다. (YYYY-MM)");
      filter.farewellAt = { $gte: bounds.start, $lt: bounds.end };
    } else if (from || to) {
      const range: { $gte?: Date; $lt?: Date } = {};
      if (from) {
        const start = parseDayStart(from);
        if (!start) return jsonError("시작일 형식이 올바르지 않습니다.");
        range.$gte = start;
      }
      if (to) {
        const end = parseDayEndExclusive(to);
        if (!end) return jsonError("종료일 형식이 올바르지 않습니다.");
        range.$lt = end;
      }
      filter.farewellAt = range;
    }

    if (room) {
      if ((ROOM_OPTIONS as readonly string[]).includes(room)) {
        filter.roomName = room;
      } else {
        filter.$or = [{ roomName: room }, { roomShort: room }];
      }
    }

    if (q) {
      filter.deceasedName = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }

    const docs = await Settlement.find(filter)
      .sort({ farewellAt: -1, createdAt: -1 })
      .lean();

    const items = docs.map((d) =>
      serializeSettlement(d as Record<string, unknown>)
    );

    const totals = items.reduce(
      (acc, item) => {
        acc.hallAmount += item.hallAmount;
        acc.restaurantAmount += item.restaurantAmount;
        acc.storeAmount += item.storeAmount;
        acc.subtotal += item.subtotal;
        acc.discount += item.discount;
        acc.totalAmount += item.totalAmount;
        acc.cardAmount += item.cardAmount;
        acc.cashAmount += item.cashAmount;
        acc.count += 1;
        return acc;
      },
      {
        count: 0,
        hallAmount: 0,
        restaurantAmount: 0,
        storeAmount: 0,
        subtotal: 0,
        discount: 0,
        totalAmount: 0,
        cardAmount: 0,
        cashAmount: 0,
      }
    );

    const byRoomMap = new Map<
      string,
      {
        roomName: string;
        count: number;
        hallAmount: number;
        restaurantAmount: number;
        storeAmount: number;
        totalAmount: number;
      }
    >();
    for (const item of items) {
      const key = item.roomName || item.roomShort;
      const cur = byRoomMap.get(key) || {
        roomName: key,
        count: 0,
        hallAmount: 0,
        restaurantAmount: 0,
        storeAmount: 0,
        totalAmount: 0,
      };
      cur.count += 1;
      cur.hallAmount += item.hallAmount;
      cur.restaurantAmount += item.restaurantAmount;
      cur.storeAmount += item.storeAmount;
      cur.totalAmount += item.totalAmount;
      byRoomMap.set(key, cur);
    }

    return Response.json({
      items,
      totals,
      byRoom: [...byRoomMap.values()].sort(
        (a, b) => b.totalAmount - a.totalAmount
      ),
    });
  } catch (error) {
    console.error(error);
    return jsonError("정산 내역을 불러오지 못했습니다.", 500);
  }
}
