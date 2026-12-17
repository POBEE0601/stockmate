import type { Block, Signal } from "./score";
import type { Forecast } from "./forecast";

const NAMES: Record<string, string> = { technical: "차트", fundamental: "재무", macro: "시장·경제", sentiment: "애널리스트" };

export type Narrative = {
  positives: string[];
  negatives: string[];
  scenarios: { title: string; prob: number; range: string; text: string; tone: "up" | "flat" | "down" }[];
  checkpoints: string[];
};

export function buildNarrative(p: {
  price: number;
  blocks: Record<string, Block>;
  forecast: Forecast;
  indicators: { s20?: number | null; s60?: number | null; lo52: number; hi52: number };
}): Narrative {
  const all: (Signal & { src: string })[] = Object.entries(p.blocks).flatMap(([k, b]) => b.signals.map((s) => ({ ...s, src: NAMES[k] })));
  const pos = all.filter((s) => s.score >= 20).sort((a, b) => b.score - a.score).slice(0, 4);
  const neg = all.filter((s) => s.score <= -20).sort((a, b) => a.score - b.score).slice(0, 4);
  const line = (s: Signal & { src: string }) => `[${s.src}] ${s.label} ${s.value} — ${s.note}`;
  const px = p.price;
  const sc = Object.fromEntries(p.forecast.scenarios.map((x) => [x.key, x]));
  const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
  const ind = p.indicators;
  const bucket = "3개월 뒤 현재가 대비 +8%와 -8%로 나눈 비율입니다. 8% 기준은 검증 전 가정입니다.";

  return {
    positives: pos.map(line),
    negatives: neg.map(line),
    scenarios: [
      { title: "분포 상단 (+8% 초과)", prob: sc.bull.prob, tone: "up", range: sc.bull.prob ? `그 구간의 중앙값 ${fmt(sc.bull.median)}` : "해당 경로 없음", text: bucket },
      { title: "분포 중간 (±8% 이내)", prob: sc.base.prob, tone: "flat", range: sc.base.prob ? `그 구간의 중앙값 ${fmt(sc.base.median)}` : "해당 경로 없음", text: bucket },
      { title: "분포 하단 (-8% 미만)", prob: sc.bear.prob, tone: "down", range: sc.bear.prob ? `그 구간의 중앙값 ${fmt(sc.bear.median)}` : "해당 경로 없음", text: bucket },
    ],
    checkpoints: [
      ind.s20 ? `20일 이동평균 ${fmt(ind.s20)}` : "",
      ind.s60 ? `60일 이동평균 ${fmt(ind.s60)}` : "",
      `52주 범위 ${fmt(ind.lo52)} ~ ${fmt(ind.hi52)}`,
      `현재가 ${fmt(px)}`,
    ].filter(Boolean),
  };
}
