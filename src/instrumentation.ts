export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { regenerateAllTranslations } = await import("@/lib/i18n/backfill");
  void regenerateAllTranslations(false).catch((error) => {
    console.error("regenerateAllTranslations failed", error);
  });

  // funein→DB는 페이지 로드와 분리해 1분마다 백그라운드 동기화
  const { startFuneinSyncScheduler } = await import(
    "@/lib/funein-sync-scheduler"
  );
  startFuneinSyncScheduler();
}
