"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarBoard, type CalendarRoom } from "@/components/CalendarBoard";
import {
  ROOM_OPTIONS,
  ROOM_STATUS_LABEL,
  deriveRoomStatus,
  roomColor,
} from "@/lib/rooms";
import { occupancyStartAt } from "@/lib/room-schedule";
import { formatKstDateTime, formatKstMonthDayTime } from "@/lib/time";

function occupancyStartMs(room: {
  startAt: string;
  encoffinAt?: string;
}) {
  return occupancyStartAt(room)?.getTime() ?? new Date(room.startAt).getTime();
}

function sameInstant(
  a?: Date | string | null,
  b?: Date | string | null
) {
  if (a == null || a === "" || b == null || b === "") return false;
  const ta = new Date(a).getTime();
  const tb = new Date(b).getTime();
  return !Number.isNaN(ta) && !Number.isNaN(tb) && Math.abs(ta - tb) < 60_000;
}

/** 카드용: 입실=입관이면 한 줄만 표시 */
function scheduleLines(room: {
  startAt: string;
  encoffinAt?: string;
  farewellAt?: string;
  endAt: string;
}) {
  const enter = room.startAt;
  const encoffin = room.encoffinAt || room.startAt;
  const farewell = room.farewellAt || room.endAt;
  const enterSameEncoffin = sameInstant(enter, encoffin);
  const lines: { label: string; value: string }[] = [];
  if (!enterSameEncoffin) {
    lines.push({ label: "입실", value: formatKstMonthDayTime(enter) });
  }
  lines.push({
    label: enterSameEncoffin ? "입실·입관" : "입관",
    value: formatKstMonthDayTime(encoffin),
  });
  lines.push({ label: "발인", value: formatKstMonthDayTime(farewell) });
  return lines;
}

type Room = CalendarRoom & {
  hostName: string;
  burialPlace?: string;
  encoffinAt?: string;
  farewellAt?: string;
  publicNote?: string;
  deceasedPhotoUrl?: string;
  familyText?: string;
};

function RoomChip({ name }: { name: string }) {
  const c = roomColor(name);
  return (
    <span
      className="room-chip"
      style={{ background: c.bg, borderColor: c.border }}
      aria-hidden="true"
    />
  );
}

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [viewRoom, setViewRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  async function load() {
    try {
      await fetch("/api/rooms/funein-sync", { method: "POST" });
    } catch {
      /* 동기화 실패해도 기존 목록은 표시 */
    }
    const res = await fetch("/api/rooms?calendar=1");
    const data = await res.json();
    setRooms(data.items || []);
  }

  useEffect(() => {
    const first = setTimeout(() => {
      load().catch(() => setError("빈소 일정을 불러오지 못했습니다."));
      setNow(Date.now());
    }, 0);
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!viewRoom) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setViewRoom(null);
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [viewRoom]);

  const shown = useMemo(() => {
    const at = new Date(now);
    return rooms.map((room) => ({
      ...room,
      status: deriveRoomStatus(
        new Date(occupancyStartMs(room)).toISOString(),
        room.farewellAt || room.endAt,
        at
      ),
    }));
  }, [rooms, now]);

  /** 빈소별 오늘 현황 (점유: 입실~발인) */
  const board = useMemo(() => {
    return ROOM_OPTIONS.map((name) => {
      const mine = shown
        .filter((r) => r.roomName === name && r.status !== "closed")
        .map((r) => ({
          ...r,
          s: occupancyStartMs(r),
          e: new Date(r.farewellAt || r.endAt).getTime(),
        }))
        .sort((a, b) => a.s - b.s);
      const current = now ? mine.find((r) => r.s <= now && now < r.e) : undefined;
      const next = now
        ? mine.find((r) => r.s > now && r.id !== current?.id)
        : undefined;
      return { name, current, next };
    });
  }, [shown, now]);

  const viewModal = viewRoom
    ? createPortal(
        <div
          className="admin-gallery-modal-backdrop"
          role="presentation"
          onClick={() => setViewRoom(null)}
        >
          <div
            className="admin-gallery-modal room-modal"
            role="dialog"
            aria-modal="true"
            aria-label="빈소 상세"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-gallery-modal-title">
              <h2>빈소 상세</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setViewRoom(null)}
              >
                닫기
              </button>
            </div>
            <dl className="room-view-grid">
              <dt>빈소</dt>
              <dd>
                <RoomChip name={viewRoom.roomName} /> {viewRoom.roomName}
              </dd>
              <dt>상태</dt>
              <dd>
                <span className={`badge ${viewRoom.status}`}>
                  {ROOM_STATUS_LABEL[viewRoom.status] || viewRoom.status}
                </span>
              </dd>
              {sameInstant(
                viewRoom.startAt,
                viewRoom.encoffinAt || viewRoom.startAt
              ) ? (
                <>
                  <dt>입실·입관 일시</dt>
                  <dd>
                    {formatKstDateTime(viewRoom.encoffinAt || viewRoom.startAt)}
                  </dd>
                </>
              ) : (
                <>
                  <dt>입실 일시</dt>
                  <dd>{formatKstDateTime(viewRoom.startAt)}</dd>
                  <dt>입관 일시</dt>
                  <dd>
                    {formatKstDateTime(viewRoom.encoffinAt || viewRoom.startAt)}
                  </dd>
                </>
              )}
              <dt>발인 일시</dt>
              <dd>{formatKstDateTime(viewRoom.farewellAt || viewRoom.endAt)}</dd>
              <dt>고인명</dt>
              <dd>{viewRoom.deceasedName || "-"}</dd>
              <dt>상주명</dt>
              <dd>{viewRoom.hostName || "-"}</dd>
              <dt>장지</dt>
              <dd>{viewRoom.burialPlace || "-"}</dd>
              <dt>유가족</dt>
              <dd style={{ whiteSpace: "pre-line" }}>
                {viewRoom.familyText || "-"}
              </dd>
              <dt>고인 사진</dt>
              <dd>
                {viewRoom.deceasedPhotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewRoom.deceasedPhotoUrl}
                    alt=""
                    style={{ width: 72, height: "auto" }}
                  />
                ) : (
                  "-"
                )}
              </dd>
              <dt>공개 메모</dt>
              <dd>{viewRoom.publicNote || "-"}</dd>
            </dl>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div>
      <div className="admin-gallery-head">
        <div>
          <h1>빈소 일정표</h1>
        </div>
      </div>
      <p style={{ color: "var(--muted)" }}>
        빈소 일정은 페이지를 열 때 funein에서 자동으로 가져옵니다. 공개 뷰어의 입관/발인과
        manage2 현황판의 입실·입관·발인을 반영하며, 여기서는 조회만 합니다.
      </p>

      {error && <div className="msg err">{error}</div>}
      {viewModal}

      <div className="room-board">
        {board.map(({ name, current, next }) => {
          const focus = current || next;
          const lines = focus ? scheduleLines(focus) : [];
          const farewellLabel =
            lines.find((line) => line.label === "발인")?.value || "";
          return (
            <div
              key={name}
              className={`room-board-card ${current ? "busy" : "free"}`}
              title={
                current
                  ? `${name}은(는) 발인 일시(${farewellLabel}) 전까지 사용 중입니다.`
                  : undefined
              }
            >
              <div className="room-board-name">
                <RoomChip name={name} /> {name}
              </div>
              {current ? (
                <>
                  <div className="room-board-state">
                    {ROOM_STATUS_LABEL[current.status] || "사용 중"}
                  </div>
                  <div className="room-board-sub">故 {current.deceasedName}</div>
                </>
              ) : (
                <div className="room-board-state">비어 있음</div>
              )}
              {focus ? (
                <div className="room-board-times">
                  {!current && next ? (
                    <div className="room-board-sub room-board-next-label">
                      다음 일정
                    </div>
                  ) : null}
                  {lines.map((line) => (
                    <div key={line.label} className="room-board-sub">
                      {line.label} {line.value}
                    </div>
                  ))}
                  {current && next ? (
                    <div className="room-board-sub room-board-next-label">
                      다음 입실{" "}
                      {formatKstMonthDayTime(
                        occupancyStartAt(next) || next.startAt
                      )}
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="room-board-sub">예정된 일정 없음</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="panel">
        <div className="room-legend">
          {ROOM_OPTIONS.map((name) => (
            <span key={name} className="room-legend-item">
              <RoomChip name={name} />
              {name}
            </span>
          ))}
        </div>
        <CalendarBoard
          rooms={shown}
          onSelect={(room) => setViewRoom(room as Room)}
        />
      </div>
    </div>
  );
}
