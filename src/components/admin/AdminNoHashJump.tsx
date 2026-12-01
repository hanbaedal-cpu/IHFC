"use client";

import { useEffect } from "react";

/** admin 해시 링크로 들어와도 최초 화면이 점프하지 않도록 */
export function AdminNoHashJump() {
  useEffect(() => {
    const { hash } = window.location;
    if (!hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
  return null;
}