import { Room } from "@/models/Room";
import { kstDateKey } from "@/lib/time";

type LeanRoom = {
  _id: unknown;
  roomName?: string;
  deceasedName?: string;
  hostName?: string;
  familyText?: string;
  deceasedPhotoUrl?: string;
  burialPlace?: string;
  farewellAt?: Date;
  endAt?: Date;
  startAt?: Date;
  status?: string;
  createdAt?: Date;
};

function score(doc: LeanRoom) {
  let s = 0;
  if (doc.status && doc.status !== "closed") s += 10;
  if ((doc.familyText || "").trim()) s += 3;
  if ((doc.deceasedPhotoUrl || "").trim()) s += 2;
  const host = (doc.hostName || "").trim();
  if (host && host !== "상주" && host !== "아들") s += 2;
  if ((doc.burialPlace || "").trim()) s += 1;
  return s;
}

function farewellDay(doc: LeanRoom) {
  const raw = doc.farewellAt || doc.endAt;
  if (!raw) return "";
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return kstDateKey(d);
}

function exactGroupKey(doc: LeanRoom) {
  const day = farewellDay(doc);
  return `${String(doc.roomName || "").trim()}|${String(doc.deceasedName || "").trim()}|${day}`;
}

function personDayKey(doc: LeanRoom) {
  const day = farewellDay(doc);
  if (!day) return "";
  return `${String(doc.deceasedName || "").trim()}|${day}`;
}

function rankKeep(list: LeanRoom[]) {
  return [...list].sort((a, b) => {
    const ds = score(b) - score(a);
    if (ds) return ds;
    const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return at - bt;
  });
}

async function mergeGroup(list: LeanRoom[]) {
  if (list.length < 2) return { deleted: 0, patched: 0 };
  const ranked = rankKeep(list);
  const keep = ranked[0];
  const drop = ranked.slice(1);

  const patch: Record<string, string> = {};
  for (const d of drop) {
    if (!(keep.familyText || "").trim() && (d.familyText || "").trim()) {
      patch.familyText = String(d.familyText);
    }
    if (
      !(keep.deceasedPhotoUrl || "").trim() &&
      (d.deceasedPhotoUrl || "").trim()
    ) {
      patch.deceasedPhotoUrl = String(d.deceasedPhotoUrl);
    }
    if (
      (!keep.hostName || keep.hostName === "상주") &&
      d.hostName &&
      d.hostName !== "상주"
    ) {
      patch.hostName = String(d.hostName);
    }
    if (!(keep.burialPlace || "").trim() && (d.burialPlace || "").trim()) {
      patch.burialPlace = String(d.burialPlace);
    }
  }

  const del = await Room.deleteMany({
    _id: { $in: drop.map((d) => d._id) },
  });
  let patched = 0;
  if (Object.keys(patch).length) {
    await Room.updateOne({ _id: keep._id }, { $set: patch });
    patched = 1;
  }
  return { deleted: del.deletedCount || 0, patched };
}

/**
 * 빈소 일정 중복 정리.
 * - 같은 빈소·고인·발인일 중복 삭제
 * - 고인·발인일은 같고 호실만 다른 유령(잘못된 호실) 삭제
 */
export async function dedupeRoomsInDb() {
  const before = await Room.countDocuments({});
  const docs = (await Room.find({}).lean()) as LeanRoom[];

  let deleted = 0;
  let patched = 0;
  const removedIds = new Set<string>();

  const exactGroups = new Map<string, LeanRoom[]>();
  for (const doc of docs) {
    const key = exactGroupKey(doc);
    if (!key || key.endsWith("|")) continue;
    const list = exactGroups.get(key) ?? [];
    list.push(doc);
    exactGroups.set(key, list);
  }

  for (const list of exactGroups.values()) {
    if (list.length < 2) continue;
    const ranked = rankKeep(list);
    for (const d of ranked.slice(1)) removedIds.add(String(d._id));
    const result = await mergeGroup(list);
    deleted += result.deleted;
    patched += result.patched;
  }

  const remain = ((await Room.find({}).lean()) as LeanRoom[]).filter(
    (d) => !removedIds.has(String(d._id))
  );
  const personGroups = new Map<string, LeanRoom[]>();
  for (const doc of remain) {
    const key = personDayKey(doc);
    if (!key) continue;
    const list = personGroups.get(key) ?? [];
    list.push(doc);
    personGroups.set(key, list);
  }

  for (const list of personGroups.values()) {
    const rooms = new Set(list.map((d) => String(d.roomName || "")));
    if (list.length < 2 || rooms.size < 2) continue;
    const result = await mergeGroup(list);
    deleted += result.deleted;
    patched += result.patched;
  }

  const after = await Room.countDocuments({});
  return { before, deleted, patched, after };
}
