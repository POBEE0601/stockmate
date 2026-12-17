import type { Block } from "./score";
import type { Forecast } from "./forecast";

export type ModeId = "conservative" | "neutral" | "aggressive";
export type Weights = { technical: number; fundamental: number; macro: number; sentiment: number };

export const MODES: Record<ModeId, { label: string; blurb: string; weights: Weights; emphasis: "p10" | "p50" | "p90" }> = {
  conservative: {
    label: "보수",
    blurb: "재무와 하락 폭을 먼저 봅니다. 재무가 없으면 방향을 말하지 않습니다.",
    weights: { technical: 0.15, fundamental: 0.45, macro: 0.3, sentiment: 0.1 },
    emphasis: "p10",
  },
  neutral: {
    label: "중립",
    blurb: "차트·재무·시장·애널리스트를 이 비중으로 봅니다. 비중은 검증 전 가정입니다.",
    weights: { technical: 0.3, fundamental: 0.3, macro: 0.2, sentiment: 0.2 },
    emphasis: "p50",
  },
  aggressive: {
    label: "공격",
    blurb: "차트 추세를 크게 봅니다. 없는 재무는 낙관으로 채우지 않습니다.",
    weights: { technical: 0.5, fundamental: 0.2, macro: 0.15, sentiment: 0.15 },
    emphasis: "p90",
  },
};

const BLOCK_NAME: Record<keyof Weights, string> = {
  technical: "차트",
  fundamental: "재무",
  macro: "시장",
  sentiment: "애널리스트",
};

export type ModeView = {
  id: ModeId;
  label: string;
  blurb: string;
  weights: Weights;
  coverage: number;
  missing: string[];
  partial: boolean;
  hold: boolean;
  score: number | null;
  stance: string;
  emphasis: "p10" | "p50" | "p90";
  headlines: Record<string, string>;
};

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
const pct = (n: number, px: number) => `${n >= px ? "+" : ""}${((n / px - 1) * 100).toFixed(1)}%`;

export function buildModes(
  blocks: Record<keyof Weights, Block>,
  forecast: Forecast,
  name: string,
  price: number,
): ModeView[] {
  return (Object.keys(MODES) as ModeId[]).map((id) => {
    const mode = MODES[id];
    const missing: string[] = [];
    let present = 0;
    let acc = 0;
    (Object.keys(mode.weights) as (keyof Weights)[]).forEach((k) => {
      if (!blocks[k].signals.length) missing.push(BLOCK_NAME[k]);
      else {
        present += mode.weights[k];
        acc += blocks[k].score * mode.weights[k];
      }
    });
    const fundMissing = blocks.fundamental.signals.length === 0;
    const hold = present < 0.6 || (id === "conservative" && fundMissing);
    const partial = missing.length > 0 && !hold;
    const score = hold || present === 0 ? null : acc / present;
    const stance = hold ? "판단 보류" : score! > 25 ? "관측 신호가 플러스" : score! < -25 ? "관측 신호가 마이너스" : "신호가 엇갈림";
    const headlines: Record<string, string> = {};
    for (const [label, t] of Object.entries(forecast.targets)) {
      const focus = t[mode.emphasis];
      const tail = mode.emphasis === "p10" ? "하단 10%" : mode.emphasis === "p90" ? "상단 10%" : "중앙값";
      if (hold) {
        const why = id === "conservative" && fundMissing
          ? `${name} 재무 항목이 조회되지 않아 보수 모드에서는 방향을 말하지 않습니다.`
          : `${name}은 이 모드 비중 중 ${Math.round(present * 100)}%만 숫자가 있어 의견을 보류합니다.`;
        headlines[label] = `${why} ${label} 가격 분포의 ${tail}은 ${fmt(focus)}(${pct(focus, price)}), 80% 구간은 ${fmt(t.p10)}~${fmt(t.p90)}입니다. 빠진 항목은 0점으로 넣지 않았습니다.`;
      } else {
        const gap = missing.length ? ` 빠진 ${missing.join("·")}은 점수에 넣지 않았습니다.` : "";
        headlines[label] = `${name} ${label} ${tail}은 ${fmt(focus)}(${pct(focus, price)})이고, 80% 구간은 ${fmt(t.p10)}~${fmt(t.p90)}입니다.${gap} 이 숫자는 과거 수익률을 다시 뽑은 분포입니다.`;
      }
    }
    return {
      id, label: mode.label, blurb: mode.blurb, weights: mode.weights,
      coverage: present, missing, partial, hold, score, stance, emphasis: mode.emphasis, headlines,
    };
  });
}
