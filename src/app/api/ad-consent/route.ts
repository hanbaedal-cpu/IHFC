import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { jsonError } from "@/lib/utils";
import {
  smsReceiveStatus,
  smsReceiveStatusLabel,
} from "@/lib/ad-consent";

export const runtime = "nodejs";

/** 문자 수신 현황 요약 + 목록 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return jsonError("권한이 없습니다.", 401);

  await connectDB();
  const items = await FuneralLeader.find({ active: true })
    .sort({ name: 1, createdAt: -1 })
    .lean();

  let pending = 0;
  let agreed = 0;
  let declined = 0;
  let blocked = 0;

  const list = items.map((item) => {
    const status = smsReceiveStatus({
      adConsent: item.adConsent as boolean | null,
      smsBlocked: item.smsBlocked,
    });
    if (status === "blocked") blocked += 1;
    else if (status === "pending") pending += 1;
    else if (status === "agreed") agreed += 1;
    else declined += 1;

    return {
      _id: String(item._id),
      name: item.name,
      phone: item.phone,
      company: item.company || "",
      adConsent: item.adConsent ?? null,
      adConsentAt: item.adConsentAt || null,
      adConsentSource: item.adConsentSource || "",
      adConsentRequestedAt: item.adConsentRequestedAt || null,
      smsBlocked: !!item.smsBlocked,
      smsBlockedAt: item.smsBlockedAt || null,
      smsBlockedSource: item.smsBlockedSource || "",
      smsBlockedSyncedAt: item.smsBlockedSyncedAt || null,
      status,
      statusLabel: smsReceiveStatusLabel(status),
    };
  });

  return Response.json({
    items: list,
    summary: {
      total: list.length,
      pending,
      agreed,
      declined,
      blocked,
      notAgreed: pending + declined,
    },
  });
}
