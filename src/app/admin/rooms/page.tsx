"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { CalendarBoard, type CalendarRoom } from "@/components/CalendarBoard";
import {
  StatusViewerModal,
  type StatusViewerRoom,
} from "@/components/home/StatusViewerModal";
import {
  ROOM_OPTIONS,
  ROOM_STATUS_LABEL,
  deriveRoomStatus,
  roomColor,
} from "@/lib/rooms";
import { occupancyStartAt } from "@/lib/room-schedule";
import { formatKstMonthDayTime } from "@/lib/time";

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

function toViewerRoom(room: Room): StatusViewerRoom {
  return {
    id: room.id,
    roomName: room.roomName || "",
    deceasedName: room.deceasedName || "",
    hostName: room.hostName || "",
    burialPlace: room.burialPlace || "",
    deceasedPhotoUrl: room.deceasedPhotoUrl || "",
    familyText: room.familyText || "",
    startAt: room.startAt,
    encoffinAt: room.encoffinAt || room.startAt,
    farewellAt: room.farewellAt || room.endAt,
    endAt: room.endAt,
  };
}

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
  const [viewRoom, setViewRoom] = useState<StatusViewerRoom | null>(null);
  const [error, setError] = useState("");
  const [syncNote, setSyncNote] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const closeView = useCallback(() => setViewRoom(null), []);

  const openViewer = useCallback((room: Room) => {
    setViewRoom(toViewerRoom(room));
  }, []);

  async function load(force = false, syncPast = false) {
    try {
      await fetch(
        force ? "/api/rooms/funein-sync?force=1" : "/api/rooms/funein-sync",
        { method: "POST" }
      );
    } catch {
      /* 현황판 동기화 실패해도 기존 목록은 표시 */
    }
    if (syncPast) {
      try {
        const pastRes = await fetch("/api/rooms/funein-past-sync?force=1", {
          method: "POST",
        });
        if (pastRes.ok) {
          const sync = await pastRes.json();
          const pastNotes = Array.isArray(sync.pastNotes) ? sync.pastNotes : [];
          const monthLines = pastNotes.filter((n: string) =>
            /^\d{4}-\d{2}:/.test(n)
          );
          if (typeof sync.pastFetched === "number") {
            setSyncNote(
              monthLines.length
                ? `지난상가 ${sync.pastFetched}건 · ${monthLines.slice(0, 5).join(" · ")}`
                : `지난상가 ${sync.pastFetched}건${
                    sync.pastCreated ? ` (신규 ${sync.pastCreated})` : ""
                  }`
            );
          } else if (sync.errors?.length) {
            setSyncNote(String(sync.errors[0]));
          }
        } else if (pastRes.status >= 400) {
          const body = await pastRes.json().catch(() => null);
          if (body?.errors?.[0] || body?.error) {
            setSyncNote(String(body.errors?.[0] || body.error));
          }
        }
      } catch {
        /* 지난상가 실패해도 현황은 표시 */
      }
    }
    const res = await fetch("/api/rooms?calendar=1", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(res.status === 401 ? "로그인이 필요합니다." : "목록 조회 실패");
    }
    const data = await res.json();
    setRooms(Array.isArray(data.items) ? data.items : []);
    setError("");
  }

  // 상세 모달이 열려 있으면 폴링을 멈춰 조회가 끊기지 않게 한다.
  useEffect(() => {
    if (viewRoom) return;
    let cancelled = false;
    let first = true;
    async function tick() {
      if (cancelled) return;
      setNow(Date.now());
      try {
        await load(first, first);
        first = false;
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "빈소 일정을 불러오지 못했습니다."
          );
        }
      }
    }
    tick();
    const timer = setInterval(tick, 5_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [viewRoom]);

  const shown = useMemo(() => {
    const at = new Date(now);
    return rooms.map((room) => {
      const farewell = room.farewellAt || room.endAt;
      const derived = deriveRoomStatus(
        new Date(occupancyStartMs(room)).toISOString(),
        farewell,
        at
      );
      // 동기화로 종료된 기록·발인 경과 건은 달력에 회색으로 유지
      const status =
        room.status === "closed" || derived === "closed" ? "closed" : derived;
      return {
        ...room,
        endAt: farewell,
        status,
      };
    });
  }, [rooms, now]);

  /** 빈소·무빈소·가족장별 오늘 현황 (점유: 입실~발인) */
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

  return (
    <div>
      <div className="admin-gallery-head">
        <div>
          <h1>빈소 일정표</h1>
        </div>
      </div>
      {error && <div className="msg err">{error}</div>}
      {syncNote ? <div className="msg">{syncNote}</div> : null}
      {viewRoom ? (
        <StatusViewerModal
          room={viewRoom}
          locale="ko"
          onClose={closeView}
        />
      ) : null}

      <div className="room-board">
        {board.map(({ name, current, next }) => {
          const focus = current || next;
          const lines = focus ? scheduleLines(focus) : [];
          const color = roomColor(name);
          const farewellLabel =
            lines.find((line) => line.label === "발인")?.value || "";
          return (
            <button
              key={name}
              type="button"
              className={`room-board-card ${current ? "busy" : "free"}`}
              style={
                {
                  ["--room-bg"]: color.bg,
                  ["--room-border"]: color.border,
                  ["--room-text"]: color.text,
                } as CSSProperties
              }
              disabled={!focus}
              title={
                current
                  ? `${name}은(는) 발인 일시(${farewellLabel}) 전까지 사용 중입니다.`
                  : focus
                    ? `${name} 상세 보기`
                    : undefined
              }
              onClick={() => {
                if (focus) openViewer(focus);
              }}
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
            </button>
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
          onSelect={(room) => {
            const full =
              shown.find((r) => r.id === room.id) ||
              rooms.find((r) => r.id === room.id);
            if (full) openViewer(full);
          }}
        />
      </div>
    </div>
  );
}
