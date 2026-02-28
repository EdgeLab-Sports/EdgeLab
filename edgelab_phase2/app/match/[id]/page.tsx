import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/badge";
import { Card, CardBody, CardHeader } from "@/components/card";
import { formatAest } from "@/lib/date";
import Link from "next/link";

export default async function MatchPage({ params }: { params: { id: string } }) {
  const match = await prisma.match.findUnique({
    where: { id: params.id },
    include: { homeTeam: true, awayTeam: true, venue: true, season: true }
  });

  if (!match) {
    return (
      <Card>
        <CardHeader>
          <div className="text-lg font-semibold">Match not found</div>
        </CardHeader>
        <CardBody>
          <Link className="text-sm text-sky-300 underline" href="/">Back to Round Hub</Link>
        </CardBody>
      </Card>
    );
  }

  const [homeMetric, awayMetric] = await Promise.all([
    prisma.teamSeasonMetric.findUnique({ where: { seasonId_teamId: { seasonId: match.seasonId, teamId: match.homeTeamId } } }),
    prisma.teamSeasonMetric.findUnique({ where: { seasonId_teamId: { seasonId: match.seasonId, teamId: match.awayTeamId } } })
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link className="text-sm text-sky-300 underline" href="/">← Round Hub</Link>
        <div className="flex gap-2">
          <Badge tone="blue">{match.season.year}</Badge>
          <Badge tone="purple">{match.roundName ?? (match.round ? `Round ${match.round}` : "Upcoming")}</Badge>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-sky-500/10 to-fuchsia-500/10 ring-1 ring-white/5 p-6 shadow-glow">
        <div className="text-xs text-zinc-400">{formatAest(match.startTime)}</div>
        <div className="mt-1 text-2xl font-semibold tracking-tight">
          {match.homeTeam.name} <span className="text-zinc-500">vs</span> {match.awayTeam.name}
        </div>
        <div className="mt-2 text-sm text-zinc-300">{match.venue?.name ?? "Venue TBA"}</div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="font-semibold">Team metrics (season)</div>
              <Badge tone="lime">Live</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-zinc-950/40 ring-1 ring-white/5 p-3">
                <div className="text-xs text-zinc-500">{match.homeTeam.name}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-zinc-400">Avg For</span>
                  <span className="font-semibold">{homeMetric?.avgPointsFor?.toFixed(1) ?? "—"}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-zinc-400">Avg Against</span>
                  <span className="font-semibold">{homeMetric?.avgPointsAgainst?.toFixed(1) ?? "—"}</span>
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/40 ring-1 ring-white/5 p-3">
                <div className="text-xs text-zinc-500">{match.awayTeam.name}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-zinc-400">Avg For</span>
                  <span className="font-semibold">{awayMetric?.avgPointsFor?.toFixed(1) ?? "—"}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-zinc-400">Avg Against</span>
                  <span className="font-semibold">{awayMetric?.avgPointsAgainst?.toFixed(1) ?? "—"}</span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs text-zinc-400">
              Next: venue-adjusted + opponent-adjusted concessions; then player prop splits once player stats ingestion is added.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="font-semibold">Opponent/Venue history</div>
              <Badge tone="yellow">Next</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <p className="text-sm text-zinc-300">
              We’ll populate this with: last X games at venue, vs opponent, home/away splits (recency-weighted).
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="font-semibold">Bet card candidates</div>
              <Badge tone="yellow">Next</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <p className="text-sm text-zinc-300">
              Once odds + player true-% are in, we’ll show EV, confidence tier, and Kelly stake sizing.
            </p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
