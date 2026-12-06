import { formatKstSlashDateTime } from "@/lib/time";
import { shortRoomLabel } from "@/lib/room-labels";
import { t } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import type { StatusViewerRoom } from "@/components/home/StatusViewerModal";

function familyLines(
  familyText: string | undefined,
  hostName: string,
  hostLabel: string
) {
  const raw = familyText?.trim();
  if (!raw) {
    const host = (hostName || "").trim();
    if (!host) return [] as { relation: string; names: string }[];
    return [{ relation: hostLabel, names: host }];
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

function undecided(locale: Locale) {
  return t(locale, "status.undecided");
}

function displayOrUndecided(value: string | undefined, locale: Locale) {
  const trimmed = value?.trim();
  return trimmed || undecided(locale);
}

type Props = {
  room: StatusViewerRoom;
  locale: Locale;
  siteName?: string;
  /** 모달 헤더 id (접근성) */
  titleId?: string;
  className?: string;
};

/** funein 스타일 추모 카드 (모바일 목록·상세 모달 공통) */
export function StatusViewerMemorialCard({
  room,
  locale,
  siteName,
  titleId,
  className = "",
}: Props) {
  const hostLabel = t(locale, "status.family.host");
  const brand = siteName?.trim() || t(locale, "defaults.siteName");

  return (
    <article
      className={`fv-memorial-card${className ? ` ${className}` : ""}${
        room.isPast ? " is-past" : ""
      }`}
    >
      <div className="fv-modal-ribbon" id={titleId}>
        {shortRoomLabel(room.roomName)}
      </div>
      <div className="fv-modal-body">
        <div className="fv-modal-profile">
          <div className="fv-modal-photo">
            {room.deceasedPhotoUrl?.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={room.deceasedPhotoUrl} alt={room.deceasedName} />
            ) : (
              <div className="fv-modal-photo-empty">
                <span>{t(locale, "status.restInPeace")}</span>
              </div>
            )}
          </div>
          <div className="fv-modal-name">
            <span className="fv-modal-go">故</span>
            <strong>{room.deceasedName}</strong>
          </div>
        </div>

        <div className="fv-modal-host">
          {familyLines(room.familyText, room.hostName, hostLabel).map(
            (line, index) => (
              <p key={`${room.id}-f-${index}`}>
                {line.relation ? (
                  <span className="fv-modal-host-rel">{line.relation}</span>
                ) : null}
                <span className="fv-modal-host-name">{line.names}</span>
              </p>
            )
          )}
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
            {formatKstSlashDateTime(room.encoffinAt || room.startAt) ||
              undecided(locale)}
          </strong>
        </div>
        <div className="fv-modal-meta-row">
          <span>
            {t(locale, "status.meta.farewell")}
            <small>({t(locale, "status.meta.farewellHan")})</small>
          </span>
          <strong>
            {formatKstSlashDateTime(room.farewellAt || room.endAt) ||
              undecided(locale)}
          </strong>
        </div>
        <div className="fv-modal-meta-row">
          <span>
            {t(locale, "status.meta.place")}
            <small>({t(locale, "status.meta.placeHan")})</small>
          </span>
          <strong>{displayOrUndecided(room.burialPlace, locale)}</strong>
        </div>
      </div>
    </article>
  );
}