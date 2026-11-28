import { ShieldCheck } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-600 text-white shadow-sm shadow-brand-900/20">
        <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="leading-none">
        <span className="block text-xl font-bold tracking-tight text-ink">دِرع</span>
        {!compact && (
          <span className="mt-1 block text-[10px] font-semibold tracking-[0.22em] text-slate-400">
            DIR3
          </span>
        )}
      </span>
    </span>
  );
}
