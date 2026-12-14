import { cn } from "@/lib/cn";

export const glassClass =
  "relative overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.05] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] backdrop-blur-2xl";

export function Glass({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn(glassClass, className)}>{children}</div>;
}
