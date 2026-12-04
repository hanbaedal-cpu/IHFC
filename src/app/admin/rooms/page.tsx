"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarBoard, type CalendarRoom } from "@/components/CalendarBoard";
import {
  ROOM_OPTIONS,
  ROOM_STATUS_LABEL,
  findRoomConflict,
} from "@/lib/rooms";
import {
  formatKstMonthDayTime,
  parseKstDatetimeLocal,
  toKstDatetimeLocal,
} from "@/lib/time";

type Room = CalendarRoom & {
  hostName: string;
  burialPlace?: string;
  farewellAt?: string;
  publicNote?: string;
};

const emptyForm = {
  roomName: ROOM_OPTIONS[0] as string,
  deceasedName: "",
  hostName: "",
  burialPlace: "",
  startAt: "",
  farewellAt: "",
  status: "preparing",
  publicNote: "",
};

/** 입실 일시 + 2일 08:00 (3일장 발인 시각 제안) */
function suggestFarewell(startAt: string) {
  const start = parseKstDatetimeLocal(startAt);
  if (!start) return "";
  const target = new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000);
  return `${toKstDatetimeLocal(target).slice(0, 10)}T08:00`;
}

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(0);

  async function load() {
    const res = await fetch("/api/rooms?calendar=1");
    const data = await res.json();
    setRooms(data.items || []);
  }

  useEffect(() => {
    const first = setTimeout(() => {
      load();
      setNow(Date.now());
    }, 0);
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const roomChoices = useMemo(() => {
    const list: string[] = [...ROOM_OPTIONS];
    if (form.roomName && !list.includes(form.roomName)) list.push(form.roomName);
    return list;
  }, [form.roomName]);

  /** 빈소별 오늘 현황 */
  const board = useMemo(() => {
    return ROOM_OPTIONS.map((name) => {
      const mine = rooms
        .filter((r) => r.roomName === name && r.status !== "closed")
        .map((r) => ({
          ...r,
          s: new Date(r.startAt).getTime(),
          e: new Date(r.endAt).getTime(),
        }))
        .sort((a, b) => a.s - b.s);
      const current = now ? mine.find((r) => r.s <= now && now < r.e) : undefined;
      const next = now ? mine.find((r) => r.s > now) : undefined;
      return { name, current, next };
    });
  }, [rooms, now]);

  /** 입력 중 겹침 검사 (서버에서도 동일하게 검사) */
  const conflict = useMemo(() => {
    if (form.status === "closed") return null;
    const startAt = parseKstDatetimeLocal(form.startAt);
    const endAt = parseKstDatetimeLocal(form.farewellAt);
    if (!startAt || !endAt || endAt <= startAt) return null;
    return findRoomConflict(
      { roomName: form.roomName, startAt, endAt, excludeId: editingId || undefined },
      rooms
    );
  }, [form, rooms, editingId]);

  const rangeInvalid = useMemo(() => {
    const startAt = parseKstDatetimeLocal(form.startAt);
    const endAt = parseKstDatetimeLocal(form.farewellAt);
    return !!startAt && !!endAt && endAt <= startAt;
  }, [form.startAt, form.farewellAt]);

  const available =
    !conflict &&
    !rangeInvalid &&
    form.status !== "closed" &&
    !!parseKstDatetimeLocal(form.startAt) &&
    !!parseKstDatetimeLocal(form.farewellAt);

  function setField(key: keyof typeof emptyForm, value: string) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "startAt" && value && !f.farewellAt) {
        next.farewellAt = suggestFarewell(value);
      }
      return next;
    });
  }

  function reset() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setMessage("");
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/rooms", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "저장 실패");
        return;
      }
      setMessage(editingId ? "빈소가 수정되었습니다." : "빈소가 등록되었습니다.");
      reset();
      load();
    } finally {
      setSaving(false);
    }
  }

  function edit(room: Room) {
    setEditingId(room.id);
    setMessage("");
    setError("");
    setForm({
      roomName: room.roomName,
      deceasedName: room.deceasedName,
      hostName: room.hostName,
      burialPlace: room.burialPlace || "",
      startAt: toKstDatetimeLocal(room.startAt),
      farewellAt: toKstDatetimeLocal(room.farewellAt || room.endAt),
      status: room.status,
      publicNote: room.publicNote || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: string) {
    if (!confirm("이 빈소를 삭제할까요?")) return;
    await fetch(`/api/rooms?id=${id}`, { method: "DELETE" });
    if (editingId === id) reset();
    load();
  }

  return (
    <div>
      <h1>빈소 등록 · 일정표</h1>
      <p style={{ color: "var(--muted)" }}>
        빈소는 101호·102호·201호·202호 중에서 고릅니다. 같은 빈소는 입실 ~ 발인 기간이 겹치게
        등록할 수 없습니다. 모든 시각은 대한민국 표준시(KST) 기준입니다.
      </p>

      <div className="room-board">
        {board.map(({ name, current, next }) => (
          <div key={name} className={`room-board-card ${current ? "busy" : "free"}`}>
            <div className="room-board-name">{name}</div>
            {current ? (
              <>
                <div className="room-board-state">사용 중</div>
                <div className="room-board-sub">
                  故 {current.deceasedName} · 발인 {formatKstMonthDayTime(current.endAt)}
                </div>
              </>
            ) : (
              <div className="room-board-state">비어 있음</div>
            )}
            <div className="room-board-sub">
              {next
                ? `다음 입실 ${formatKstMonthDayTime(next.startAt)}`
                : "예정된 일정 없음"}
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <CalendarBoard rooms={rooms} onSelect={(room) => edit(room as Room)} />
      </div>

      <form className="panel" onSubmit={save}>
        <h3 style={{ marginTop: 0 }}>{editingId ? "빈소 수정" : "빈소 등록"}</h3>
        {message && <div className="msg ok">{message}</div>}
        {error && <div className="msg err">{error}</div>}
        <div className="panel-grid">
          <div className="field">
            <label>빈소</label>
            <select
              value={form.roomName}
              onChange={(e) => setField("roomName", e.target.value)}
              required
            >
              {roomChoices.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>입실 일시</label>
            <input
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => setField("startAt", e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>발인 일시 (빈소 사용 종료)</label>
            <input
              type="datetime-local"
              value={form.farewellAt}
              onChange={(e) => setField("farewellAt", e.target.value)}
              required
            />
          </div>
          {(
            [
              ["deceasedName", "고인명", true],
              ["hostName", "상주명", true],
              ["burialPlace", "장지", false],
            ] as const
          ).map(([key, label, req]) => (
            <div className="field" key={key}>
              <label>{label}</label>
              <input
                value={form[key]}
                onChange={(e) => setField(key, e.target.value)}
                required={req}
              />
            </div>
          ))}
          <div className="field">
            <label>상태</label>
            <select value={form.status} onChange={(e) => setField("status", e.target.value)}>
              <option value="preparing">준비중</option>
              <option value="active">진행중</option>
              <option value="closed">종료</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label>공개 메모</label>
          <input
            value={form.publicNote}
            onChange={(e) => setField("publicNote", e.target.value)}
          />
        </div>

        {rangeInvalid && (
          <div className="msg err">발인 일시는 입실 일시보다 늦어야 합니다.</div>
        )}
        {conflict && (
          <div className="msg err">
            {form.roomName}은(는) {formatKstMonthDayTime(conflict.startAt)} ~{" "}
            {formatKstMonthDayTime(conflict.endAt)}
            {conflict.deceasedName ? ` 故 ${conflict.deceasedName}님` : ""} 일정과 겹칩니다.
            다른 빈소나 시간을 선택해 주세요.
          </div>
        )}
        {available && <div className="msg ok">{form.roomName} · 선택한 기간에 사용할 수 있습니다.</div>}

        <div className="inline-actions">
          <button className="btn btn-primary" type="submit" disabled={saving || !!conflict}>
            {editingId ? "수정 저장" : "등록"}
          </button>
          {editingId && (
            <button className="btn btn-ghost" type="button" onClick={reset}>
              취소
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>빈소</th>
              <th>고인/상주</th>
              <th>입실 ~ 발인</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.id}>
                <td>
                  {room.roomName}
                  <div>
                    <span className={`badge ${room.status}`}>
                      {ROOM_STATUS_LABEL[room.status] || room.status}
                    </span>
                  </div>
                </td>
                <td>
                  {room.deceasedName}
                  <br />
                  {room.hostName}
                </td>
                <td>
                  {formatKstMonthDayTime(room.startAt)}
                  <br />~ {formatKstMonthDayTime(room.endAt)}
                </td>
                <td>
                  <div className="inline-actions">
                    <button className="btn btn-ghost" type="button" onClick={() => edit(room)}>
                      수정
                    </button>
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => remove(room.id)}
                    >
                      삭제
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
