import { readFile } from "node:fs/promises";
import path from "node:path";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { Gallery } from "@/models/Gallery";
import { GalleryAsset } from "@/models/GalleryAsset";
import { FACILITIES } from "@/lib/site-content";
import { jsonError } from "@/lib/utils";
import { sniffImageMime } from "@/lib/gallery-storage";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BYTES = 5 * 1024 * 1024;
const MEDIA_PREFIX = "/api/gallery/media/";

type SeedSpec = {
  title: string;
  category: string;
  description: string;
  source: "local" | "remote";
  localPath?: string;
  remoteUrl?: string;
};

/** 홈페이지가 현재 사용하는 이미지 (로컬 정적 파일 + 시설 안내 사진) */
/** 시설 안내 사진 분류 (갤러리 분류 목록 기준) */
function facilityCategory(name: string) {
  if (name.includes("호")) return "빈소";
  if (name.includes("입관") || name.includes("안치")) return "입관·안치";
  return "편의시설";
}

const SEED_SPECS: SeedSpec[] = [
  {
    title: "장례식장 안내",
    category: "시설",
    description: "장례식장 안내 페이지 표지",
    source: "local",
    localPath: path.join("images", "about-hall.jpg"),
  },
  {
    title: "오시는 길 안내지도",
    category: "오시는 길",
    description: "찾아오시는 길 안내지도",
    source: "local",
    localPath: path.join("images", "location-guide-map.png"),
  },
  ...FACILITIES.map(
    (f): SeedSpec => ({
      title: f.name,
      category: facilityCategory(f.name),
      description: f.desc,
      source: "remote",
      remoteUrl: f.image,
    })
  ),
];

async function fetchBytes(spec: SeedSpec): Promise<Buffer> {
  if (spec.source === "local") {
    return Buffer.from(
      await readFile(path.join(process.cwd(), "public", spec.localPath!))
    );
  }
  const res = await fetch(spec.remoteUrl!);
  if (!res.ok) throw new Error(`원본 이미지 다운로드 실패 (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

type SeedResult = {
  title: string;
  status: "registered" | "skipped" | "failed";
  reason?: string;
};

/** 홈페이지 사용 이미지를 갤러리에 일괄 등록 (이미 등록된 제목은 건너뜀) */
export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const results: SeedResult[] = [];

  for (const spec of SEED_SPECS) {
    try {
      if (await Gallery.exists({ title: spec.title })) {
        results.push({ title: spec.title, status: "skipped" });
        continue;
      }
      const buffer = await fetchBytes(spec);
      if (buffer.length === 0) throw new Error("이미지가 비어 있습니다.");
      if (buffer.length > MAX_BYTES) throw new Error("이미지가 5MB를 초과합니다.");
      const mimeType = sniffImageMime(buffer);
      if (!mimeType) throw new Error("이미지 형식을 확인할 수 없습니다.");

      const asset = await GalleryAsset.create({
        mimeType,
        originalName: `${spec.title}.img`,
        size: buffer.length,
        data: buffer,
      });
      await Gallery.create({
        title: spec.title,
        imageUrl: `${MEDIA_PREFIX}${asset._id.toString()}`,
        description: spec.description,
        category: spec.category,
        active: true,
        sortOrder: 0,
      });
      results.push({ title: spec.title, status: "registered" });
    } catch (error) {
      console.error(`[seed-homepage] ${spec.title}:`, error);
      results.push({
        title: spec.title,
        status: "failed",
        reason: error instanceof Error ? error.message : "등록 실패",
      });
    }
  }

  const registered = results.filter((r) => r.status === "registered").length;
  const skipped = results.filter((r) => r.status === "skipped").length;
  const failed = results.filter((r) => r.status === "failed").length;

  return Response.json({
    ok: true,
    summary: { registered, skipped, failed, total: SEED_SPECS.length },
    results,
  });
}
