"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarBoard, type CalendarRoom } from "@/components/CalendarBoard";
import {
  ROOM_OPTIONS,
  ROOM_STATUS_LABEL,
  deriveRoomStatus,
  findRoomConflict,
  roomColor,
} from "@/lib/rooms";
import {
  formatKstDateTime,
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
  publicNote: "",
};

/** 입실 일시 + 2일 08:00 (3일장 발인 시각 제안) */
function suggestFarewell(startAt: string) {
  const start = parseKstDatetimeLocal(startAt);
  if (!start) return "";
  const target = new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000);
  return `${toKstDatetimeLocal(target).slice(0, 10)}T08:00`;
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
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewRoom, setViewRoom] = useState<Room | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());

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

  const anyModal = formOpen || !!viewRoom;
  useEffect(() => {
    if (!anyModal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || saving) return;
      setFormOpen(false);
      setViewRoom(null);
    }
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [anyModal, saving]);

  const shown = useMemo(() => {
    const at = new Date(now);
    return rooms.map((room) => ({
      ...room,
      status: deriveRoomStatus(room.startAt, room.farewellAt || room.endAt, at),
    }));
  }, [rooms, now]);

  const previewStatus = useMemo(() => {
    const startAt = parseKstDatetimeLocal(form.startAt);
    const endAt = parseKstDatetimeLocal(form.farewellAt);
    if (!startAt || !endAt || endAt <= startAt) return null;
    return deriveRoomStatus(startAt, endAt, new Date(now));
  }, [form.startAt, form.farewellAt, now]);

  const roomChoices = useMemo(() => {
    const list: string[] = [...ROOM_OPTIONS];
    if (form.roomName && !list.includes(form.roomName)) list.push(form.roomName);
    return list;
  }, [form.roomName]);

  /** 빈소별 오늘 현황 */
  const board = useMemo(() => {
    return ROOM_OPTIONS.map((name) => {
      const mine = shown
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
  }, [shown, now]);

  /** 입력 중 겹침 검사 (서버에서도 동일하게 검사) */
  const conflict = useMemo(() => {
    const startAt = parseKstDatetimeLocal(form.startAt);
    const endAt = parseKstDatetimeLocal(form.farewellAt);
    if (!startAt || !endAt || endAt <= startAt) return null;
    return findRoomConflict(
      { roomName: form.roomName, startAt, endAt, excludeId: editingId || undefined },
      shown
    );
  }, [form, shown, editingId]);

  const rangeInvalid = useMemo(() => {
    const startAt = parseKstDatetimeLocal(form.startAt);
    const endAt = parseKstDatetimeLocal(form.farewellAt);
    return !!startAt && !!endAt && endAt <= startAt;
  }, [form.startAt, form.farewellAt]);

  const available =
    !conflict &&
    !rangeInvalid &&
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

  function openCreate() {
    setMessage("");
    setError("");
    setEditingId(null);
    setForm(emptyForm);
    setViewRoom(null);
    setFormOpen(true);
  }

  function openEdit(room: Room) {
    setMessage("");
    setError("");
    setEditingId(room.id);
    setForm({
      roomName: room.roomName,
      deceasedName: room.deceasedName,
      hostName: room.hostName,
      burialPlace: room.burialPlace || "",
      startAt: toKstDatetimeLocal(room.startAt),
      farewellAt: toKstDatetimeLocal(room.farewellAt || room.endAt),
      publicNote: room.publicNote || "",
    });
    setViewRoom(null);
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setError("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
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
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("이 빈소를 삭제할까요?")) return;
    await fetch(`/api/rooms?id=${id}`, { method: "DELETE" });
    setViewRoom(null);
    setMessage("빈소가 삭제되었습니다.");
    load();
  }

  const formModal = formOpen
    ? createPortal(
        <div className="admin-gallery-modal-backdrop" role="presentation" onClick={closeForm}>
          <div
            className="admin-gallery-modal room-modal"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "빈소 수정" : "빈소 등록"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-gallery-modal-title">
              <h2>{editingId ? "빈소 수정" : "빈소 등록"}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={saving}
                onClick={closeForm}
              >
                닫기
              </button>
            </div>
            <form onSubmit={save}>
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
                  <label>상태 (시각으로 자동)</label>
                  <div>
                    {previewStatus ? (
                      <span className={`badge ${previewStatus}`}>
                        {ROOM_STATUS_LABEL[previewStatus]}
                      </span>
                    ) : (
                      <span style={{ color: "var(--muted)" }}>입실·발인 일시를 입력하면 정해집니다.</span>
                    )}
                  </div>
                  <span style={{ color: "var(--muted)", fontSize: "0.82rem" }}>
                    입실 전 예약 · 입실 후 2시간 준비중 · 이후 진행중 · 발인 후 종료
                  </span>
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
                  <label>장지</label>
                  <input
                    value={form.burialPlace}
                    onChange={(e) => setField("burialPlace", e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>공개 메모</label>
                  <input
                    value={form.publicNote}
                    onChange={(e) => setField("publicNote", e.target.value)}
                  />
                </div>
              </div>

              {rangeInvalid && (
                <div className="msg err">발인 일시는 입실 일시보다 늦어야 합니다.</div>
              )}
              {conflict && (
                <div className="msg err">
                  {form.roomName}은(는) {formatKstMonthDayTime(conflict.startAt)} ~{" "}
                  {formatKstMonthDayTime(conflict.endAt)}
                  {conflict.deceasedName ? ` 故 ${conflict.deceasedName}님` : ""} 일정과
                  겹칩니다. 다른 빈소나 시간을 선택해 주세요.
                </div>
              )}
              {available && (
                <div className="msg ok">
                  {form.roomName} · 선택한 기간에 사용할 수 있습니다.
                </div>
              )}

              <div className="inline-actions">
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={saving || !!conflict}
                >
                  {editingId ? "수정 저장" : "등록"}
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )
    : null;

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
            aria-label="빈소 등록 내용"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-gallery-modal-title">
              <h2>빈소 등록 내용</h2>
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
              <dt>입실 일시</dt>
              <dd>{formatKstDateTime(viewRoom.startAt)}</dd>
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
            <div className="inline-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openEdit(viewRoom)}
              >
                수정
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => remove(viewRoom.id)}
              >
                삭제
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div>
      <div className="admin-gallery-head">
        <div>
          <h1>빈소 등록 · 일정표</h1>
        </div>
        <div className="inline-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            빈소등록
          </button>
        </div>
      </div>
      <p style={{ color: "var(--muted)" }}>
        빈소는 101호·102호·201호·202호 중에서 고릅니다. 같은 빈소는 입실 ~ 발인 기간이 겹치게
        등록할 수 없습니다. 모든 시각은 대한민국 표준시(KST) 기준입니다.
      </p>

      {message && <div className="msg ok">{message}</div>}
      {formModal}
      {viewModal}

      <div className="room-board">
        {board.map(({ name, current, next }) => (
          <div key={name} className={`room-board-card ${current ? "busy" : "free"}`}>
            <div className="room-board-name">
              <RoomChip name={name} /> {name}
            </div>
            {current ? (
              <>
                <div className="room-board-state">
                  {ROOM_STATUS_LABEL[current.status] || "사용 중"}
                </div>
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
        <div className="room-legend">
          {ROOM_OPTIONS.map((name) => (
            <span key={name} className="room-legend-item">
              <RoomChip name={name} />
              {name}
            </span>
          ))}
        </div>
        <CalendarBoard rooms={shown} onSelect={(room) => setViewRoom(room as Room)} />
      </div>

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
            {shown.map((room) => (
              <tr key={room.id}>
                <td>
                  <RoomChip name={room.roomName} /> {room.roomName}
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
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => setViewRoom(room)}
                    >
                      보기
                    </button>
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => openEdit(room)}
                    >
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
