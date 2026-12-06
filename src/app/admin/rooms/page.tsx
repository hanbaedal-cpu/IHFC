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
  todayKstKey,
  toKstDatetimeLocal,
} from "@/lib/time";
import { GalleryImageUpload } from "@/components/admin/GalleryImageUpload";

type Room = CalendarRoom & {
  hostName: string;
  burialPlace?: string;
  encoffinAt?: string;
  farewellAt?: string;
  publicNote?: string;
  deceasedPhotoUrl?: string;
  familyText?: string;
};

const emptyForm = {
  roomName: ROOM_OPTIONS[0] as string,
  deceasedName: "",
  hostName: "",
  burialPlace: "",
  deceasedPhotoUrl: "",
  familyText: "",
  publicNote: "",
};

type Schedule = {
  startDate: string;
  startTime: string;
  encoffinDate: string;
  encoffinTime: string;
  farewellDate: string;
  farewellTime: string;
  /** true면 입관 = 입실 */
  autoEncoffin: boolean;
  autoFarewell: boolean;
};

const emptySchedule: Schedule = {
  startDate: "",
  startTime: "",
  encoffinDate: "",
  encoffinTime: "",
  farewellDate: "",
  farewellTime: "",
  autoEncoffin: true,
  autoFarewell: true,
};

function splitScheduleDateTime(value?: string): { date: string; time: string } {
  const local = toKstDatetimeLocal(value);
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

function combineScheduleDateTime(date: string, time: string) {
  return date && time ? `${date}T${time}` : "";
}

function addDays(date: string, days: number) {
  if (!date) return "";
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  value.setUTCDate(value.getUTCDate() + days);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(
    value.getUTCDate()
  )}`;
}

/** 입실일 + 2일 오전 8시 (3일장 발인 시각) */
function suggestedFarewell(startDate: string) {
  return { date: addDays(startDate, 2), time: "08:00" };
}

function applySuggestedSchedule(schedule: Schedule): Schedule {
  let next = { ...schedule };
  if (next.autoEncoffin && next.startDate && next.startTime) {
    next = {
      ...next,
      encoffinDate: next.startDate,
      encoffinTime: next.startTime,
    };
  }
  if (next.autoFarewell && next.startDate) {
    const farewell = suggestedFarewell(next.startDate);
    next = {
      ...next,
      farewellDate: farewell.date,
      farewellTime: farewell.time,
    };
  }
  return next;
}

function timeOptionLabel(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const period = hour < 12 ? "오전" : "오후";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return minute === 0
    ? `${period} ${displayHour}시`
    : `${period} ${displayHour}시 ${minute}분`;
}

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const time = `${String(hour).padStart(2, "0")}:${index % 2 === 0 ? "00" : "30"}`;
  return { value: time, label: timeOptionLabel(time) };
});

const TIME_PRESETS = [
  { value: "08:00", label: "오전 8시" },
  { value: "10:00", label: "오전 10시" },
  { value: "14:00", label: "오후 2시" },
  { value: "16:00", label: "오후 4시" },
];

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
  const [schedule, setSchedule] = useState<Schedule>(emptySchedule);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [viewRoom, setViewRoom] = useState<Room | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  async function load(options?: { sync?: boolean; forceSync?: boolean }) {
    if (options?.sync !== false) {
      try {
        const q = options?.forceSync ? "?force=1" : "";
        await fetch(`/api/rooms/funein-sync${q}`, { method: "POST" });
      } catch {
        /* 동기화 실패해도 기존 목록은 표시 */
      }
    }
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

  const startAtValue = combineScheduleDateTime(schedule.startDate, schedule.startTime);
  const encoffinAtValue = combineScheduleDateTime(
    schedule.encoffinDate,
    schedule.encoffinTime
  );
  const farewellAtValue = combineScheduleDateTime(
    schedule.farewellDate,
    schedule.farewellTime
  );

  const previewStatus = useMemo(() => {
    const startAt = parseKstDatetimeLocal(startAtValue);
    const endAt = parseKstDatetimeLocal(farewellAtValue);
    if (!startAt || !endAt || endAt <= startAt) return null;
    return deriveRoomStatus(startAt, endAt, new Date(now));
  }, [startAtValue, farewellAtValue, now]);

  const roomChoices = useMemo(() => {
    const list: string[] = [...ROOM_OPTIONS];
    if (form.roomName && !list.includes(form.roomName)) list.push(form.roomName);
    return list;
  }, [form.roomName]);

  /** 빈소별 오늘 현황 (점유: 입실~발인) */
  const board = useMemo(() => {
    return ROOM_OPTIONS.map((name) => {
      const mine = shown
        .filter((r) => r.roomName === name && r.status !== "closed")
        .map((r) => ({
          ...r,
          s: new Date(r.startAt).getTime(),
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

  /** 입력 중 겹침 검사 (서버에서도 동일하게 검사) */
  const conflict = useMemo(() => {
    const startAt = parseKstDatetimeLocal(startAtValue);
    const endAt = parseKstDatetimeLocal(farewellAtValue);
    if (!startAt || !endAt || endAt <= startAt) return null;
    return findRoomConflict(
      { roomName: form.roomName, startAt, endAt, excludeId: editingId || undefined },
      shown
    );
  }, [form.roomName, shown, editingId, startAtValue, farewellAtValue]);

  const rangeInvalid = useMemo(() => {
    const startAt = parseKstDatetimeLocal(startAtValue);
    const endAt = parseKstDatetimeLocal(farewellAtValue);
    return !!startAt && !!endAt && endAt <= startAt;
  }, [startAtValue, farewellAtValue]);

  const available =
    !conflict &&
    !rangeInvalid &&
    !!parseKstDatetimeLocal(startAtValue) &&
    !!parseKstDatetimeLocal(encoffinAtValue || startAtValue) &&
    !!parseKstDatetimeLocal(farewellAtValue);

  function setField(key: keyof typeof emptyForm, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function updateSchedule(update: Partial<Schedule>) {
    setSchedule((current) =>
      applySuggestedSchedule({ ...current, ...update })
    );
  }

  function chooseStartDate(date: string) {
    updateSchedule({ startDate: date });
  }

  function chooseStartTime(time: string) {
    updateSchedule({ startTime: time });
  }

  function chooseEncoffinDate(date: string) {
    updateSchedule({ encoffinDate: date, autoEncoffin: false });
  }

  function chooseEncoffinTime(time: string) {
    updateSchedule({ encoffinTime: time, autoEncoffin: false });
  }

  function chooseFarewellDate(date: string) {
    updateSchedule({ farewellDate: date, autoFarewell: false });
  }

  function chooseFarewellTime(time: string) {
    updateSchedule({ farewellTime: time, autoFarewell: false });
  }

  function toggleEncoffinAuto(autoEncoffin: boolean) {
    updateSchedule({ autoEncoffin });
  }

  function toggleFarewellAuto(autoFarewell: boolean) {
    updateSchedule({ autoFarewell });
  }

  function applyFarewellAuto() {
    updateSchedule({ autoFarewell: true });
  }

  function chooseToday() {
    chooseStartDate(todayKstKey());
  }

  function chooseTomorrow() {
    chooseStartDate(addDays(todayKstKey(), 1));
  }

  function chooseNow() {
    const local = toKstDatetimeLocal(new Date());
    updateSchedule({
      startDate: local.slice(0, 10),
      startTime: local.slice(11, 16),
    });
  }

  function openCreate(roomName?: string) {
    setMessage("");
    setError("");
    setEditingId(null);
    setForm({ ...emptyForm, roomName: roomName || emptyForm.roomName });
    setSchedule(emptySchedule);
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
      deceasedPhotoUrl: room.deceasedPhotoUrl || "",
      familyText: room.familyText || "",
      publicNote: room.publicNote || "",
    });
    const start = splitScheduleDateTime(room.startAt);
    const encoffin = splitScheduleDateTime(room.encoffinAt || room.startAt);
    const farewell = splitScheduleDateTime(room.farewellAt || room.endAt);
    const suggested = suggestedFarewell(start.date);
    setSchedule({
      startDate: start.date,
      startTime: start.time,
      encoffinDate: encoffin.date,
      encoffinTime: encoffin.time,
      farewellDate: farewell.date,
      farewellTime: farewell.time,
      autoEncoffin:
        encoffin.date === start.date && encoffin.time === start.time,
      autoFarewell:
        farewell.date === suggested.date && farewell.time === suggested.time,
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
        body: JSON.stringify(
          editingId
            ? {
                id: editingId,
                ...form,
                startAt: startAtValue,
                encoffinAt: encoffinAtValue || startAtValue,
                farewellAt: farewellAtValue,
              }
            : {
                ...form,
                startAt: startAtValue,
                encoffinAt: encoffinAtValue || startAtValue,
                farewellAt: farewellAtValue,
              }
        ),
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
      setSchedule(emptySchedule);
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
                <div className="field schedule-panel">
                  <div className="schedule-section">
                    <div className="schedule-heading">입실</div>
                    <div className="schedule-grid">
                      <div className="field">
                        <label>입실 날짜</label>
                        <input
                          type="date"
                          value={schedule.startDate}
                          onChange={(e) => chooseStartDate(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>입실 시각</label>
                        <select
                          value={schedule.startTime}
                          onChange={(e) => chooseStartTime(e.target.value)}
                          required
                        >
                          <option value="">선택</option>
                          {schedule.startTime &&
                            !TIME_OPTIONS.some(
                              (option) => option.value === schedule.startTime
                            ) && (
                              <option value={schedule.startTime}>
                                {timeOptionLabel(schedule.startTime)}
                              </option>
                            )}
                          {TIME_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="schedule-quick" aria-label="입실 날짜·시각 빠른 선택">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={chooseToday}>
                        오늘
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={chooseTomorrow}>
                        내일
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={chooseNow}>
                        현재 시각
                      </button>
                      {TIME_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => chooseStartTime(preset.value)}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="schedule-section">
                    <div className="schedule-heading">
                      입관{" "}
                      {schedule.autoEncoffin ? (
                        <span className="badge preparing">입실과 동일</span>
                      ) : null}
                    </div>
                    <div className="schedule-grid">
                      <div className="field">
                        <label>입관 날짜</label>
                        <input
                          type="date"
                          value={schedule.encoffinDate}
                          onChange={(e) => chooseEncoffinDate(e.target.value)}
                          disabled={schedule.autoEncoffin}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>입관 시각</label>
                        <select
                          value={schedule.encoffinTime}
                          onChange={(e) => chooseEncoffinTime(e.target.value)}
                          disabled={schedule.autoEncoffin}
                          required
                        >
                          <option value="">선택</option>
                          {schedule.encoffinTime &&
                            !TIME_OPTIONS.some(
                              (option) => option.value === schedule.encoffinTime
                            ) && (
                              <option value={schedule.encoffinTime}>
                                {timeOptionLabel(schedule.encoffinTime)}
                              </option>
                            )}
                          {TIME_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className="schedule-manual">
                      <input
                        type="checkbox"
                        checked={!schedule.autoEncoffin}
                        onChange={(e) => toggleEncoffinAuto(!e.target.checked)}
                      />
                      입관 시각 직접 입력
                    </label>
                  </div>

                  <div className="schedule-section">
                    <div className="schedule-heading">
                      발인 {schedule.autoFarewell ? <span className="badge preparing">자동</span> : null}
                    </div>
                    <div className="schedule-grid">
                      <div className="field">
                        <label>발인 날짜</label>
                        <input
                          type="date"
                          value={schedule.farewellDate}
                          onChange={(e) => chooseFarewellDate(e.target.value)}
                          disabled={schedule.autoFarewell}
                          required
                        />
                      </div>
                      <div className="field">
                        <label>발인 시각</label>
                        <select
                          value={schedule.farewellTime}
                          onChange={(e) => chooseFarewellTime(e.target.value)}
                          disabled={schedule.autoFarewell}
                          required
                        >
                          <option value="">선택</option>
                          {schedule.farewellTime &&
                            !TIME_OPTIONS.some(
                              (option) => option.value === schedule.farewellTime
                            ) && (
                              <option value={schedule.farewellTime}>
                                {timeOptionLabel(schedule.farewellTime)}
                              </option>
                            )}
                          {TIME_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className="schedule-manual">
                      <input
                        type="checkbox"
                        checked={!schedule.autoFarewell}
                        onChange={(e) => toggleFarewellAuto(!e.target.checked)}
                      />
                      발인 시각 직접 입력
                    </label>
                    {!schedule.autoFarewell && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={applyFarewellAuto}
                      >
                        자동으로 다시 계산
                      </button>
                    )}
                    <p className="schedule-note">
                      자동이면 입실일 + 2일 오전 8시로 계산됩니다.
                    </p>
                  </div>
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
                  <label>유가족</label>
                  <textarea
                    rows={4}
                    value={form.familyText}
                    onChange={(e) => setField("familyText", e.target.value)}
                    placeholder={"상주 홍길동\n자 홍일, 홍이\n녀 홍순"}
                  />
                  <p className="schedule-note">
                    한 줄에 &quot;관계 이름&quot; 형식으로 입력합니다. 비우면 상주명만
                    표시됩니다.
                  </p>
                </div>
                <div className="field">
                  <label>고인 사진</label>
                  <input
                    value={form.deceasedPhotoUrl}
                    onChange={(e) =>
                      setField("deceasedPhotoUrl", e.target.value)
                    }
                    placeholder="/api/gallery/media/… 또는 이미지 URL"
                  />
                  <GalleryImageUpload
                    imageUrl={form.deceasedPhotoUrl}
                    onUploaded={(url) => setField("deceasedPhotoUrl", url)}
                    disabled={saving}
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
              <dt>입관 일시</dt>
              <dd>
                {formatKstDateTime(viewRoom.encoffinAt || viewRoom.startAt)}
              </dd>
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
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              setMessage("");
              setError("");
              try {
                const res = await fetch("/api/rooms/funein-sync?force=1", {
                  method: "POST",
                });
                const data = await res.json();
                if (!res.ok) {
                  setError(data.error || "funein 동기화에 실패했습니다.");
                } else {
                  const auth = data.authUsed ? " · 로그인사용" : "";
                  const errs =
                    Array.isArray(data.errors) && data.errors.length
                      ? ` · 경고 ${data.errors[0]}`
                      : "";
                  setMessage(
                    `funein 동기화: 가져옴 ${data.fetched} · 신규 ${data.created} · 갱신 ${data.updated} · 종료 ${data.closed}${auth}${errs}`
                  );
                }
              } catch {
                setError("funein 동기화에 실패했습니다.");
              }
              await load({ sync: false });
            }}
          >
            funein 동기화
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openCreate()}>
            빈소등록
          </button>
        </div>
      </div>
      <p style={{ color: "var(--muted)" }}>
        빈소는 101호·102호·201호·202호 중에서 고릅니다. 같은 빈소는 입실 ~ 발인 기간이 겹치게
        등록할 수 없습니다. 시각은 KST 기준이며, funein에서는 입관/발인을 가져오고(로그인 시
        manage2에서 입실도 보강) 「funein 동기화」로 맞출 수 있습니다.
      </p>

      {message && <div className="msg ok">{message}</div>}
      {formModal}
      {viewModal}

      <div className="room-board">
        {board.map(({ name, current, next }) => {
          const focus = current || next;
          const enterAt = focus
            ? formatKstMonthDayTime(focus.startAt)
            : "";
          const encoffinAt = focus
            ? formatKstMonthDayTime(focus.encoffinAt || focus.startAt)
            : "";
          const farewellAt = focus
            ? formatKstMonthDayTime(focus.farewellAt || focus.endAt)
            : "";
          return (
            <button
              key={name}
              type="button"
              className={`room-board-card ${current ? "busy" : "free"}`}
              disabled={!!current}
              aria-disabled={!!current}
              title={
                current
                  ? `${name}은(는) 발인 일시(${farewellAt}) 전까지 사용 중입니다.`
                  : `${name} 등록하기`
              }
              onClick={() => {
                if (!current) openCreate(name);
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
                <div className="room-board-state">비어 있음 · 눌러서 등록</div>
              )}
              {focus ? (
                <div className="room-board-times">
                  {!current && next ? (
                    <div className="room-board-sub room-board-next-label">다음 일정</div>
                  ) : null}
                  <div className="room-board-sub">입실 {enterAt}</div>
                  <div className="room-board-sub">입관 {encoffinAt}</div>
                  <div className="room-board-sub">발인 {farewellAt}</div>
                  {current && next ? (
                    <div className="room-board-sub room-board-next-label">
                      다음 입실 {formatKstMonthDayTime(next.startAt)}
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
        <CalendarBoard rooms={shown} onSelect={(room) => setViewRoom(room as Room)} />
      </div>

      <div className="table-wrap">
        <table className="room-list-table">
          <thead>
            <tr>
              <th>빈소</th>
              <th>고인/상주</th>
              <th>입실 / 입관 / 발인</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((room) => (
              <tr key={room.id}>
                <td>
                  <span className="room-list-room">
                    <RoomChip name={room.roomName} /> {room.roomName}
                    <span className={`badge ${room.status}`}>
                      {ROOM_STATUS_LABEL[room.status] || room.status}
                    </span>
                  </span>
                </td>
                <td>
                  {room.deceasedName} · {room.hostName}
                </td>
                <td>
                  {formatKstMonthDayTime(room.startAt)}
                  <br />
                  {formatKstMonthDayTime(room.encoffinAt || room.startAt)}
                  <br />
                  {formatKstMonthDayTime(room.farewellAt || room.endAt)}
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
