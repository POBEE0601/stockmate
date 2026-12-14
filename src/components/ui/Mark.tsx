export function Mark({ label }: { label: string }) {
  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-[12px] tracking-tight text-white/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
      {label}
    </div>
  );
}
