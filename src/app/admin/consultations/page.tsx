"use client";

import { useEffect, useState } from "react";
import { formatPhone } from "@/lib/utils";
import { formatKstDateTime } from "@/lib/time";

type Item = {
  _id: string;
  name: string;
  phone: string;
  status: "new" | "contacted" | "closed";
  adminNote?: string;
  createdAt: string;
};

export default function ConsultationsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const res = await fetch("/api/consultations");
    const data = await res.json();
    setItems(data.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: Item["status"]) {
    setMessage("");
    try {
      const res = await fetch("/api/consultations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(data?.error || "상태 변경에 실패했습니다.");
        return;
      }
      setMessage(
        status === "closed"
          ? "상담을 종료 처리했습니다."
          : "연락완료로 변경했습니다."
      );
      await load();
    } catch {
      setMessage("상태 변경 중 오류가 발생했습니다.");
    }
  }

  async function removeItem(item: Item) {
    if (!confirm(`'${item.name}' 상담 신청을 삭제할까요?`)) return;
    setMessage("");
    try {
      const res = await fetch(`/api/consultations?id=${item._id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(data?.error || "삭제에 실패했습니다.");
        return;
      }
      setMessage("삭제되었습니다.");
      await load();
    } catch {
      setMessage("삭제 중 오류가 발생했습니다.");
    }
  }

  return (
    <div>
      <h1>상담 신청 리스트</h1>
      {message && (
        <div
          className={
            message.includes("실패") || message.includes("오류")
              ? "msg err"
              : "msg ok"
          }
        >
          {message}
        </div>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>이름</th>
              <th>연락처</th>
              <th>상태</th>
              <th>신청일시</th>
              <th>처리</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                <td>{item.name}</td>
                <td>{formatPhone(item.phone)}</td>
                <td>
                  <span className={`badge ${item.status}`}>{item.status}</span>
                </td>
                <td>{formatKstDateTime(item.createdAt)}</td>
                <td>
                  <div className="inline-actions">
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => updateStatus(item._id, "contacted")}
                    >
                      연락완료
                    </button>
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => updateStatus(item._id, "closed")}
                    >
                      종료
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      type="button"
                      onClick={() => removeItem(item)}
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
