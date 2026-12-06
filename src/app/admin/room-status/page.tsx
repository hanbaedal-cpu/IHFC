"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ROOM_OPTIONS,
  ROOM_STATUS_LABEL,
  deriveRoomStatus,
  isFarewellPassed,
  roomColor,
} from "@/lib/rooms";
import { formatKstDateTime, kstDateKey, todayKstKey } from "@/lib/time";

type Room = {
  id: string;
  roomName: string;
  deceasedName: string;
  hostName: string;
  burialPlace?: string;
  startAt: string;
  encoffinAt?: string;
  endAt: string;
  farewellAt?: string;
  status: string;
  publicNote?: string;
};

type Field = "all" | "room" | "deceased" | "host";

function RoomChip({ name }: { name: string }) {
  const color = roomColor(name);
  return (
    <span
      className="room-chip"
      style={{ background: color.bg, borderColor: color.border }}
      aria-hidden="true"
    />
  );
}

export default function RoomStatusPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [field, setField] = useState<Field>("all");
  const [keyword, setKeyword] = useState("");
  const [roomName, setRoomName] = useState("");
  const [status, setStatus] = useState("");
  const [viewRoom, setViewRoom] = useState<Room | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const first = setTimeout(() => {
      const today = todayKstKey();
      setFrom(today);
      setTo(today);
      setReady(true);
      (async () => {
        try {
          await fetch("/api/rooms/funein-sync", { method: "POST" });
        } catch {
          /* 동기화 실패해도 목록은 표시 */
        }
        try {
          const res = await fetch("/api/rooms?calendar=1");
          const data = await res.json();
          setRooms(data.items || []);
        } catch {
          setRooms([]);
        }
      })();
    }, 0);
    return () => clearTimeout(first);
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

  const roomChoices = useMemo(() => {
    const list: string[] = [...ROOM_OPTIONS];
    for (const room of rooms) {
      if (room.roomName && !list.includes(room.roomName)) list.push(room.roomName);
    }
    return list;
  }, [rooms]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return rooms
      .filter((room) => {
        if (from && to && from > to) return false;
        const start = kstDateKey(room.startAt);
        const end = kstDateKey(room.farewellAt || room.endAt);
        if (from && end < from) return false;
        if (to && start > to) return false;
        const phase = deriveRoomStatus(room.startAt, room.farewellAt || room.endAt);
        if (status && phase !== status) return false;
        if (field === "room") return !roomName || room.roomName === roomName;
        if (!q) return true;
        if (field === "deceased") return room.deceasedName.toLowerCase().includes(q);
        if (field === "host") return room.hostName.toLowerCase().includes(q);
        const blob = [room.roomName, room.deceasedName, room.hostName, room.burialPlace || ""]
          .join(" ")
          .toLowerCase();
        return blob.includes(q);
      })
      .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
  }, [rooms, from, to, field, keyword, roomName, status]);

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
                <span
                  className={`badge ${deriveRoomStatus(viewRoom.startAt, viewRoom.farewellAt || viewRoom.endAt)}`}
                >
                  {ROOM_STATUS_LABEL[deriveRoomStatus(viewRoom.startAt, viewRoom.farewellAt || viewRoom.endAt)]}
                </span>
              </dd>
              <dt>입실 일시</dt>
              <dd>{formatKstDateTime(viewRoom.startAt)}</dd>
              <dt>입관 일시</dt>
              <dd>{formatKstDateTime(viewRoom.encoffinAt || viewRoom.startAt)}</dd>
              <dt>발인 일시</dt>
              <dd>{formatKstDateTime(viewRoom.farewellAt || viewRoom.endAt)}</dd>
              <dt>고인명</dt>
              <dd>{viewRoom.deceasedName || "-"}</dd>
              <dt>상주명</dt>
              <dd>{viewRoom.hostName || "-"}</dd>
              <dt>장지</dt>
              <dd>{viewRoom.burialPlace || "-"}</dd>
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
      <h1>상주/빈소 현황</h1>
      <p style={{ color: "var(--muted)" }}>
        조회 기간은 대한민국 표준시 기준입니다. 페이지를 열면 funein 현황판의 입실·입관·발인을
        맞춰 오고, 입실부터 발인까지가 고른 기간과 겹치는 일정이 바로 나옵니다.
      </p>

      <div className="panel">
        <div className="room-status-filters">
          <div className="room-status-line">
            <div className="field">
              <label>조회 시작</label>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="field">
              <label>조회 끝</label>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
            >
              전체 기간
            </button>
          </div>
          {from && to && from > to && (
            <div className="msg err">조회 끝은 조회 시작보다 빠를 수 없습니다.</div>
          )}
          <div className="room-status-line">
          <div className="field">
            <label>조회 구분</label>
            <div className="seg-group" role="group" aria-label="조회 구분">
              {(
                [
                  ["all", "전체"],
                  ["room", "빈소"],
                  ["deceased", "고인"],
                  ["host", "상주"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`seg-btn ${field === value ? "is-on" : ""}`}
                  aria-pressed={field === value}
                  onClick={() => {
                    setField(value);
                    setKeyword("");
                    setRoomName("");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {field === "room" ? (
            <div className="field">
              <label>빈소</label>
              <select value={roomName} onChange={(e) => setRoomName(e.target.value)}>
                <option value="">전체</option>
                {roomChoices.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="field field-grow">
              <label>{field === "deceased" ? "고인명" : field === "host" ? "상주명" : "검색어"}</label>
              <input
                value={keyword}
                placeholder={
                  field === "all" ? "빈소, 고인, 상주, 장지" : "이름 일부"
                }
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
          )}
          <div className="field">
            <label>상태</label>
            <div className="seg-group" role="group" aria-label="상태">
              {(
                [
                  ["", "전체"],
                  ["reserved", "예약"],
                  ["preparing", "준비중"],
                  ["active", "진행중"],
                  ["closed", "종료"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value || "all"}
                  type="button"
                  className={`seg-btn ${status === value ? "is-on" : ""}`}
                  aria-pressed={status === value}
                  onClick={() => setStatus(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          </div>
        </div>
      </div>

      <p className="room-status-count">조회 결과 ({ready ? filtered.length : "…"})</p>

      <div className="table-wrap">
        <table className="room-status-table">
          <thead>
            <tr>
              <th>빈소</th>
              <th>고인</th>
              <th>상주</th>
              <th>입실</th>
              <th>입관</th>
              <th>발인</th>
              <th>장지</th>
              <th>상태</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody>
            {ready && filtered.length === 0 && (
              <tr>
                <td colSpan={9}>조건에 맞는 일정이 없습니다.</td>
              </tr>
            )}
            {filtered.map((room) => {
              const phase = deriveRoomStatus(room.startAt, room.farewellAt || room.endAt);
              return (
              <tr
                key={room.id}
                className={isFarewellPassed(room.farewellAt || room.endAt, room.endAt) ? "is-past" : undefined}
              >
                <td>
                  <RoomChip name={room.roomName} /> {room.roomName}
                </td>
                <td>{room.deceasedName}</td>
                <td>{room.hostName}</td>
                <td>{formatKstDateTime(room.startAt)}</td>
                <td>{formatKstDateTime(room.encoffinAt || room.startAt)}</td>
                <td>{formatKstDateTime(room.farewellAt || room.endAt)}</td>
                <td>{room.burialPlace || "-"}</td>
                <td>
                  <span className={`badge ${phase}`}>
                    {ROOM_STATUS_LABEL[phase]}
                  </span>
                </td>
                <td>
                  <button type="button" className="btn btn-ghost" onClick={() => setViewRoom(room)}>
                    보기
                  </button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {viewModal}
    </div>
  );
}
