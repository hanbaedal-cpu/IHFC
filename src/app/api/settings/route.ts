import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings, SiteSettings } from "@/models/SiteSettings";
import { jsonError } from "@/lib/utils";
import { cmsSlotStylesZod } from "@/lib/cms-slot-style";
import { heroImageUrlZod, visualStyleZodShape } from "@/lib/visual-style";
import { SETTINGS_TRANSLATABLE_KEYS } from "@/lib/i18n/locale-fields";
import { translateFieldMap } from "@/lib/i18n/persist-translate";

export async function GET() {
  await connectDB();
  const settings = await getSiteSettings();
  return Response.json({ settings });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  try {
    const body = z
      .object({
        siteName: z.string().optional(),
        phone: z.string().optional(),
        hospitalPhone: z.string().optional(),
        address: z.string().optional(),
        heroEyebrow: z.string().optional(),
        heroTitle: z.string().optional(),
        heroSubtitle: z.string().optional(),
        consultLabel: z.string().optional(),
        consultTitle: z.string().optional(),
        consultLead: z.string().optional(),
        consultName: z.string().optional(),
        consultPhone: z.string().optional(),
        consultSubmit: z.string().optional(),
        notice: z.string().optional(),
        aboutTitle: z.string().optional(),
        aboutBody: z.string().optional(),
        aboutImageUrl: z.string().max(2000).optional(),
        locationMapUrl: z.string().max(2000).optional(),
        locLabel: z.string().optional(),
        locTitle: z.string().optional(),
        locLead: z.string().optional(),
        locAddressLabel: z.string().optional(),
        locAddressLine1: z.string().optional(),
        locAddressLine2: z.string().optional(),
        locZip: z.string().optional(),
        locHallPhone: z.string().optional(),
        locHospitalPhone: z.string().optional(),
        locCallLabel: z.string().optional(),
        locCopyLabel: z.string().optional(),
        locOpenMapLabel: z.string().optional(),
        locNote: z.string().optional(),
        locInquiry: z.string().optional(),
        locConsultLabel: z.string().optional(),
        locSubwayTitle: z.string().optional(),
        locSubwayL1: z.string().optional(),
        locSubwayL2: z.string().optional(),
        locBusTitle: z.string().optional(),
        locBusL1: z.string().optional(),
        locBusL2: z.string().optional(),
        locBusL3: z.string().optional(),
        locCarTitle: z.string().optional(),
        locCarL1: z.string().optional(),
        locCarL2: z.string().optional(),
        locParkingTitle: z.string().optional(),
        locParkingL1: z.string().optional(),
        locParkingL2: z.string().optional(),
        facebookUrl: z.string().optional(),
        instagramUrl: z.string().optional(),
        youtubeUrl: z.string().optional(),
        naverBlogUrl: z.string().optional(),
        heroImageUrl: heroImageUrlZod,
        fontSizePercent: z.number().min(50).max(200).optional(),
        slotStyles: cmsSlotStylesZod,
        ...visualStyleZodShape,
      })
      .parse(await request.json());

    await connectDB();
    const previous = await SiteSettings.findOne({ key: "main" });
    const previousPlain =
      (previous?.toObject() as Record<string, unknown> | undefined) || {};
    const settings = await SiteSettings.findOneAndUpdate(
      { key: "main" },
      { $set: body },
      { upsert: true, new: true }
    );
    const plain = settings.toObject() as Record<string, unknown>;
    // 바뀐 필드만 번역하고 나머지는 기존 번역 재사용 (저장 속도)
    const fields: Record<string, string> = {};
    for (const key of SETTINGS_TRANSLATABLE_KEYS) {
      const value = String(plain[key] ?? "");
      if (!value.trim()) continue;
      if (String(previousPlain[key] ?? "").trim() !== value.trim()) {
        fields[key] = value;
      }
    }
    const fresh = await translateFieldMap(fields);
    const translations = {
      en: {
        ...((previousPlain.translations as { en?: Record<string, string> })?.en ?? {}),
        ...fresh.en,
      } as Record<string, string>,
      zh: {
        ...((previousPlain.translations as { zh?: Record<string, string> })?.zh ?? {}),
        ...fresh.zh,
      } as Record<string, string>,
    };
    // 비워진(기본값 복구) 필드는 이전 번역도 함께 제거
    for (const key of SETTINGS_TRANSLATABLE_KEYS) {
      if (!String(plain[key] ?? "").trim()) {
        delete translations.en[key];
        delete translations.zh[key];
      }
    }
    const updated = await SiteSettings.findOneAndUpdate(
      { key: "main" },
      { $set: { translations } },
      { new: true }
    );
    return Response.json({ ok: true, settings: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return jsonError("입력값을 확인해 주세요.");
    console.error(error);
    return jsonError("설정 저장에 실패했습니다.", 500);
  }
}

export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);
  await connectDB();
  await SiteSettings.deleteOne({ key: "main" });
  const settings = await getSiteSettings();
  return Response.json({ ok: true, settings });
}
