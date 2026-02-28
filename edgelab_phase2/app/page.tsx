import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardBody, CardHeader } from "@/components/card";
import { Badge } from "@/components/badge";
import { formatAest } from "@/lib/date";

function roundLabel(round: number | null, roundName: string | null) {
  if (roundName) return roundName;
  if (round) return `Round ${round}`;
  return "Upcoming";
}

export default async function HomePage() {
  const matches = await prisma.match.findMany({
    where: { sport: { code: "AFL" }, startTime: { not: null } },
    orderBy: [{ startTime: "asc" }],
    take: 60,
    include: { homeTeam: true, awayTeam: true, venue: true, season: true }
  });

  const grouped = new Map<string, typeof matches>();
  for (const m of matches) {
    const key = `${m.season.year}-${m.round ?? 0}-${m.roundName ?? ""}`;
    grouped.set(key, [...(grouped.get(key) ?? []), m]);
  }

  const groups = Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-sky-500/10 to-fuchsia-500/10 ring-1 ring-white/5 p-6 shadow-glow">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-2xl font-semibold tracking-tight">Round Hub</div>
            <div className="mt-1 text-sm text-zinc-300">
              Upcoming AFL matches imported into your database. Next: we’ll add historical results + player props.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="blue">v1</Badge>
            <Badge tone="purple">Colour-coded UI</Badge>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <a href="/admin" className="rounded-full bg-zinc-900/50 px-3 py-1 ring-1 ring-white/5 hover:bg-zinc-900/70">Admin</a>
          <span className="rounded-full bg-zinc-900/50 px-3 py-1 ring-1 ring-white/5">Home/Away</span>
          <span className="rounded-full bg-zinc-900/50 px-3 py-1 ring-1 ring-white/5">Venue</span>
          <span className="rounded-full bg-zinc-900/50 px-3 py-1 ring-1 ring-white/5">Round grouping</span>
          <span className="rounded-full bg-zinc-900/50 px-3 py-1 ring-1 ring-white/5">Ready for splits engine</span>
        </div>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="text-lg font-semibold">No fixtures yet</div>
              <Badge tone="yellow">Action</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <p className="text-sm text-zinc-300">
              Run <span className="font-mono text-zinc-100">npm run import:fixtures</span> to pull upcoming matches from Squiggle.
            </p>
          </CardBody>
        </Card>
      ) : (
        groups.map(([key, ms]) => {
          const first = ms[0];
          return (
            <section key={key} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-zinc-200">
                  {roundLabel(first.round, first.roundName)} <span className="text-zinc-500">•</span>{" "}
                  <span className="text-zinc-400">{first.season.year}</span>
                </div>
                <div className="text-xs text-zinc-500">{ms.length} matches</div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {ms.map((m) => (
                  <Link
                    key={m.id}
                    href={`/match/${m.id}`}
                    className="block rounded-2xl bg-zinc-900/35 ring-1 ring-white/5 p-5 shadow-glow hover:bg-zinc-900/55 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs text-zinc-400">{formatAest(m.startTime)}</div>
                        <div className="text-lg font-semibold tracking-tight">
                          {m.homeTeam.name} <span className="text-zinc-500">vs</span> {m.awayTeam.name}
                        </div>
                        <div className="text-sm text-zinc-400">{m.venue?.name ?? "Venue TBA"}</div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge tone="green">HOME</Badge>
                        <Badge tone="zinc">AWAY</Badge>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-xl bg-zinc-950/40 ring-1 ring-white/5 p-3">
                        <div className="text-zinc-500">Next</div>
                        <div className="mt-1 font-semibold text-zinc-200">Splits</div>
                      </div>
                      <div className="rounded-xl bg-zinc-950/40 ring-1 ring-white/5 p-3">
                        <div className="text-zinc-500">Next</div>
                        <div className="mt-1 font-semibold text-zinc-200">True %</div>
                      </div>
                      <div className="rounded-xl bg-zinc-950/40 ring-1 ring-white/5 p-3">
                        <div className="text-zinc-500">Next</div>
                        <div className="mt-1 font-semibold text-zinc-200">EV</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
