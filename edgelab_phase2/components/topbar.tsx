import Link from "next/link";

export function Topbar() {
  return (
    <div className="sticky top-0 z-20 border-b border-white/5 bg-zinc-950/70 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="group flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-400/30 via-sky-400/30 to-fuchsia-400/30 ring-1 ring-white/10" />
          <div className="leading-tight">
            <div className="text-lg font-semibold tracking-tight">EdgeLab</div>
            <div className="text-xs text-zinc-400">AFL Round Hub (v1)</div>
          </div>
        </Link>
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="hidden sm:inline">Fixtures via Squiggle</span>
          <span className="h-1 w-1 rounded-full bg-zinc-600" />
          <span className="hidden sm:inline">Postgres + Prisma</span>
        </div>
      </div>
    </div>
  );
}
