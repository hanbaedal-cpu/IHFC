import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { Room } from "@/models/Room";
import { generateGuestCredentials, jsonError, maskName } from "@/lib/utils";
import { formatKstMonthDayTime, parseKstDatetimeLocal } from "@/lib/time";
import { ROOM_OPTIONS, deriveRoomStatus, findRoomConflict, publicRoomQuery } from "@/lib/rooms";

const createSchema = z.object({
  roomName: z.string().min(1),
  deceasedName: z.string().min(1),
  hostName: z.string().min(1),
  burialPlace: z.string().optional(),
  /** 입실 */
  startAt: z.string(),
  /** 입관 (비우면 입실과 동일) */
  encoffinAt: z.string().optional(),
  // 빈소 사용 종료 = 발인. (endAt은 레거시 호환용으로만 받는다)
  endAt: z.string().optional(),
  /** 발인 */
  farewellAt: z.string().optional(),
  status: z.enum(["reserved", "preparing", "active", "closed"]).optional(),
  publicNote: z.string().optional(),
  deceasedPhotoUrl: z.string().optional(),
  familyText: z.string().optional(),
});

function isKnownRoom(name: string) {
  return (ROOM_OPTIONS as readonly string[]).includes(name);
}

/** 같은 빈소의 기간이 겹치는 일정이 있으면 안내 문구를 반환 */
async function conflictMessage(
  roomName: string,
  startAt: Date,
  endAt: Date,
  excludeId?: string
) {
  const others = await Room.find({ roomName }).lean();
  const hit = findRoomConflict(
    { roomName, startAt, endAt, excludeId },
    others.map((o) => ({
      id: String(o._id),
      roomName: o.roomName as string,
      startAt: o.startAt as Date,
      endAt: (o.farewellAt || o.endAt) as Date,
      status: o.status as string,
      deceasedName: o.deceasedName as string,
    }))
  );
  if (!hit) return null;
  return `${roomName}은(는) ${formatKstMonthDayTime(hit.startAt)} ~ ${formatKstMonthDayTime(
    hit.endAt
  )} ${hit.deceasedName ? `故 ${maskName(hit.deceasedName)}님 ` : ""}일정과 겹칩니다.`;
}

function serializeRoom(room: Record<string, unknown>) {
  const farewell = (room.farewellAt || room.endAt) as Date | string;
  // DB에서 종료 처리한 일정은 시각이 남아 있어도 달력에 지난 기록(회색)으로 유지
  const derived = deriveRoomStatus(room.startAt as Date | string, farewell);
  const status = room.status === "closed" ? "closed" : derived;
  return {
    id: String(room._id),
    roomCode: room.roomCode,
    roomName: room.roomName,
    deceasedName: room.deceasedName,
    deceasedNameMasked: `故 ${maskName(String(room.deceasedName || ""))}`,
    hostName: room.hostName,
    hostNameMasked: `상주 ${maskName(String(room.hostName || ""))}`,
    burialPlace: room.burialPlace,
    deceasedPhotoUrl: room.deceasedPhotoUrl || "",
    familyText: room.familyText || "",
    startAt: room.startAt,
    encoffinAt: room.encoffinAt || room.startAt,
    endAt: farewell,
    farewellAt: farewell,
    status,
    publicNote: room.publicNote,
  };
}

export async function GET(request: Request) {
  await connectDB();
  const { searchParams } = new URL(request.url);
  const admin = await requireAdmin();
  const calendar = searchParams.get("calendar") === "1";
  const publicOnly = searchParams.get("public") === "1";

  // 달력은 지난 사용 기록 전부 필요 — 공개 48시간 필터를 절대 쓰지 않는다.
  if (calendar) {
    if (!admin) return jsonError("권한이 없습니다.", 401);
    // 게스트 비밀번호 등 불필요 필드는 제외해 응답·파싱을 가볍게 유지
    const rooms = await Room.find({})
      .select(
        "roomCode roomName deceasedName hostName burialPlace deceasedPhotoUrl familyText startAt encoffinAt endAt farewellAt status publicNote"
      )
      .sort({ startAt: -1 })
      .lean();
    return Response.json({
      items: rooms.map((room) => ({
        ...serializeRoom(room as Record<string, unknown>),
        title: `${room.roomName} · ${room.deceasedName}`,
      })),
    });
  }

  const query: Record<string, unknown> =
    publicOnly || !admin ? { ...publicRoomQuery() } : {};

  const rooms = await Room.find(query).sort({ startAt: -1 }).lean();

  return Response.json({
    items: rooms.map((room) => {
      const serialized = serializeRoom(room as Record<string, unknown>);
      if (admin) return serialized;
      return {
        ...serialized,
        deceasedName: undefined,
        hostName: undefined,
      };
    }),
  });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const body = createSchema.parse(await request.json());
    if (!isKnownRoom(body.roomName)) {
      return jsonError("빈소를 목록에서 선택해 주세요.");
    }
    const startAt = parseKstDatetimeLocal(body.startAt);
    const endAt = parseKstDatetimeLocal(body.farewellAt || body.endAt || "");
    const encoffinAt =
      parseKstDatetimeLocal(body.encoffinAt || "") || startAt;
    if (!startAt || !endAt) {
      return jsonError("입실·발인 일시가 올바르지 않습니다.");
    }
    if (!encoffinAt) return jsonError("입관 일시가 올바르지 않습니다.");
    if (endAt <= startAt) return jsonError("발인 일시는 입실 일시보다 늦어야 합니다.");
    if (encoffinAt < startAt) {
      return jsonError("입관 일시는 입실 일시보다 빠를 수 없습니다.");
    }
    if (endAt < encoffinAt) {
      return jsonError("발인 일시는 입관 일시보다 빠를 수 없습니다.");
    }

    await connectDB();
    const conflict = await conflictMessage(body.roomName, startAt, endAt);
    if (conflict) return jsonError(conflict, 409);

    // 같은 빈소·고인이 이미 있으면 이중 등록 방지
    const samePerson = await Room.findOne({
      roomName: body.roomName,
      deceasedName: body.deceasedName,
    }).lean();
    if (samePerson) {
      return jsonError(
        `${body.roomName} · 故 ${body.deceasedName} 일정이 이미 등록되어 있습니다.`,
        409
      );
    }

    const status = deriveRoomStatus(startAt, endAt);

    // Schema still requires guest credential fields; generate silently (no guest UI).
    const credentials = generateGuestCredentials(body.roomName);
    const room = await Room.create({
      roomName: body.roomName,
      roomCode: body.roomName,
      deceasedName: body.deceasedName,
      hostName: body.hostName,
      burialPlace: body.burialPlace || "",
      deceasedPhotoUrl: body.deceasedPhotoUrl || "",
      familyText: body.familyText || "",
      publicNote: body.publicNote || "",
      startAt,
      encoffinAt,
      endAt,
      farewellAt: endAt,
      status,
      guestUsername: credentials.username,
      guestPasswordHash: await hashPassword(credentials.password),
      guestPasswordPlain: credentials.password,
      allowPublicMemorial: false,
    });

    return Response.json({
      ok: true,
      item: serializeRoom(room.toObject() as Record<string, unknown>),
    });
  } catch (error) {
    if (error instanceof z.ZodError) return jsonError("필수 항목을 확인해 주세요.");
    console.error(error);
    return jsonError("빈소 등록에 실패했습니다.", 500);
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const body = createSchema
      .partial()
      .extend({ id: z.string() })
      .parse(await request.json());

    await connectDB();
    const room = await Room.findById(body.id);
    if (!room) return jsonError("빈소를 찾을 수 없습니다.", 404);

    // 빈소를 바꾸는 경우에만 목록 검증 (이전에 입력된 옛 이름은 그대로 수정 가능)
    if (body.roomName !== undefined && body.roomName !== room.roomName) {
      if (!isKnownRoom(body.roomName)) {
        return jsonError("빈소를 목록에서 선택해 주세요.");
      }
    }
    const nextRoomName = body.roomName ?? (room.roomName as string);

    let nextStart = room.startAt as Date;
    if (body.startAt) {
      const parsed = parseKstDatetimeLocal(body.startAt);
      if (!parsed) return jsonError("입실 일시가 올바르지 않습니다.");
      nextStart = parsed;
    }
    let nextEncoffin = (room.encoffinAt || room.startAt) as Date;
    if (body.encoffinAt !== undefined) {
      if (body.encoffinAt) {
        const parsed = parseKstDatetimeLocal(body.encoffinAt);
        if (!parsed) return jsonError("입관 일시가 올바르지 않습니다.");
        nextEncoffin = parsed;
      } else {
        nextEncoffin = nextStart;
      }
    } else if (body.startAt) {
      // 입실만 바뀌고 입관을 안 보낸 경우, 기존 입관이 입실보다 이르면 입실에 맞춤
      if (nextEncoffin < nextStart) nextEncoffin = nextStart;
    }
    let nextEnd = (room.farewellAt || room.endAt) as Date;
    const endInput = body.farewellAt || body.endAt;
    if (endInput) {
      const parsed = parseKstDatetimeLocal(endInput);
      if (!parsed) return jsonError("발인 일시가 올바르지 않습니다.");
      nextEnd = parsed;
    }
    if (nextEnd <= nextStart) {
      return jsonError("발인 일시는 입실 일시보다 늦어야 합니다.");
    }
    if (nextEncoffin < nextStart) {
      return jsonError("입관 일시는 입실 일시보다 빠를 수 없습니다.");
    }
    if (nextEnd < nextEncoffin) {
      return jsonError("발인 일시는 입관 일시보다 빠를 수 없습니다.");
    }

    const conflict = await conflictMessage(
      nextRoomName,
      nextStart,
      nextEnd,
      String(room._id)
    );
    if (conflict) return jsonError(conflict, 409);

    if (body.roomName !== undefined) {
      room.roomName = body.roomName;
      room.roomCode = body.roomName;
    }
    if (body.deceasedName !== undefined) room.deceasedName = body.deceasedName;
    if (body.hostName !== undefined) room.hostName = body.hostName;
    if (body.burialPlace !== undefined) room.burialPlace = body.burialPlace;
    if (body.deceasedPhotoUrl !== undefined) {
      room.deceasedPhotoUrl = body.deceasedPhotoUrl;
    }
    if (body.familyText !== undefined) room.familyText = body.familyText;
    if (body.publicNote !== undefined) room.publicNote = body.publicNote;
    room.startAt = nextStart;
    room.encoffinAt = nextEncoffin;
    room.endAt = nextEnd;
    room.farewellAt = nextEnd;
    room.status = deriveRoomStatus(nextStart, nextEnd);

    await room.save();
    return Response.json({
      ok: true,
      item: serializeRoom(room.toObject() as Record<string, unknown>),
    });
  } catch (error) {
    if (error instanceof z.ZodError) return jsonError("입력값을 확인해 주세요.");
    console.error(error);
    return jsonError("빈소 수정에 실패했습니다.", 500);
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return jsonError("id가 필요합니다.");

  await connectDB();
  await Room.findByIdAndDelete(id);
  return Response.json({ ok: true });
}
