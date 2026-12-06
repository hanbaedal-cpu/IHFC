import { hasFuneinCredentials, syncRoomsFromFunein } from "@/lib/funein-sync";
import { invalidatePublicRoomsCache } from "@/lib/public-rooms";

/** funein→DB 빈소 현황 백그라운드 동기화 주기 */
export const FUNEIN_DB_SYNC_MS = 60_000;

let started = false;
let timer: ReturnType<typeof setInterval> | null = null;

async function tick() {
  if (!hasFuneinCredentials()) return;
  try {
    const result = await syncRoomsFromFunein();
    if (result.skipped) return;
    if (!result.ok) {
      console.error("[funein-sync-scheduler]", result.errors?.join("; ") || "sync failed");
      return;
    }
    if (result.created || result.updated || result.closed) {
      invalidatePublicRoomsCache();
      console.info(
        `[funein-sync-scheduler] created=${result.created} updated=${result.updated} closed=${result.closed}`
      );
    }
  } catch (err) {
    console.error("[funein-sync-scheduler]", err);
  }
}

/**
 * 서버 프로세스에서 1분마다 funein→DB 동기화.
 * 페이지 요청과 분리해 빈소현황·일정표·정산 조회는 MongoDB만 읽게 한다.
 */
export function startFuneinSyncScheduler() {
  if (started) return;
  if (process.env.FUNEIN_SYNC_SCHEDULER === "0") return;
  started = true;

  // 기동 직후 한 번, 이후 1분마다
  void tick();
  timer = setInterval(() => {
    void tick();
  }, FUNEIN_DB_SYNC_MS);

  if (typeof timer.unref === "function") {
    timer.unref();
  }
}
