"use client";

import { useMemo } from "react";
import { Glass } from "@/components/ui/Glass";
import { useApp } from "@/context/AppState";
import { buildBriefing } from "@/lib/briefing";
import { derivePortfolio } from "@/lib/portfolio";

export function BriefingView() {
  const { positions, cash } = useApp();
  const book = useMemo(() => derivePortfolio(positions, cash, 0), [positions, cash]);
  const brief = buildBriefing(book);

  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <div>
        <p className="text-xs tracking-[0.16em] text-white/40">AI 시황 브리핑 · 데모</p>
        <h1 className="mt-2 text-2xl font-medium tracking-tight">오늘의 장부</h1>
      </div>
      <Glass className="p-7 sm:p-8">
        <p className="text-xl leading-relaxed text-white/90">{brief.lead}</p>
      </Glass>
      <div className="grid gap-4 sm:grid-cols-2">
        {brief.blocks.map((block) => (
          <Glass key={block.title} className="p-5">
            <h2 className="text-sm text-white/45">{block.title}</h2>
            <p className="mt-3 text-sm leading-7 text-white/80">{block.body}</p>
          </Glass>
        ))}
      </div>
    </div>
  );
}
