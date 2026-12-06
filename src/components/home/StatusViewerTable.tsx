import { formatKstSlashDateTime } from "@/lib/time";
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

export function StatusViewerTable({ rooms, locale, emptyLabel }: Props) {
  const hostLabel = t(locale, "status.family.host");

  return (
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
            const lines = familyLines(
              room.familyText,
              room.hostName,
              hostLabel
            );
            const photo = room.deceasedPhotoUrl?.trim();

            return (
              <tr
                key={room.id}
                className={room.isPast ? "is-past" : undefined}
              >
                <td className="fv-binso">
                  <span className="fv-relation">{room.roomName}</span>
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
                  {lines.length === 0
                    ? "-"
                    : lines.map((line, index) => (
                        <span key={`${room.id}-f-${index}`}>
                          {line.relation ? (
                            <span className="fv-relation">
                              {padRelation(line.relation)}
                            </span>
                          ) : null}
                          {line.relation ? "\u00A0" : null}
                          {line.names}
                          <br />
                        </span>
                      ))}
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
  );
}
