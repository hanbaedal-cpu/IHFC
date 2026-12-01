export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureTranslationCache } = await import("@/lib/i18n/warm");
  void ensureTranslationCache().catch((error) => {
    console.error("ensureTranslationCache failed", error);
  });
}