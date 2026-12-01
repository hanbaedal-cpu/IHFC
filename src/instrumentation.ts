export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { regenerateAllTranslations } = await import("@/lib/i18n/backfill");
  void regenerateAllTranslations(false).catch((error) => {
    console.error("regenerateAllTranslations failed", error);
  });
}