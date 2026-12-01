"use client";

import type { ReactNode } from "react";

type Props = {
  slotId: string;
  selected: boolean;
  onSelect: (slotId: string) => void;
  children: ReactNode;
  className?: string;
  as?: "div" | "span" | "section";
};

export function CmsEditableSlot({
  slotId,
  selected,
  onSelect,
  children,
  className = "",
  as: Tag = "div",
}: Props) {
  return (
    <Tag
      role="button"
      tabIndex={0}
      className={`cms-editable-slot${selected ? " is-selected" : ""}${className ? ` ${className}` : ""}`}
      data-slot={slotId}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(slotId);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(slotId);
        }
      }}
    >
      {children}
    </Tag>
  );
}