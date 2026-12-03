import type { Locale } from "./types";

export type GuideStepLocalized = {
  meta: string;
  title: string;
  items: string[];
};

/** GUIDE_STEPS와 1:1 — API·DB 미완료 시 공개 페이지 즉시 표시용 */
export const GUIDE_STEPS_EN: GuideStepLocalized[] = [
  {
    meta: "01 · Advance Consultation",
    title: "Visit the Funeral Hall and Pre-consultation",
    items: [
      "A funeral director will explain the full funeral process in advance.",
      "We confirm the expected number of mourners and assign an available funeral room.",
      "Consultation is available 24 hours a day; you may consult before passing as well.",
    ],
  },
  {
    meta: "02 · Day of Passing · Day 1",
    title: "Passing and Enshrinement",
    items: [
      "Obtain a death certificate from a physician. Please allow enough time for cremation booking and death registration.",
      "The deceased is brought to the funeral hall by a dedicated vehicle and enshrined with care.",
      "The host family consults with the director on schedule, funeral room, mourning dress, and staff support.",
    ],
  },
  {
    meta: "03 · Day 2",
    title: "Funeral Room Setup and Encoffining",
    items: [
      "The altar and portrait are prepared and the funeral room is opened according to religion and family custom.",
      "Notice is sent, the family dresses in mourning attire, and mourners are received.",
      "Embalming and encoffining take place before the farewell; the family may attend.",
    ],
  },
  {
    meta: "04 · Day 3",
    title: "Farewell and Burial Site",
    items: [
      "After the farewell ceremony, the casket is carried to the burial vehicle and departs for the burial site.",
      "After the ceremony, transport continues to the burial site or crematory as arranged.",
      "Follow the funeral director’s guidance step by step.",
    ],
  },
  {
    meta: "05 · After the Funeral",
    title: "Burial · Cremation · Enshrinement",
    items: [
      "If burial is chosen, the casket is lowered at the burial site.",
      "If cremation is chosen, confirm cremation reservations before visiting the facility.",
      "After cremation, ashes may be enshrined in a columbarium, natural burial, or as the family wishes.",
    ],
  },
];

export const GUIDE_STEPS_ZH: GuideStepLocalized[] = [
  {
    meta: "01 · 事前咨询",
    title: "殡仪馆参观与事前咨询",
    items: [
      "由专业殡葬指导师说明全流程事前咨询。",
      "确认预计吊唁人数后安排可用灵堂。",
      "24小时可咨询，临终前也可提前预约咨询。",
    ],
  },
  {
    meta: "02 · 逝世当日 · 第1天",
    title: "临终与遗体安放",
    items: [
      "请医师开具死亡诊断书，并为火化预约与死亡登记预留充足时间。",
      "专用运灵车将故人迎至殡仪馆，在安放室恭敬安放。",
      "丧主与家属与指导师商定日程、灵堂、丧服及协助人员等。",
    ],
  },
  {
    meta: "03 · 第2天",
    title: "设灵与入殓",
    items: [
      "依宗教与家属礼俗设置灵位、遗像并布置灵堂。",
      "发出讣告，丧主与家人着丧服后接待吊唁宾客。",
      "发引前一天进行防腐与入殓，家属可陪同。",
    ],
  },
  {
    meta: "04 · 第3天",
    title: "发引与前往安葬地",
    items: [
      "发引仪式后，灵柩上车前往安葬地。",
      "仪式结束后，按安排运送至墓地或火葬设施。",
      "请按殡葬指导师指引依次进行。",
    ],
  },
  {
    meta: "05 · 葬礼之后",
    title: "下葬 · 火化 · 安放",
    items: [
      "若选择土葬，在墓地举行下棺仪式。",
      "若选择火化，请先确认火化预约后再前往设施。",
      "火化后，可将骨灰安放于灵骨塔、自然葬或家属希望的方式。",
    ],
  },
];

export function guideStepsFromCatalog(locale: Locale): GuideStepLocalized[] | null {
  if (locale === "en") return GUIDE_STEPS_EN;
  if (locale === "zh") return GUIDE_STEPS_ZH;
  return null;
}