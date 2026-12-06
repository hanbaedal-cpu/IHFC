import { connectDB } from "@/lib/mongodb";
import { Room } from "@/models/Room";
import {
  isFarewellPassed,
  publicRoomQuery,
  roomDisplayOrderIndex,
} from "@/lib/rooms";
import { localizePlain } from "@/lib/i18n/content";
import type { Locale } from "@/lib/i18n/types";
import type { StatusViewerRoom } from "@/components/home/StatusViewerTable";

const PUBLIC_ROOM_SELECT =
  "roomName deceasedName hostName burialPlace deceasedPhotoUrl familyText startAt encoffinAt endAt farewellAt";

/** 공개 빈소 목록 메모리 캐시 (funein→DB 1분 주기와 맞춤) */
const CACHE_TTL_MS = 15_000;

type LeanPublicRoom = {
  _id: unknown;
  roomName?: string;
  deceasedName?: string;
  hostName?: string;
  burialPlace?: string;
  deceasedPhotoUrl?: string;
  familyText?: string;
  startAt?: Date;
  encoffinAt?: Date;
  endAt?: Date;
  farewellAt?: Date;
};

let roomCache: { at: number; rooms: LeanPublicRoom[] } | null = null;

export function invalidatePublicRoomsCache() {
  roomCache = null;
}

export async function getPublicRoomsLean(now = new Date()) {
  const hit = roomCache;
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.rooms;
  }
  await connectDB();
  const rooms = (await Room.find(publicRoomQuery(now))
    .select(PUBLIC_ROOM_SELECT)
    .sort({ startAt: 1 })
    .lean()) as LeanPublicRoom[];
  roomCache = { at: Date.now(), rooms };
  return rooms;
}

export async function loadPublicViewerRooms(
  locale: Locale,
  now = new Date()
): Promise<StatusViewerRoom[]> {
  const rooms = [...(await getPublicRoomsLean(now))].sort((a, b) => {
    const oa = roomDisplayOrderIndex(a.roomName || "");
    const ob = roomDisplayOrderIndex(b.roomName || "");
    if (oa !== ob) return oa - ob;
    const sa = a.startAt ? new Date(a.startAt).getTime() : 0;
    const sb = b.startAt ? new Date(b.startAt).getTime() : 0;
    return sa - sb;
  });
  const burialPlaces =
    locale === "ko"
      ? rooms.map((room) => room.burialPlace || "")
      : await Promise.all(
          rooms.map((room) => localizePlain(room.burialPlace || "", locale))
        );

  return rooms.map((room, index) => ({
    id: String(room._id),
    roomName: room.roomName || "",
    deceasedName: room.deceasedName || "",
    hostName: room.hostName || "",
    burialPlace: burialPlaces[index] || "",
    deceasedPhotoUrl: room.deceasedPhotoUrl || "",
    familyText: room.familyText || "",
    startAt: room.startAt as Date,
    encoffinAt: (room.encoffinAt || room.startAt) as Date,
    farewellAt: (room.farewellAt || room.endAt) as Date,
    endAt: (room.farewellAt || room.endAt) as Date,
    isPast: isFarewellPassed(room.farewellAt, room.endAt, now),
  }));
}
