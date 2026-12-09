"use client";

import { useEffect, useMemo, useState } from "react";
import { CmsEditorStage } from "@/components/admin/cms/CmsEditorStage";
import { CmsSlotPanel } from "@/components/admin/cms/CmsSlotPanel";
import {
  LOCATION_FIELD_DEFS,
  displayLocValue,
  type LocationFieldId,
} from "@/components/admin/cms/CmsLocationPanel";
import { SiteFooter } from "@/components/home/SiteFooter";
import { googleMapsUrls } from "@/lib/i18n/location-display";
import { t } from "@/lib/i18n/dictionaries";
import type { CmsSlotDef } from "@/lib/cms-slots";
import {
  pickSlotStyles,
  type CmsSlotStyle,
} from "@/lib/cms-slot-style";
import { locationSlotInlineStyle } from "@/lib/page-visual";
import {
  DEFAULT_VISUAL_STYLE,
  pickVisualStyle,
  type VisualStyle,
} from "@/lib/visual-style";

type LocValues = Record<LocationFieldId, string>;

const emptyLoc = Object.fromEntries(
  LOCATION_FIELD_DEFS.map((d) => [d.id, ""])
) as LocValues;

const LOC_SLOTS: CmsSlotDef[] = [
  { id: "locMap", label: "지도 이미지", kind: "image", field: "locationMapUrl" },
  ...LOCATION_FIELD_DEFS.map(
    (d): CmsSlotDef => ({
      id: d.id,
      label: d.label,
      kind: "text",
      field: d.id,
      multiline: d.multiline,
    })
  ),
];

/** 오시는길 전용 편집기: 공개 /location 페이지와 같은 구조를 미리보고, 요소를 클릭해 편집 */
export function CmsLocationEditor() {
  const [values, setValues] = useState<LocValues>(emptyLoc);
  const [mapUrl, setMapUrl] = useState("");
  const [site, setSite] = useState({
    siteName: "",
    address: "",
    phone: "",
    hospitalPhone: "",
  });
  const [slotStyles, setSlotStyles] = useState<Record<string, CmsSlotStyle>>({});
  const [pageMeta, setPageMeta] = useState<{
    fontSizePercent: number;
    visual: VisualStyle;
  }>({ fontSizePercent: 100, visual: { ...DEFAULT_VISUAL_STYLE } });
  const [active, setActive] = useState<string>("locTitle");
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);
  const [saving, setSaving] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setMessageError(isError);
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/pages?key=location").then((r) => r.json()),
    ]).then(([s, p]) => {
      const raw = s.settings || {};
      const page = p.item || {};
      const next = { ...emptyLoc };
      for (const def of LOCATION_FIELD_DEFS) {
        next[def.id] = String(raw[def.id] ?? "");
      }
      // 예전에 전용 페이지(제목·본문)에서 편집한 값은 이어받음
      const pageTitle = String(page.title ?? "").trim();
      const pageBody = String(page.body ?? "").trim();
      if (!next.locTitle && pageTitle && pageTitle !== t("ko", "location.title")) {
        next.locTitle = pageTitle;
      }
      if (!next.locLead && pageBody && pageBody !== t("ko", "location.lead")) {
        next.locLead = pageBody;
      }
      setValues(next);
      setMapUrl(String(raw.locationMapUrl ?? ""));
      setSite({
        siteName: raw.siteName || "",
        address: raw.address || "",
        phone: raw.phone || "",
        hospitalPhone: raw.hospitalPhone || "",
      });
      setSlotStyles(pickSlotStyles(page as Record<string, unknown>));
      setPageMeta({
        fontSizePercent:
          typeof page.fontSizePercent === "number" ? page.fontSizePercent : 100,
        visual: pickVisualStyle(page as Record<string, unknown>),
      });
    });
  }, []);

  const phone = site.phone || "032-500-0444";
  const hospitalPhone = site.hospitalPhone || "032-500-0114";
  const tel = phone.replace(/\D/g, "");
  const show = (field: LocationFieldId) => displayLocValue(values, field);

  /** 미리보기 요소를 클릭 가능한 편집 슬롯으로 만든다 */
  const sp = (field: LocationFieldId, base = "") => ({
    className: `${base} cms-editable-slot${active === field ? " is-selected" : ""}`.trim(),
    "data-slot": field,
    role: "button" as const,
    tabIndex: 0,
    style: locationSlotInlineStyle(slotStyles, field),
    onClick: (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setActive(field);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        setActive(field);
      }
    },
  });

  const activeDef = LOC_SLOTS.find((s) => s.id === active) ?? LOC_SLOTS[1];

  function textValue(): string {
    if (activeDef.kind !== "text") return "";
    return show(activeDef.id as LocationFieldId);
  }

  function setText(value: string) {
    if (activeDef.kind !== "text") return;
    setValues((v) => ({ ...v, [activeDef.id]: value }));
  }

  const blockStyle: CmsSlotStyle = useMemo(
    () => ({
      fontFamily: pageMeta.visual.fontFamily,
      fontSizePercent: pageMeta.fontSizePercent,
      textColor: pageMeta.visual.textColor,
      backgroundColor: pageMeta.visual.backgroundColor,
      emphasis: pageMeta.visual.emphasis,
    }),
    [pageMeta]
  );

  async function save() {
    setSaving(true);
    notify("");
    const settingsRes = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, locationMapUrl: mapUrl }),
    });
    if (!settingsRes.ok) {
      setSaving(false);
      notify("저장에 실패했습니다.", true);
      return;
    }
    // 전용 페이지(제목·본문·스타일)도 같은 값으로 맞춰 둔다
    const pageRes = await fetch("/api/pages", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: "location",
        title: show("locTitle") || t("ko", "location.title"),
        subtitle: "",
        body: show("locLead"),
        fontSizePercent: pageMeta.fontSizePercent,
        slotStyles,
        ...pageMeta.visual,
      }),
    });
    setSaving(false);
    if (pageRes.ok) {
      setPendingSave(false);
      notify("저장되었습니다.");
    } else {
      notify("저장에 실패했습니다.", true);
    }
  }

  async function resetAll() {
    if (!confirm("오시는길 문구를 기본값으로 초기화할까요?")) return;
    await fetch("/api/pages?key=location", { method: "DELETE" });
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...emptyLoc, locationMapUrl: "" }),
    });
    setValues({ ...emptyLoc });
    setMapUrl("");
    setSlotStyles({});
    setMessage("기본값으로 초기화되었습니다.");
  }

  const transport = [
    {
      key: "subway",
      title: "locSubwayTitle",
      lines: ["locSubwayL1", "locSubwayL2"],
      icon: t("ko", "transport.icon.subway"),
    },
    {
      key: "bus",
      title: "locBusTitle",
      lines: ["locBusL1", "locBusL2", "locBusL3"],
      icon: t("ko", "transport.icon.bus"),
    },
    {
      key: "car",
      title: "locCarTitle",
      lines: ["locCarL1", "locCarL2"],
      icon: t("ko", "transport.icon.car"),
    },
    {
      key: "parking",
      title: "locParkingTitle",
      lines: ["locParkingL1", "locParkingL2"],
      icon: "P",
    },
  ] as const;

  return (
    <CmsEditorStage
      preview={
        <div className="cms-preview-surface">
          <section className="loc-page admin-visual-section">
            <div className="loc-wrap">
              <div className="loc-head">
                <div>
                  <p {...sp("locLabel", "loc-label")}>{show("locLabel")}</p>
                  <h1 {...sp("locTitle", "loc-title")}>{show("locTitle")}</h1>
                  <p {...sp("locLead", "loc-lead")}>{show("locLead")}</p>
                </div>
                <a
                  className="loc-consult"
                  href={`tel:${tel}`}
                  onClick={(e) => e.preventDefault()}
                >
                  ☎ <span {...sp("locConsultLabel")}>{show("locConsultLabel")}</span>{" "}
                  {phone}
                </a>
              </div>

              <div className="loc-main">
                <div className="loc-address">
                  <div>
                    <p {...sp("locAddressLabel", "loc-address-label")}>
                      {show("locAddressLabel")}
                    </p>
                    <h2 className="loc-address-title">
                      {site.siteName || "근로복지공단 인천병원 장례식장"}
                    </h2>
                    <div className="loc-rows">
                      <div className="loc-row">
                        <span className="loc-row-icon">📍</span>
                        <p className="loc-row-text">
                          <span {...sp("locAddressLine1")}>{show("locAddressLine1")}</span>
                          <br />
                          <span {...sp("locAddressLine2")}>{show("locAddressLine2")}</span>
                          <span className="loc-row-muted">
                            <span {...sp("locZip")}>{show("locZip")}</span> 21417
                          </span>
                        </p>
                      </div>
                      <div className="loc-row">
                        <span className="loc-row-icon">☎</span>
                        <p className="loc-row-text">
                          <span {...sp("locHallPhone")}>{show("locHallPhone")}</span> {phone}
                          <span className="loc-row-muted">
                            <span {...sp("locHospitalPhone")}>
                              {show("locHospitalPhone")}
                            </span>{" "}
                            {hospitalPhone}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="loc-actions">
                    <button type="button" className="loc-copy-btn">
                      <span {...sp("locCopyLabel")}>{show("locCopyLabel")}</span>
                    </button>
                    <a
                      className="loc-call-btn"
                      href={`tel:${tel}`}
                      onClick={(e) => e.preventDefault()}
                    >
                      ☎ <span {...sp("locCallLabel")}>{show("locCallLabel")}</span>
                    </a>
                  </div>
                </div>

                <div
                  className={`loc-map cms-editable-slot${active === "locMap" ? " is-selected" : ""}`}
                  data-slot="locMap"
                  role="button"
                  tabIndex={0}
                  onClick={() => setActive("locMap")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActive("locMap");
                    }
                  }}
                >
                  {mapUrl.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className="loc-map-frame"
                      src={mapUrl.trim()}
                      alt="오시는길 지도 이미지 미리보기"
                    />
                  ) : (
                    <iframe
                      className="loc-map-frame"
                      title="근로복지공단 인천병원 지도"
                      src={googleMapsUrls("ko").embed}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  )}
                </div>
              </div>

              <div className="loc-transport">
                {transport.map((item) => (
                  <article key={item.key} className="loc-card">
                    <div className="loc-card-icon">{item.icon}</div>
                    <h3 {...sp(item.title, "loc-card-title")}>{show(item.title)}</h3>
                    <ul className="loc-card-list">
                      {item.lines.map((field) => (
                        <li key={field}>
                          <span className="loc-dot" />
                          <span {...sp(field)}>{show(field)}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>

              <div className="loc-foot">
                <p className="loc-note">
                  <span aria-hidden>ⓘ</span>
                  <span {...sp("locNote")}>{show("locNote")}</span>
                </p>
                <a
                  href={`tel:${tel}`}
                  className="loc-inquiry"
                  onClick={(e) => e.preventDefault()}
                >
                  → <span {...sp("locInquiry")}>{show("locInquiry")}</span>
                </a>
              </div>
            </div>
          </section>

          <SiteFooter
            siteName={site.siteName || "근로복지공단 인천병원 장례식장"}
            address={site.address}
            phone={phone}
            locale="ko"
          />
        </div>
      }
      panel={
        <CmsSlotPanel
          pathLabel={`location.${active}`}
          slots={LOC_SLOTS}
          activeSlotId={activeDef.id}
          onSelectSlot={setActive}
          slotStyles={slotStyles}
          onSlotStylesChange={setSlotStyles}
          textValue={textValue()}
          onTextChange={setText}
          imageUrl={mapUrl}
          onImageUrlChange={(url) => {
            setMapUrl(url);
            setPendingSave(true);
            notify("지도 이미지가 선택되었습니다. 아래 「저장」을 눌러야 반영됩니다.");
          }}
          blockStyle={blockStyle}
          onBlockStyleChange={(next) =>
            setPageMeta((m) => ({
              fontSizePercent: next.fontSizePercent ?? m.fontSizePercent,
              visual: {
                ...m.visual,
                fontFamily: next.fontFamily ?? m.visual.fontFamily,
                textColor: next.textColor ?? m.visual.textColor,
                backgroundColor: next.backgroundColor ?? m.visual.backgroundColor,
                emphasis: next.emphasis ?? m.visual.emphasis,
              },
            }))
          }
          onSave={save}
          saving={saving}
          message={message}
          messageError={messageError}
          pendingSave={pendingSave}
          extraActions={
            <div className="cms-slot-extra">
              <button type="button" className="btn btn-ghost" onClick={resetAll}>
                기본값 복구
              </button>
            </div>
          }
        />
      }
    />
  );
}
