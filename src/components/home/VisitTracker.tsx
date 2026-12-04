"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VID_COOKIE = "ihfc_vid";

function readOrCreateVisitorId() {
  const prefix = `${VID_COOKIE}=`;
  const found = document.cookie
    .split("; ")
    .find((part) => part.startsWith(prefix));
  if (found) return found.slice(prefix.length);
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  document.cookie = `${prefix}${id}; Max-Age=31536000; Path=/; SameSite=Lax`;
  return id;
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/api")) return;
    fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, visitorId: readOrCreateVisitorId() }),
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
