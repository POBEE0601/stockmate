"use client";
export default function Help({ title, children, align = "left" }: { title?: string; children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <span className="group relative ml-2 inline-flex align-middle">
      <button type="button" aria-label="도움말" className="flex h-[18px] w-[18px] items-center justify-center rounded-full border border-white/25 bg-white/10 text-[11px] font-bold text-slate-200 backdrop-blur transition hover:bg-sky-400/30 hover:text-white focus:bg-sky-400/30 focus:outline-none">?</button>
      <span role="tooltip" className={`glass-pop pointer-events-none invisible absolute top-7 z-50 w-72 max-w-[78vw] translate-y-1 text-left opacity-0 transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 ${align === "right" ? "right-0" : "left-0"}`}>
        {title && <span className="mb-1 block text-xs font-bold text-sky-300">{title}</span>}
        <span className="block text-xs font-normal leading-relaxed text-slate-200">{children}</span>
      </span>
    </span>
  );
}
