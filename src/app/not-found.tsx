import Link from "next/link";
import { Home, ScanLine } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:py-28">
      <span className="grid h-16 w-16 place-items-center rounded-3xl bg-brand-50 text-brand-700">
        <ScanLine className="h-7 w-7" />
      </span>
      <p className="mt-6 text-sm font-bold tracking-[0.18em] text-brand-700">404</p>
      <h1 className="mt-2 text-3xl font-bold text-ink">هذه الصفحة غير موجودة.</h1>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        ربما تغيّر الرابط أو حُذفت الصفحة. لا بأس — ابدأ من مكان آمن.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
        >
          <Home className="h-4 w-4" />
          الرئيسية
        </Link>
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <ScanLine className="h-4 w-4" />
          افحص رابطًا
        </Link>
      </div>
    </div>
  );
}
