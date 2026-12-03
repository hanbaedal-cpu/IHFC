import type { Locale } from "./types";

export type FacilityLocalized = {
  name: string;
  size: string;
  desc: string;
};

/** FACILITIES와 1:1 — API·DB 미완료 시 공개 페이지 즉시 표시용 */
export const FACILITIES_EN: FacilityLocalized[] = [
  {
    name: "Room 101 (Special)",
    size: "Approx. 330㎡ (100 pyeong)",
    desc: "Premium funeral hall with a spacious reception room and private lounge",
  },
  {
    name: "Room 102 (Standard)",
    size: "Approx. 165㎡ (50 pyeong)",
    desc: "A neat funeral hall where the family can stay comfortably",
  },
  {
    name: "Room 201 (VIP)",
    size: "Approx. 330㎡ (100 pyeong)",
    desc: "Top-tier hall with a private entrance and dedicated family room",
  },
  {
    name: "Room 202 (Special)",
    size: "Approx. 200㎡ (60 pyeong)",
    desc: "Special hall with a bright reception area and shower room",
  },
  {
    name: "Enshrinement Room",
    size: "Family may observe",
    desc: "Dedicated room for respectful washing and placing the deceased in the casket",
  },
  {
    name: "Repose Room",
    size: "Full hygienic refrigeration",
    desc: "A clean space dedicated to respectfully housing the deceased",
  },
  {
    name: "Shower Room",
    size: "Available 24 hours",
    desc: "A hygienic space to wash and freshen during the funeral period",
  },
  {
    name: "Family Lounge",
    size: "Private to each funeral hall",
    desc: "Dedicated lounge for resting comfortably during an extended funeral",
  },
  {
    name: "Kitchen",
    size: "Family-only cooking area",
    desc: "Kitchen for preparing food for mourners",
  },
];

export const FACILITIES_ZH: FacilityLocalized[] = [
  {
    name: "101号（特室）",
    size: "约330㎡（100坪）",
    desc: "设有宽敞接待厅与独立休息厅的高端灵堂",
  },
  {
    name: "102号（一般室）",
    size: "约165㎡（50坪）",
    desc: "整洁舒适、家属可安心停留的灵堂",
  },
  {
    name: "201号（VIP）",
    size: "约330㎡（100坪）",
    desc: "独立出入口与专用家属室的顶级灵堂",
  },
  {
    name: "202号（特室）",
    size: "约200㎡（60坪）",
    desc: "采光良好的接待厅并配有淋浴间的特室灵堂",
  },
  {
    name: "入殓室",
    size: "家属可旁观",
    desc: "恭洗遗体并入棺的整洁专用室",
  },
  {
    name: "安放室",
    size: "完备卫生冷藏设施",
    desc: "恭敬安放故人的洁净专用空间",
  },
  {
    name: "淋浴间",
    size: "24小时可用",
    desc: "丧礼期间梳洗整理的卫生空间",
  },
  {
    name: "家属休息室",
    size: "各灵堂独立空间",
    desc: "为较长丧礼期间休息而设的专用休息室",
  },
  {
    name: "厨房",
    size: "家属专用烹饪空间",
    desc: "为接待吊唁宾客准备餐食的厨房",
  },
];

export function facilitiesFromCatalog(locale: Locale): FacilityLocalized[] | null {
  if (locale === "en") return FACILITIES_EN;
  if (locale === "zh") return FACILITIES_ZH;
  return null;
}