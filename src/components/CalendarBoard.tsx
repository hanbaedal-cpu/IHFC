"use client";

/**
 * 달력은 브라우저 시간대가 아닌 KST(Asia/Seoul) 날짜 기준으로 계산한다.
 * 하루는 KST 달력 날짜(YYYY-MM-DD)로 다루고, 입실일 ~ 발인일(둘 다 포함)에
 * 주 단위로 이어진 바로 표시한다.
 */
import { useMemo, useState } from "react";
import { kstDateKey, kstYearMonth } from "@/lib/time";
import { roomColor } from "@/lib/rooms";
import { occupancyStartAt, roomFarewellAt } from "@/lib/room-schedule";

export type CalendarRoom = {
  id: string;
  roomName: string;
  deceasedName: string;
  /** 입실 */
  startAt: string;
  /** 입관 */
  encoffinAt?: string;
  /** 발인(레거시 endAt과 동일하게 둘 수 있음) */
  farewellAt?: string;
  endAt: string;
  status: string;
};

type DayCell = {
  key: string;
  day: number;
  muted: boolean;
  index: number;
};

type WeekSegment = {
  room: CalendarRoom;
  weekIndex: number;
  colStart: number;
  colSpan: number;
  lane: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
  marks: string[];
};

const DAY_MS = 86_400_000;
const LANE_GAP_PX = 2;
const LANE_HEIGHT_PX = 28;
const DAY_HEADER_PX = 22;

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

function keyOfIndex(index: number) {
  const d = new Date(index * DAY_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function roomRange(room: CalendarRoom): { startIndex: number; endIndex: number } | null {
  const enter =
    occupancyStartAt(room) || (room.startAt ? new Date(room.startAt) : null);
  const farewell = room.farewellAt
    ? new Date(room.farewellAt)
    : roomFarewellAt(room);
  if (!enter || Number.isNaN(enter.getTime())) return null;
  let end = farewell && !Number.isNaN(farewell.getTime()) ? farewell : enter;
  // 발인이 입실보다 앞이면(과거 잘못된 종료 처리) 하루라도 보이게 맞춤
  if (end.getTime() < enter.getTime()) {
    end = new Date(enter.getTime() + 12 * 60 * 60 * 1000);
  }
  let startIndex = parseKey(kstDateKey(enter));
  let endIndex = parseKey(kstDateKey(end));
  if (Number.isNaN(startIndex) || Number.isNaN(endIndex)) return null;
  if (startIndex > endIndex) {
    const swap = startIndex;
    startIndex = endIndex;
    endIndex = swap;
  }
  return { startIndex, endIndex };
}

function dayMarks(room: CalendarRoom, dayKey: string) {
  const marks: string[] = [];
  const enter = occupancyStartAt(room);
  const encoffin = room.encoffinAt || room.startAt;
  const farewell = roomFarewellAt(room);
  if (enter && kstDateKey(enter) === dayKey) marks.push("입실");
  if (encoffin && kstDateKey(encoffin) === dayKey) marks.push("입관");
  if (farewell && kstDateKey(farewell) === dayKey) marks.push("발인");
  return marks;
}

function segmentMarks(
  room: CalendarRoom,
  weekDays: DayCell[],
  colStart: number,
  colSpan: number
) {
  const marks: string[] = [];
  for (let i = colStart; i < colStart + colSpan; i++) {
    const day = weekDays[i];
    if (!day) continue;
    for (const mark of dayMarks(room, day.key)) {
      if (!marks.includes(mark)) marks.push(mark);
    }
  }
  return marks;
}

function assignLanes(
  segments: Omit<WeekSegment, "lane">[]
): WeekSegment[] {
  const sorted = [...segments].sort(
    (a, b) => a.colStart - b.colStart || b.colSpan - a.colSpan
  );
  const laneEnds: number[] = [];
  return sorted.map((seg) => {
    let lane = laneEnds.findIndex((end) => end < seg.colStart);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(seg.colStart + seg.colSpan - 1);
    } else {
      laneEnds[lane] = seg.colStart + seg.colSpan - 1;
    }
    return { ...seg, lane };
  });
}

export function CalendarBoard({
  rooms,
  onSelect,
}: {
  rooms: CalendarRoom[];
  onSelect?: (room: CalendarRoom) => void;
}) {
  const [cursor, setCursor] = useState(() => kstYearMonth(new Date()));

  function move(delta: number) {
    setCursor((c) => {
      const d = new Date(Date.UTC(c.year, c.month - 1 + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
    });
  }

  const days = useMemo(() => {
    const { year, month } = cursor;
    const firstIndex = parseKey(`${year}-${pad2(month)}-01`);
    // 1970-01-01(목요일) 기준 요일: 0=일요일
    const weekday = (((firstIndex % 7) + 7) % 7) + 4;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cellCount = Math.ceil(((weekday % 7) + daysInMonth) / 7) * 7;
    const startIndex = firstIndex - (weekday % 7);
    return Array.from({ length: cellCount }, (_, i) => {
      const index = startIndex + i;
      const key = keyOfIndex(index);
      return {
        key,
        day: Number(key.slice(8)),
        muted: Number(key.slice(5, 7)) !== month,
        index,
      } satisfies DayCell;
    });
  }, [cursor]);

  const weeks = useMemo(() => {
    const rows: DayCell[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      rows.push(days.slice(i, i + 7));
    }
    return rows;
  }, [days]);

  const weekLayouts = useMemo(() => {
    if (!weeks.length) return [];
    const visibleStart = weeks[0][0].index;
    const visibleEnd = weeks[weeks.length - 1][6].index;

    // 화면에 보이는 달(주 그리드)과 겹치는 일정만 계산
    const ranges = rooms
      .map((room) => {
        const range = roomRange(room);
        return range ? { room, ...range } : null;
      })
      .filter(
        (item): item is { room: CalendarRoom; startIndex: number; endIndex: number } =>
          !!item && item.endIndex >= visibleStart && item.startIndex <= visibleEnd
      );

    return weeks.map((weekDays, weekIndex) => {
      const weekStart = weekDays[0].index;
      const weekEnd = weekDays[6].index;
      const raw: Omit<WeekSegment, "lane">[] = [];

      for (const { room, startIndex, endIndex } of ranges) {
        if (endIndex < weekStart || startIndex > weekEnd) continue;
        const colStart = Math.max(0, startIndex - weekStart);
        const colEnd = Math.min(6, endIndex - weekStart);
        const colSpan = colEnd - colStart + 1;
        raw.push({
          room,
          weekIndex,
          colStart,
          colSpan,
          continuesBefore: startIndex < weekStart,
          continuesAfter: endIndex > weekEnd,
          marks: segmentMarks(room, weekDays, colStart, colSpan),
        });
      }

      const segments = assignLanes(raw);
      const laneCount =
        segments.reduce((max, seg) => Math.max(max, seg.lane + 1), 0) || 0;
      return { weekDays, segments, laneCount };
    });
  }, [rooms, weeks]);

  return (
    <div className="calendar-board">
      <div className="calendar-head">
        <button type="button" onClick={() => move(-1)}>
          이전
        </button>
        <h3>
          {cursor.year}년 {cursor.month}월
        </h3>
        <button type="button" onClick={() => move(1)}>
          다음
        </button>
      </div>
      <div className="calendar-weekdays">
        {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="calendar-grid calendar-grid-weeks">
        {weekLayouts.map(({ weekDays, segments, laneCount }, weekIndex) => {
          const eventsHeight =
            laneCount > 0
              ? laneCount * LANE_HEIGHT_PX + (laneCount - 1) * LANE_GAP_PX
              : 0;
          const weekMinHeight = Math.max(
            96,
            DAY_HEADER_PX + eventsHeight + 12
          );
          return (
            <div
              key={weekDays[0].key}
              className="calendar-week"
              style={{ minHeight: weekMinHeight }}
            >
              <div className="calendar-week-days">
                {weekDays.map((day) => (
                  <div
                    key={day.key}
                    className={`calendar-cell ${day.muted ? "muted" : ""}`}
                  >
                    <div className="calendar-day">{day.day}</div>
                  </div>
                ))}
              </div>
              {laneCount > 0 ? (
                <div
                  className="calendar-week-events"
                  style={{
                    gridTemplateRows: `repeat(${laneCount}, ${LANE_HEIGHT_PX}px)`,
                    height: eventsHeight,
                  }}
                >
                  {segments.map((seg) => {
                    const farewell = roomFarewellAt(seg.room);
                    const closed =
                      seg.room.status === "closed" ||
                      (!!farewell && farewell.getTime() <= Date.now());
                    const color = roomColor(seg.room.roomName);
                    const markLabel = closed
                      ? seg.marks.includes("발인")
                        ? seg.marks.join("·")
                        : seg.marks.length
                          ? seg.marks.join("·")
                          : `故 ${seg.room.deceasedName}`
                      : seg.marks.length
                        ? seg.marks.join("·")
                        : `故 ${seg.room.deceasedName}`;
                    const spanClass = [
                      seg.continuesBefore ? "continues-before" : "",
                      seg.continuesAfter ? "continues-after" : "",
                      seg.colSpan > 1 ? "is-multi" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <button
                        key={`${seg.room.id}-w${weekIndex}-c${seg.colStart}`}
                        type="button"
                        className={`cal-event status-${seg.room.status}${closed ? " is-past" : ""} ${spanClass}`}
                        style={{
                          gridColumn: `${seg.colStart + 1} / span ${seg.colSpan}`,
                          gridRow: seg.lane + 1,
                          background: color.bg,
                          color: color.text,
                          boxShadow: `inset 3px 0 0 ${color.border}`,
                        }}
                        title={
                          seg.marks.length
                            ? `${seg.room.roomName} · ${seg.marks.join("·")} · 故 ${seg.room.deceasedName}`
                            : `${seg.room.roomName} · 故 ${seg.room.deceasedName}`
                        }
                        onClick={() => onSelect?.(seg.room)}
                      >
                        <span className="cal-event-room">
                          {seg.room.roomName}
                        </span>
                        <span className="cal-event-marks">{markLabel}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
