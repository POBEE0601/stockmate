"use client";
import { useEffect, useState } from "react";
import { ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis, Tooltip, CartesianGrid, Bar, ReferenceLine } from "recharts";
import Help from "@/components/Help";
import { gloss } from "@/lib/glossary";

/* eslint-disable @typescript-eslint/no-explicit-any */
const fmt = (n: number | null | undefined, d = 0) => (n == null ? "-" : n.toLocaleString("ko-KR", { maximumFractionDigits: d }));
const tone = (s: number) => (s > 12 ? "text-emerald-300" : s < -12 ? "text-rose-300" : "text-amber-200");
const BLOCK_LABEL: Record<string, string> = { technical: "차트", fundamental: "재무", macro: "시장·경제", sentiment: "애널리스트" };
const HORIZONS = ["1주", "1개월", "3개월"] as const;
const TT = { contentStyle: { background: "rgba(14,20,36,.85)", border: "1px solid rgba(255,255,255,.2)", borderRadius: 12, backdropFilter: "blur(12px)" } };
const AX = { fill: "#9aa6bd", fontSize: 11 };

function Card({ title, help, helpTitle, align, children, className = "" }: any) {
  return (
    <section className={`glass p-5 md:p-6 ${className}`}>
      <h2 className="mb-4 flex items-center text-sm font-semibold tracking-wide text-slate-200">
        {title}
        {help && <Help title={helpTitle ?? "이게 뭐예요?"} align={align}>{help}</Help>}
      </h2>
      {children}
    </section>
  );
}

export default function Home() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [d, setD] = useState<any>(null);
  const [recent, setRecent] = useState<{ query: string; name: string; symbol: string }[]>([]);
  const [modeId, setModeId] = useState("neutral");
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>("3개월");

  useEffect(() => {
    fetch("/api/history").then((r) => r.json()).then((j) => setRecent(j.items ?? [])).catch(() => {});
  }, [d]);

  async function run(query: string, e?: React.FormEvent) {
    e?.preventDefault();
    const text = query.trim();
    if (!text) return;
    setQ(text);
    setLoading(true); setErr(""); setD(null);
    try {
      const r = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: text }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setD(j);
      setModeId("neutral");
      setHorizon("3개월");
    } catch (x: any) { setErr(x.message); } finally { setLoading(false); }
  }

  const mode = d?.modes?.find((m: any) => m.id === modeId) ?? d?.modes?.[1];
  const target = d ? d.forecast.targets[horizon] : null;
  const focus = target && mode ? target[mode.emphasis] : null;
  const fan = d?.forecast.fan.map((f: any) => ({ ...f, band: [f.p10, f.p90], band2: [f.p25, f.p75] }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-6">
        <h1 className="bg-gradient-to-r from-white via-sky-200 to-violet-300 bg-clip-text text-3xl font-extrabold text-transparent">종목 전망</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">종목 하나의 시세·재무·시장 숫자를 모아, 같은 사실을 보수·중립·공격 눈으로 보여 줍니다. 없는 숫자는 채우지 않고, 근거가 부족하면 방향을 말하지 않습니다.</p>
      </header>

      <form onSubmit={(e) => run(q, e)} className="glass flex flex-col gap-3 p-3 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 삼성전자, 005930, AAPL" className="glass-input flex-1 rounded-2xl px-5 py-3.5 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-300/60" />
        <button disabled={loading} className="glass-btn rounded-2xl px-8 py-3.5 font-bold text-slate-900 disabled:opacity-50">{loading ? "모으는 중…" : "분석하기"}</button>
      </form>
      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {recent.map((item) => (
            <button key={item.symbol} type="button" onClick={() => run(item.query || item.symbol)} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10">{item.name}</button>
          ))}
        </div>
      )}
      {err && <p className="glass mt-4 border-rose-400/30 p-4 text-sm text-rose-200">{err}</p>}
      {loading && (
        <div className="mt-6 space-y-3">
          <div className="glass h-28 animate-pulse" />
          <div className="glass h-40 animate-pulse" />
        </div>
      )}

      {d && mode && target && (
        <div className="mt-8 grid gap-5">
          <Card title={`${d.name} (${d.symbol})`} help="가격과 기준일은 Yahoo Finance 일봉의 마지막 날짜입니다. 재무 요약의 기준일은 따로 없을 수 있습니다." helpTitle="이 숫자의 출처">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-4xl font-extrabold">{fmt(d.price, d.price < 100 ? 2 : 0)} <span className="text-sm font-normal text-slate-400">{d.currency}</span></div>
                <div className="mt-1 text-xs text-slate-500">기준일 {d.asOf} · Yahoo Finance</div>
              </div>
              <div className="text-right">
                <div className={`text-2xl font-extrabold ${mode.hold ? "text-amber-200" : tone(mode.score ?? 0)}`}>{mode.stance}</div>
                <div className="text-xs text-slate-400">{mode.hold ? "의견을 내지 않음" : `가정 점수 ${mode.score.toFixed(0)} / ±100`}</div>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-200">{mode.headlines[horizon]}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {d.modes.map((m: any) => (
                <button key={m.id} type="button" onClick={() => setModeId(m.id)} className={`rounded-full px-4 py-2 text-sm ${m.id === modeId ? "bg-sky-300 font-bold text-slate-900" : "border border-white/15 text-slate-300"}`}>{m.label}</button>
              ))}
              <span className="mx-1 hidden w-px bg-white/15 sm:block" />
              {HORIZONS.map((h) => (
                <button key={h} type="button" onClick={() => setHorizon(h)} className={`rounded-full px-4 py-2 text-sm ${h === horizon ? "bg-white/90 font-bold text-slate-900" : "border border-white/15 text-slate-300"}`}>{h}</button>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">{mode.blurb} 조회된 비중 {Math.round(mode.coverage * 100)}%.{mode.missing.length ? ` 없음: ${mode.missing.join(", ")}.` : ""}</p>
          </Card>

          <Card title={mode.emphasis === "p10" ? `${horizon} 하단 10%` : mode.emphasis === "p90" ? `${horizon} 상단 10%` : `${horizon} 중앙값`} helpTitle="이 가격의 의미" help="4,000번 가상 경로 중 이 모드가 강조하는 지점입니다. 보수 모드는 하단 10%, 중립은 한가운데, 공격은 상단 10%입니다. 경로 자체는 모드를 바꿔도 같습니다.">
            <div className="text-4xl font-extrabold">{fmt(focus, d.price < 100 ? 2 : 0)}</div>
            <div className="mt-1 text-sm text-slate-400">80% 구간 {fmt(target.p10)} ~ {fmt(target.p90)}</div>
            <div className="mt-3 flex gap-4 text-xs text-slate-400">
              <span>현재가보다 위 {(target.probUp * 100).toFixed(0)}%</span>
              <span>현재가보다 아래 {(target.probDown * 100).toFixed(0)}%</span>
            </div>
            <ul className="mt-4 space-y-1 text-xs leading-relaxed text-slate-500">
              {d.forecast.assumptions.map((a: string) => <li key={a}>{a}</li>)}
            </ul>
          </Card>

          <Card title="조회된 근거" help="각 점수는 -100~+100 가정 규칙입니다. 규칙의 기준값(PER 12, RSI 70 등)은 과거 적중으로 맞춘 값이 아닙니다. 항목이 없으면 그 블록은 평균에서 빠집니다." helpTitle="점수는 가정">
            <Evidence d={d} weights={mode.weights} />
          </Card>

          <Card title="확인할 가격" help="지금 차트에서 읽은 가격입니다. 이 가격을 넘거나 깨졌는지는 다음 시세를 보고 확인하면 됩니다.">
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">{d.narrative.checkpoints.map((t: string) => <li key={t}>{t}</li>)}</ul>
          </Card>

          <details className="glass p-5 md:p-6">
            <summary className="cursor-pointer text-sm font-semibold text-slate-200">가격 분포와 차트 더 보기</summary>
            <div className="mt-4 h-64">
              <ResponsiveContainer>
                <ComposedChart data={fan}>
                  <CartesianGrid stroke="#ffffff12" />
                  <XAxis dataKey="day" tick={AX} unit="일" />
                  <YAxis domain={["auto", "auto"]} tick={AX} tickFormatter={(v) => fmt(v)} width={60} />
                  <Tooltip {...TT} formatter={(v: any) => (Array.isArray(v) ? v.map((x) => fmt(x)).join(" ~ ") : fmt(v))} labelFormatter={(l) => `${l}일 후`} />
                  <Area dataKey="band" name="80% 범위" stroke="none" fill="#38bdf8" fillOpacity={0.15} />
                  <Area dataKey="band2" name="50% 범위" stroke="none" fill="#38bdf8" fillOpacity={0.28} />
                  <Line dataKey="p50" name="중앙값" stroke="#7dd3fc" dot={false} strokeWidth={2.5} />
                  <ReferenceLine y={d.price} stroke="#cbd5e1" strokeDasharray="4 4" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {d.narrative.scenarios.map((s: any) => (
                <div key={s.title} className="glass-inner p-4">
                  <div className={`text-sm font-semibold ${s.tone === "up" ? "text-emerald-300" : s.tone === "down" ? "text-rose-300" : "text-amber-200"}`}>{s.title}</div>
                  <div className="mt-1 text-2xl font-extrabold">{(s.prob * 100).toFixed(0)}%</div>
                  <div className="text-xs text-slate-400">{s.range}</div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{s.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 h-72">
              <ResponsiveContainer>
                <ComposedChart data={d.series}>
                  <CartesianGrid stroke="#ffffff12" />
                  <XAxis dataKey="date" tick={AX} minTickGap={40} />
                  <YAxis domain={["auto", "auto"]} tick={AX} tickFormatter={(v) => fmt(v)} width={60} />
                  <Tooltip {...TT} formatter={(v: any) => fmt(v, 1)} />
                  <Line dataKey="bbU" stroke="#64748b" dot={false} strokeDasharray="3 3" name="볼린저 상단" />
                  <Line dataKey="bbL" stroke="#64748b" dot={false} strokeDasharray="3 3" name="볼린저 하단" />
                  <Line dataKey="s20" stroke="#fde047" dot={false} name="20일선" />
                  <Line dataKey="s60" stroke="#fb923c" dot={false} name="60일선" />
                  <Line dataKey="s120" stroke="#c4b5fd" dot={false} name="120일선" />
                  <Line dataKey="close" stroke="#f8fafc" dot={false} strokeWidth={2} name="종가" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div>
                <div className="mb-1 text-xs font-semibold text-slate-300">RSI<Help title="RSI">0~100입니다. 70 위는 단기 과열, 30 아래는 단기 침체로 보는 가정입니다.</Help></div>
                <div className="h-28"><ResponsiveContainer><ComposedChart data={d.series}><XAxis dataKey="date" hide /><YAxis domain={[0, 100]} tick={AX} width={30} /><ReferenceLine y={70} stroke="#fb718588" /><ReferenceLine y={30} stroke="#34d39988" /><Tooltip {...TT} formatter={(v: any) => fmt(v, 1)} /><Line dataKey="rsi" stroke="#7dd3fc" dot={false} name="RSI" /></ComposedChart></ResponsiveContainer></div>
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold text-slate-300">MACD<Help title="MACD" align="right">막대가 0보다 위면 단기 평균이 그 아래 평균보다 위에 있습니다.</Help></div>
                <div className="h-28"><ResponsiveContainer><ComposedChart data={d.series}><XAxis dataKey="date" hide /><YAxis tick={AX} width={40} tickFormatter={(v) => fmt(v, 1)} /><ReferenceLine y={0} stroke="#ffffff40" /><Tooltip {...TT} formatter={(v: any) => fmt(v, 2)} /><Bar dataKey="macd" fill="#94a3b8" name="MACD 막대" /></ComposedChart></ResponsiveContainer></div>
              </div>
            </div>
          </details>

          <Card title="거시 시세" help="Yahoo Finance 최근 약 45일 일봉입니다. 1개월 변화는 그중 약 22거래일 전과 비교한 값입니다.">
            <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
              {d.macro.map((m: any) => (
                <div key={m.symbol} className="glass-inner p-3">
                  <div className="flex items-center text-xs text-slate-400">{m.name}{gloss(m.name) && <Help title={m.name}>{gloss(m.name)}</Help>}</div>
                  <div className="font-semibold">{m.price == null ? "없음" : fmt(m.price, 2)}</div>
                  <div className="text-xs text-slate-500">1개월 {m.chg1m == null ? "없음" : `${m.chg1m.toFixed(1)}%`}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="뉴스 제목" help="제목만 보여 줍니다. 점수와 가격 분포에는 넣지 않습니다.">
            {d.news.length === 0 ? <p className="text-sm text-slate-500">조회된 뉴스가 없습니다.</p> : (
              <ul className="space-y-3 text-sm">{d.news.map((n: any, i: number) => (<li key={i} className="text-slate-200">{n.title}<div className="text-xs text-slate-500">{n.publisher} · {n.time}</div></li>))}</ul>
            )}
          </Card>

          <p className="text-xs leading-relaxed text-slate-500">과거 시세와 검증 전 가정으로 만든 참고 화면입니다. 투자 권유가 아니며, 수익을 보장하지 않습니다.</p>
        </div>
      )}
    </main>
  );
}

function Evidence({ d, weights }: { d: any; weights: Record<string, number> }) {
  const keys = ["technical", "fundamental", "macro", "sentiment"] as const;
  return (
    <div className="grid gap-4">
      {keys.map((k) => {
        const b = d.blocks[k];
        return (
          <div key={k} className="border-b border-white/10 pb-4 last:border-0">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-100">{BLOCK_LABEL[k]} · 이 모드 비중 {Math.round((weights[k] ?? 0) * 100)}%</span>
              <span className={b.signals.length ? tone(b.score) : "text-amber-200"}>{b.signals.length ? b.score.toFixed(0) : "데이터 없음"}</span>
            </div>
            <div className="mb-2 text-xs text-slate-500">{b.source}</div>
            {b.signals.length === 0 ? <p className="text-sm text-slate-500">이 항목은 조회되지 않아 점수에 넣지 않았습니다.</p> : (
              <div className="grid gap-3 md:grid-cols-2">
                {b.signals.map((s: any) => (
                  <div key={s.label} className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <div className="flex items-center text-slate-200">{s.label}{gloss(s.label) && <Help title={s.label}>{gloss(s.label)}</Help>}</div>
                      <div className="text-xs text-slate-500">{s.value}</div>
                    </div>
                    <div className="text-right text-xs text-slate-400"><div className={`font-bold ${tone(s.score)}`}>{s.score > 0 ? "+" : ""}{s.score.toFixed(0)}</div>{s.note}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
