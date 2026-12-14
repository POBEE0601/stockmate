import { formatKRW, formatMan, formatPct } from "@/lib/format";
import type { Derived } from "@/lib/types";
import { getStock } from "@/lib/stocks";

export type BriefBlock = {
  title: string;
  body: string;
};

function indexPct(id: string) {
  return getStock(id)?.changePct ?? 0;
}

export function buildBriefing(book: Derived): { lead: string; blocks: BriefBlock[] } {
  const kospi = formatPct(indexPct("kospi"));
  const kosdaq = formatPct(indexPct("kosdaq"));
  const spx = formatPct(indexPct("spx"));
  const ndx = formatPct(indexPct("ndx"));
  const market = `코스피 ${kospi}, 코스닥 ${kosdaq}, S&P 500 ${spx}, 나스닥 ${ndx}. 국내와 미국의 결이 달라서 환산 손익만으로 장을 단정하지 않는 편이 낫다.`;

  if (book.holdings.length === 0) {
    return {
      lead: "보유 종목이 없다. 아래 지수는 오늘의 데모 기준 등락이고, 종목을 사면 이 글이 보유 기준으로 다시 쓰인다.",
      blocks: [
        { title: "시장", body: market },
        {
          title: "현금",
          body: `주문 가능 현금은 ${formatKRW(book.cash)}이다. 수수료와 세금은 빠져 있는 모의 장부다.`,
        },
        {
          title: "읽는 법",
          body: "수치는 2026년 12월 14일 데모 시세다. 투자 권유가 아니다.",
        },
      ],
    };
  }

  const ranked = [...book.holdings].sort((a, b) => b.dayPnl - a.dayPnl);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const semi = book.sectors.find((sector) => sector.label === "반도체");
  const topSector = book.sectors.find((sector) => sector.label !== "현금") ?? book.sectors[0];
  const direction = book.dayPnl >= 0 ? "플러스" : "마이너스";
  const lead =
    best.stock.id === worst.stock.id
      ? `오늘 장부는 ${direction}다. 보유가 ${best.stock.name} 하나에 모여 있고, 하루 손익은 ${formatMan(book.dayPnl)} 안팎이다.`
      : `오늘 장부는 ${direction}다. 하루 손익은 ${formatMan(book.dayPnl)} 안팎이고, 가장 크게 밀어 올린 종목은 ${best.stock.name}, 가장 많이 끌어내린 종목은 ${worst.stock.name}이다.`;

  const concentration =
    semi && semi.weight >= 40
      ? `반도체 비중 ${semi.weight.toFixed(0)}%. 엔비디아, 삼성전자, SK하이닉스가 같은 방향을 타면 하루 등락이 커진다.`
      : `가장 큰 업종은 ${topSector?.label ?? "현금"} ${topSector ? topSector.weight.toFixed(0) : "0"}%. 한 테마에 장부가 과하게 실려 있지는 않다.`;

  const usdWeight = book.total === 0 ? 0 : (book.usdValue / book.total) * 100;

  return {
    lead,
    blocks: [
      { title: "시장", body: market },
      {
        title: "장부",
        body: `${concentration} 달러 자산 비중은 ${usdWeight.toFixed(0)}%이고, 적용 환율은 1달러당 1,382.50원으로 고정해 두었다.`,
      },
      {
        title: "여력",
        body: `주문 가능 현금은 ${formatKRW(book.cash)}이다. 지정가 주문은 현재가에 닿을 때만 즉시 체결된다.`,
      },
      {
        title: "읽는 법",
        body: "이 글은 데모 시세와 보유 수량으로 만든 설명이다. 호가, 세금, 환율 변동은 빠져 있다. 투자 권유가 아니다.",
      },
    ],
  };
}
