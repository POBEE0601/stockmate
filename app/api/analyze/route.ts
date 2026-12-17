import { NextRequest, NextResponse } from "next/server";
import { resolveSymbol, getHistory, getFundamentals, getNews, getMacro } from "@/lib/data";
import { technical, fundamental, sentiment, macro } from "@/lib/score";
import { monteCarlo } from "@/lib/forecast";
import { buildNarrative } from "@/lib/narrative";
import { buildModes } from "@/lib/view";
import { saveAnalysis } from "@/lib/history";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query || typeof query !== "string" || query.length > 60) return NextResponse.json({ error: "종목명 또는 코드를 입력하세요." }, { status: 400 });

    const symbol = await resolveSymbol(query);
    const [bars, f, macroItems] = await Promise.all([getHistory(symbol), getFundamentals(symbol), getMacro()]);
    if (bars.length < 130) return NextResponse.json({ error: "가격 데이터가 부족합니다(상장 6개월 미만 등)." }, { status: 422 });

    const name = f?.price?.longName ?? f?.price?.shortName ?? symbol;
    const news = await getNews(symbol, name);
    const tech = technical(bars);
    const fund = fundamental(f);
    const sent = sentiment(f, tech.indicators.px);
    const mac = macro(macroItems, symbol);
    const blocks = { technical: tech.block, fundamental: fund, macro: mac, sentiment: sent };
    const forecast = monteCarlo(bars.map((b) => b.close), 60);
    const modes = buildModes(blocks, forecast, name, tech.indicators.px);
    const narrative = buildNarrative({ price: tech.indicators.px, blocks, forecast, indicators: tech.indicators });
    const coverage = modes.find((m) => m.id === "neutral")?.coverage ?? 0;
    const saved = await saveAnalysis({
      query: query.trim(),
      symbol,
      name,
      asOf: bars[bars.length - 1].date,
      price: tech.indicators.px,
      currency: f?.price?.currency ?? "",
      coverage,
    });

    return NextResponse.json({
      symbol, name, currency: f?.price?.currency ?? "", asOf: bars[bars.length - 1].date, price: tech.indicators.px,
      saved, modes, blocks, indicators: tech.indicators, fundamentals: fund.metrics,
      series: tech.series, macro: macroItems, news, forecast, narrative,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "분석 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
