"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { formatKstSlashDateTime } from "@/lib/time";
import { shortRoomLabel } from "@/lib/room-labels";
import { t } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

export type StatusViewerRoom = {
  id: string;
  roomName: string;
  deceasedName: string;
  hostName: string;
  burialPlace?: string;
  deceasedPhotoUrl?: string;
  familyText?: string;
  startAt?: Date | string | null;
  farewellAt?: Date | string | null;
  endAt?: Date | string | null;
  isPast?: boolean;
};

type Props = {
  rooms: StatusViewerRoom[];
  locale: Locale;
  emptyLabel: string;
  siteName?: string;
};

function padRelation(relation: string) {
  const trimmed = relation.trim();
  if (!trimmed) return "";
  if (trimmed.length >= 4) return trimmed;
  if (trimmed.length === 3) return `\u00A0${trimmed}\u00A0`;
  if (trimmed.length === 2) return `\u00A0\u00A0${trimmed}\u00A0\u00A0`;
  return `\u00A0\u00A0\u00A0\u00A0${trimmed}\u00A0\u00A0\u00A0\u00A0`;
}

function familyLines(
  familyText: string | undefined,
  hostName: string,
  hostLabel: string
) {
  const raw = familyText?.trim();
  if (!raw) {
    if (!hostName.trim()) return [] as { relation: string; names: string }[];
    return [{ relation: hostLabel, names: hostName.trim() }];
  }
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(\S+)\s+(.+)$/);
      if (match) return { relation: match[1], names: match[2] };
      return { relation: "", names: line };
    });
}

function firstFamilyLine(
  familyText: string | undefined,
  hostName: string,
  hostLabel: string
) {
  const lines = familyLines(familyText, hostName, hostLabel);
  if (lines.length === 0) return null;
  const first = lines[0];
  const firstName = first.names.split(",")[0]?.trim() || first.names;
  return { relation: first.relation || hostLabel, names: firstName };
}

function undecided(locale: Locale) {
  return t(locale, "status.undecided");
}

function displayOrUndecided(value: string | undefined, locale: Locale) {
  const trimmed = value?.trim();
  return trimmed || undecided(locale);
}

export function StatusViewerTable({
  rooms,
  locale,
  emptyLabel,
  siteName,
}: Props) {
  const hostLabel = t(locale, "status.family.host");
  const [selected, setSelected] = useState<StatusViewerRoom | null>(null);
  const titleId = useId();
  const canPortal = typeof document !== "undefined";

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [selected]);

  const brand =
    siteName?.trim() || t(locale, "defaults.siteName");

  return (
    <>
      <div className="fv-table-wrap">
        <table className="fv-table">
          <colgroup>
            <col className="fv-col-binso" />
            <col className="fv-col-pics" />
            <col className="fv-col-family" />
            <col className="fv-col-jangji" />
            <col className="fv-col-times" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="fv-th">
                {t(locale, "status.col.binso")}
                <br />
                {t(locale, "status.col.deceasedName")}
              </th>
              <th scope="col" className="fv-th fv-pics">
                {t(locale, "status.col.photoPrefix")}
                {t(locale, "status.col.photoShort") ? (
                  <>
                    <br className="fv-mb-br" />
                    {t(locale, "status.col.photoShort")}
                  </>
                ) : null}
              </th>
              <th scope="col" className="fv-th">
                {t(locale, "status.col.family")}
              </th>
              <th scope="col" className="fv-th">
                {t(locale, "status.col.place")}
              </th>
              <th scope="col" className="fv-th">
                {t(locale, "status.col.times")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rooms.length === 0 && (
              <tr>
                <td colSpan={5}>{emptyLabel}</td>
              </tr>
            )}
            {rooms.map((room) => {
              const entrance = formatKstSlashDateTime(room.startAt);
              const farewell = formatKstSlashDateTime(
                room.farewellAt || room.endAt
              );
              const line = firstFamilyLine(
                room.familyText,
                room.hostName,
                hostLabel
              );
              const photo = room.deceasedPhotoUrl?.trim();
              const shortName = shortRoomLabel(room.roomName);

              return (
                <tr
                  key={room.id}
                  className={`fv-row${room.isPast ? " is-past" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${shortName} ${room.deceasedName} ${t(locale, "status.detail")}`}
                  onClick={() => setSelected(room)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(room);
                    }
                  }}
                >
                  <td className="fv-binso">
                    <span className="fv-relation">{shortName}</span>
                    <br />
                    {room.deceasedName}
                  </td>
                  <td className="fv-pics">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" />
                    ) : null}
                  </td>
                  <td className="fv-family">
                    {line ? (
                      <>
                        {line.relation ? (
                          <span className="fv-relation">
                            {padRelation(line.relation)}
                          </span>
                        ) : null}
                        {line.relation ? "\u00A0" : null}
                        {line.names}
                      </>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="fv-jangji">{room.burialPlace || "-"}</td>
                  <td className="fv-times">
                    {entrance || "-"}
                    <br className="fv-mb-br" />
                    <br />
                    {farewell || "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {canPortal &&
        selected &&
        createPortal(
          <div
            className="fv-modal-backdrop"
            role="presentation"
            onClick={() => setSelected(null)}
          >
            <div
              className="fv-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="fv-modal-close"
                aria-label={t(locale, "status.close")}
                onClick={() => setSelected(null)}
              >
                ×
              </button>
              <div className="fv-modal-ribbon" id={titleId}>
                {shortRoomLabel(selected.roomName)}
              </div>
              <div className="fv-modal-body">
                <div className="fv-modal-profile">
                  <div className="fv-modal-photo">
                    {selected.deceasedPhotoUrl?.trim() ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selected.deceasedPhotoUrl}
                        alt={selected.deceasedName}
                      />
                    ) : (
                      <div className="fv-modal-photo-empty">
                        <span>{t(locale, "status.restInPeace")}</span>
                      </div>
                    )}
                  </div>
                  <div className="fv-modal-name">
                    <span className="fv-modal-go">故</span>
                    <strong>{selected.deceasedName}</strong>
                  </div>
                </div>

                <div className="fv-modal-host">
                  {(() => {
                    const line = firstFamilyLine(
                      selected.familyText,
                      selected.hostName,
                      hostLabel
                    );
                    if (!line) return null;
                    return (
                      <p>
                        <span className="fv-modal-host-rel">{line.relation}</span>
                        <span className="fv-modal-host-name">{line.names}</span>
                      </p>
                    );
                  })()}
                </div>

                <div className="fv-modal-brand">
                  <p>{brand}</p>
                </div>
              </div>
              <div className="fv-modal-meta">
                <div className="fv-modal-meta-row">
                  <span>
                    {t(locale, "status.meta.encoffin")}
                    <small>({t(locale, "status.meta.encoffinHan")})</small>
                  </span>
                  <strong>
                    {formatKstSlashDateTime(selected.startAt) ||
                      undecided(locale)}
                  </strong>
                </div>
                <div className="fv-modal-meta-row">
                  <span>
                    {t(locale, "status.meta.farewell")}
                    <small>({t(locale, "status.meta.farewellHan")})</small>
                  </span>
                  <strong>
                    {formatKstSlashDateTime(
                      selected.farewellAt || selected.endAt
                    ) || undecided(locale)}
                  </strong>
                </div>
                <div className="fv-modal-meta-row">
                  <span>
                    {t(locale, "status.meta.place")}
                    <small>({t(locale, "status.meta.placeHan")})</small>
                  </span>
                  <strong>
                    {displayOrUndecided(selected.burialPlace, locale)}
                  </strong>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
