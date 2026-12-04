"use client";

/**
 * 달력은 브라우저 시간대가 아닌 KST(Asia/Seoul) 날짜 기준으로 계산한다.
 * 하루는 KST 달력 날짜(YYYY-MM-DD)로 다루고, 입실일 ~ 발인일(둘 다 포함)에 배정한다.
 */
import { useMemo, useState } from "react";
import { kstDateKey, kstYearMonth } from "@/lib/time";
import { roomColor } from "@/lib/rooms";

export type CalendarRoom = {
  id: string;
  roomName: string;
  deceasedName: string;
  startAt: string;
  endAt: string;
  status: string;
};

const DAY_MS = 86_400_000;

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
      const key = keyOfIndex(startIndex + i);
      return {
        key,
        day: Number(key.slice(8)),
        muted: Number(key.slice(5, 7)) !== month,
      };
    });
  }, [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarRoom[]>();
    for (const room of rooms) {
      const startIndex = parseKey(kstDateKey(room.startAt));
      const endIndex = parseKey(kstDateKey(room.endAt));
      if (Number.isNaN(startIndex) || Number.isNaN(endIndex)) continue;
      for (let index = startIndex; index <= endIndex; index++) {
        const key = keyOfIndex(index);
        const list = map.get(key) ?? [];
        list.push(room);
        map.set(key, list);
      }
    }
    return map;
  }, [rooms]);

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
      <div className="calendar-grid">
        {days.map((day) => (
          <div key={day.key} className={`calendar-cell ${day.muted ? "muted" : ""}`}>
            <div className="calendar-day">{day.day}</div>
            <div className="calendar-events">
              {(byDay.get(day.key) ?? []).map((room) => (
                <button
                  key={`${room.id}-${day.key}`}
                  type="button"
                  className={`cal-event status-${room.status}`}
                  style={
                    room.status === "closed"
                      ? undefined
                      : {
                          background: roomColor(room.roomName).bg,
                          color: roomColor(room.roomName).text,
                          boxShadow: `inset 3px 0 0 ${roomColor(room.roomName).border}`,
                        }
                  }
                  onClick={() => onSelect?.(room)}
                >
                  {room.roomName}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
