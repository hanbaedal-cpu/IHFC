import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { Room } from "@/models/Room";
import { jsonError } from "@/lib/utils";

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
  createdAt?: Date;
};

function score(doc: LeanRoom) {
  let s = 0;
  if ((doc.familyText || "").trim()) s += 3;
  if ((doc.deceasedPhotoUrl || "").trim()) s += 2;
  const host = (doc.hostName || "").trim();
  if (host && host !== "상주" && host !== "아들") s += 2;
  if ((doc.burialPlace || "").trim()) s += 1;
  return s;
}

function groupKey(doc: LeanRoom) {
  return `${String(doc.roomName || "").trim()}|${String(doc.deceasedName || "").trim()}`;
}

/**
 * GET: rooms 중복 진단
 * POST: 같은 빈소·고인 중복 중 정보 많은 1건만 남기고 삭제
 */
export async function GET() {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const total = await Room.countDocuments({});
  const docs = (await Room.find({})
    .select(
      "roomName deceasedName hostName familyText deceasedPhotoUrl burialPlace farewellAt endAt startAt createdAt"
    )
    .lean()) as LeanRoom[];

  const groups = new Map<string, LeanRoom[]>();
  for (const doc of docs) {
    const key = groupKey(doc);
    if (!key || key === "|") continue;
    const list = groups.get(key) ?? [];
    list.push(doc);
    groups.set(key, list);
  }

  const dupGroups = [...groups.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([key, list]) => ({
      key,
      count: list.length,
      ids: list.map((d) => String(d._id)),
    }));

  const duplicateDocs = dupGroups.reduce((n, g) => n + g.count - 1, 0);

  return Response.json({
    total,
    uniqueKeys: groups.size,
    dupGroupCount: dupGroups.length,
    duplicateDocs,
    expectedAfterDedupe: total - duplicateDocs,
    samples: dupGroups.slice(0, 20),
  });
}

export async function POST() {
  const session = await requireAdmin();
  if (!session) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const before = await Room.countDocuments({});
  const docs = (await Room.find({}).lean()) as LeanRoom[];

  const groups = new Map<string, LeanRoom[]>();
  for (const doc of docs) {
    const key = groupKey(doc);
    if (!key || key === "|") continue;
    const list = groups.get(key) ?? [];
    list.push(doc);
    groups.set(key, list);
  }

  let deleted = 0;
  let patched = 0;
  const fail: string[] = [];

  for (const [key, list] of groups) {
    if (list.length < 2) continue;
    const ranked = [...list].sort((a, b) => {
      const ds = score(b) - score(a);
      if (ds) return ds;
      const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return at - bt;
    });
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

    // 먼저 중복 삭제 (충돌 방지)
    const dropIds = drop.map((d) => d._id);
    const del = await Room.deleteMany({ _id: { $in: dropIds } });
    deleted += del.deletedCount || 0;

    if (Object.keys(patch).length) {
      try {
        await Room.updateOne({ _id: keep._id }, { $set: patch });
        patched += 1;
      } catch (err) {
        fail.push(
          `patch:${key}:${err instanceof Error ? err.message : "fail"}`
        );
      }
    }
  }

  const after = await Room.countDocuments({});
  return Response.json({
    ok: true,
    before,
    deleted,
    patched,
    after,
    fail: fail.slice(0, 20),
  });
}
