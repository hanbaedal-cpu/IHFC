"use client";

import type { ReactNode } from "react";

export function CmsEditorStage({
  preview,
  panel,
}: {
  preview: ReactNode;
  panel: ReactNode;
}) {
  return (
    <div className="cms-workbench-stage">
      <div className="cms-workbench-canvas">{preview}</div>
      {panel}
    </div>
  );
}