import { SolapiMessageService } from "solapi";
import { connectDB } from "@/lib/mongodb";
import { FuneralLeader } from "@/models/FuneralLeader";
import { normalizePhone } from "@/lib/utils";

export type SolapiBlockEntry = {
  phone: string;
  at: Date | null;
  source: string;
};

function solapiClient() {
  const apiKey = process.env.SOLAPI_API_KEY;
  const apiSecret = process.env.SOLAPI_API_SECRET;
  if (!apiKey || !apiSecret) return null;
  return new SolapiMessageService(apiKey, apiSecret);
}

/** 솔라피 080 수신거부 + 수신거부 번호 목록 수집 */
export async function fetchSolapiBlockedPhones(): Promise<{
  mockMode: boolean;
  entries: SolapiBlockEntry[];
}> {
  const service = solapiClient();
  if (!service) {
    return { mockMode: true, entries: [] };
  }

  const map = new Map<string, SolapiBlockEntry>();
  const sender = (process.env.SOLAPI_SENDER || "0325000444").replace(/\D/g, "");

  // 080 수신거부
  let startKey: string | undefined;
  do {
    const res = await service.getBlacks({
      limit: 100,
      startKey,
      ...(sender ? { senderNumber: sender } : {}),
    });
    for (const row of res.blackList || []) {
      const phone = normalizePhone(row.recipientNumber || "");
      if (phone.length < 10) continue;
      map.set(phone, {
        phone,
        at: row.dateCreated ? new Date(row.dateCreated) : null,
        source: "solapi_denial",
      });
    }
    startKey = res.nextKey || undefined;
  } while (startKey);

  // 수신거부 번호(그룹)
  startKey = undefined;
  do {
    const res = await service.getBlockNumbers({ limit: 100, startKey });
    for (const row of res.blockNumbers || []) {
      const phone = normalizePhone(row.phoneNumber || "");
      if (phone.length < 10) continue;
      if (map.has(phone)) continue;
      map.set(phone, {
        phone,
        at: row.dateCreated ? new Date(row.dateCreated) : null,
        source: "solapi_block",
      });
    }
    startKey = res.nextKey || undefined;
  } while (startKey);

  return { mockMode: false, entries: Array.from(map.values()) };
}

/**
 * 솔라피 차단 목록 → FuneralLeader.smsBlocked 반영
 * - 목록에 있으면 차단 ON
 * - 이전에 차단이었는데 목록에 없으면 OFF
 */
function friendlySolapiBlockError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error || "");
  if (/block:read/i.test(raw) || /권한이 없습니다/i.test(raw)) {
    return (
      "솔라피 API Key에「수신거부·차단 조회(block:read)」권한이 없습니다. " +
      "솔라피 콘솔 → 개발 → API Key에서 해당 권한이 포함된 키를 새로 만든 뒤 " +
      "서버 환경변수 SOLAPI_API_KEY / SOLAPI_API_SECRET을 교체해 주세요."
    );
  }
  return raw || "수신차단 동기화에 실패했습니다.";
}

export async function syncSolapiBlocksToLeaders() {
  let fetched: Awaited<ReturnType<typeof fetchSolapiBlockedPhones>>;
  try {
    fetched = await fetchSolapiBlockedPhones();
  } catch (error) {
    throw new Error(friendlySolapiBlockError(error));
  }
  const { mockMode, entries } = fetched;
  await connectDB();

  if (mockMode) {
    const blocked = await FuneralLeader.countDocuments({
      active: true,
      smsBlocked: true,
    });
    return {
      mockMode: true as const,
      solapiCount: 0,
      matched: 0,
      cleared: 0,
      blocked,
      message:
        "솔라피 키가 없어 동기화하지 않았습니다. 기존 DB 차단 표시만 유지합니다.",
    };
  }

  const blockedPhones = new Set(entries.map((e) => e.phone));
  const now = new Date();
  const byPhone = new Map(entries.map((e) => [e.phone, e]));

  const leaders = await FuneralLeader.find({ active: true })
    .select({ _id: 1, phone: 1, smsBlocked: 1 })
    .lean();

  const toBlock: { id: string; entry: SolapiBlockEntry }[] = [];
  const toClear: string[] = [];

  for (const leader of leaders) {
    const phone = normalizePhone(leader.phone);
    const entry = byPhone.get(phone);
    if (entry) {
      toBlock.push({ id: String(leader._id), entry });
    } else if (leader.smsBlocked) {
      toClear.push(String(leader._id));
    }
  }

  const ops = [
    ...toBlock.map(({ id, entry }) => ({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            smsBlocked: true,
            smsBlockedAt: entry.at || now,
            smsBlockedSource: entry.source,
            smsBlockedSyncedAt: now,
          },
        },
      },
    })),
    ...toClear.map((id) => ({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            smsBlocked: false,
            smsBlockedSource: "",
            smsBlockedSyncedAt: now,
          },
          $unset: { smsBlockedAt: 1 },
        },
      },
    })),
  ];

  if (ops.length) {
    await FuneralLeader.bulkWrite(ops);
  }

  return {
    mockMode: false as const,
    solapiCount: blockedPhones.size,
    matched: toBlock.length,
    cleared: toClear.length,
    blocked: toBlock.length,
    message: `솔라피 차단 ${blockedPhones.size}건 조회 → 명단 매칭 ${toBlock.length}건, 해제 ${toClear.length}건`,
  };
}
