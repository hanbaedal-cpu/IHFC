"use client";

import { useState } from "react";
import { formatKstSlashDateTime } from "@/lib/time";
import { shortRoomLabel } from "@/lib/room-labels";
import { t } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import {
  StatusViewerModal,
  type StatusViewerRoom,
} from "@/components/home/StatusViewerModal";

export type { StatusViewerRoom };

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

function firstFamilyLine(
  familyText: string | undefined,
  hostName: string,
  hostLabel: string
) {
  const raw = familyText?.trim();
  const lines = raw
    ? raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const match = line.match(/^(\S+)\s+(.+)$/);
          if (match) return { relation: match[1], names: match[2] };
          return { relation: "", names: line };
        })
    : hostName.trim()
      ? [{ relation: hostLabel, names: hostName.trim() }]
      : [];
  if (lines.length === 0) return null;
  const first = lines[0];
  const firstName = first.names.split(",")[0]?.trim() || first.names;
  return { relation: first.relation || hostLabel, names: firstName };
}

export function StatusViewerTable({
  rooms,
  locale,
  emptyLabel,
  siteName,
}: Props) {
  const hostLabel = t(locale, "status.family.host");
  const [selected, setSelected] = useState<StatusViewerRoom | null>(null);

  return (
    <>
      <div className="fv-table-wrap">
        <table className="fv-table">
          <colgroup>
            <col className="fv-col-binso" />
            <col className="fv-col-pics" />
            <col className="fv-col-family" />
            <col className="fv-col-jangji" />
            <col className="fv-col-encoffin" />
            <col className="fv-col-farewell" />
            <col className="fv-col-action" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="fv-th fv-binso">
                <span className="fv-th-desk">
                  {t(locale, "status.col.binso")}
                  <br />
                  {t(locale, "status.col.deceasedName")}
                </span>
                <span className="fv-th-mb fv-th-mb-stack">
                  {t(locale, "status.col.binso")}
                  <br />
                  {t(locale, "status.col.deceasedName")}
                </span>
              </th>
              <th scope="col" className="fv-th fv-pics">
                <span className="fv-th-desk">
                  {t(locale, "status.col.photoPrefix")}
                  {t(locale, "status.col.photoShort") ? (
                    <>
                      <br className="fv-mb-br" />
                      {t(locale, "status.col.photoShort")}
                    </>
                  ) : null}
                </span>
                <span className="fv-th-mb">
                  {t(locale, "status.col.photoShort") ||
                    t(locale, "status.col.photo")}
                </span>
              </th>
              <th scope="col" className="fv-th fv-family">
                {t(locale, "status.col.family")}
              </th>
              <th scope="col" className="fv-th fv-jangji">
                {t(locale, "status.col.place")}
              </th>
              <th scope="col" className="fv-th fv-encoffin">
                {t(locale, "status.meta.encoffin")}
              </th>
              <th scope="col" className="fv-th fv-farewell">
                {t(locale, "status.meta.farewell")}
              </th>
              <th scope="col" className="fv-th fv-action">
                <span className="fv-th-desk">{t(locale, "status.detail")}</span>
                <span className="fv-th-mb">
                  {t(locale, "status.detailShort")}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rooms.length === 0 && (
              <tr>
                <td colSpan={7}>{emptyLabel}</td>
              </tr>
            )}
            {rooms.map((room) => {
              const entrance = formatKstSlashDateTime(
                room.encoffinAt || room.startAt
              );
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
                >
                  <td className="fv-binso">
                    <span className="fv-binso-cell">
                      <span className="fv-relation">{shortName}</span>
                      <span className="fv-binso-name">{room.deceasedName}</span>
                    </span>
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
                  <td className="fv-encoffin">
                    <span className="fv-time-line">{entrance || "-"}</span>
                  </td>
                  <td className="fv-farewell">
                    <span className="fv-time-line">{farewell || "-"}</span>
                  </td>
                  <td className="fv-action">
                    <button
                      type="button"
                      className="fv-detail-btn"
                      onClick={() => setSelected(room)}
                    >
                      <span className="fv-detail-label-desk">
                        {t(locale, "status.detail")}
                      </span>
                      <span className="fv-detail-label-mb">
                        {t(locale, "status.detailShort")}
                      </span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected ? (
        <StatusViewerModal
          room={selected}
          locale={locale}
          siteName={siteName}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}