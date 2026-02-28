import { PrismaClient } from "@prisma/client";

type SquiggleGame = {
  id: number;
  year: number;
  round: number;
  complete: number;
  date: string;
  hteam: string;
  ateam: string;
  venue?: string;
  hscore?: number;
  ascore?: number;
};

type SquiggleResponse = { games: SquiggleGame[] };

function envInt(name: string, fallback: number) {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

async function ensureAfl(prisma: PrismaClient) {
  return prisma.sport.upsert({
    where: { code: "AFL" },
    create: { code: "AFL", name: "Australian Football League" },
    update: {}
  });
}

async function ensureSeason(prisma: PrismaClient, sportId: string, year: number) {
  return prisma.season.upsert({
    where: { sportId_year: { sportId, year } },
    create: { sportId, year },
    update: {}
  });
}

async function upsertTeam(prisma: PrismaClient, sportId: string, name: string) {
  return prisma.team.upsert({
    where: { sportId_name: { sportId, name } },
    create: { sportId, name },
    update: {}
  });
}

async function upsertVenue(prisma: PrismaClient, name: string | undefined | null) {
  if (!name) return null;
  return prisma.venue.upsert({
    where: { name },
    create: { name },
    update: {}
  });
}

async function fetchCompleted(year: number): Promise<SquiggleGame[]> {
  const url = `https://api.squiggle.com.au/?q=games;year=${year};complete=100`;
  const res = await fetch(url, { headers: { "user-agent": "EdgeLab/0.2" }, cache: "no-store" });
  if (!res.ok) throw new Error(`Squiggle fetch failed: ${res.status} ${res.statusText}`);
  const data = (await res.json()) as SquiggleResponse;
  return data.games ?? [];
}

async function recomputeTeamSeasonMetrics(prisma: PrismaClient, sportId: string, seasonId: string) {
  const matches = await prisma.match.findMany({
    where: { sportId, seasonId, status: "FINAL", homeScore: { not: null }, awayScore: { not: null } }
  });

  const acc = new Map<string, { games: number; pf: number; pa: number }>();

  for (const m of matches) {
    const hs = m.homeScore ?? 0;
    const as = m.awayScore ?? 0;

    const h = acc.get(m.homeTeamId) ?? { games: 0, pf: 0, pa: 0 };
    h.games += 1; h.pf += hs; h.pa += as; acc.set(m.homeTeamId, h);

    const a = acc.get(m.awayTeamId) ?? { games: 0, pf: 0, pa: 0 };
    a.games += 1; a.pf += as; a.pa += hs; acc.set(m.awayTeamId, a);
  }

  for (const [teamId, v] of acc.entries()) {
    const avgFor = v.games ? v.pf / v.games : 0;
    const avgAg = v.games ? v.pa / v.games : 0;

    await prisma.teamSeasonMetric.upsert({
      where: { seasonId_teamId: { seasonId, teamId } },
      create: {
        sportId, seasonId, teamId,
        games: v.games,
        pointsFor: v.pf,
        pointsAgainst: v.pa,
        avgPointsFor: avgFor,
        avgPointsAgainst: avgAg
      },
      update: {
        games: v.games,
        pointsFor: v.pf,
        pointsAgainst: v.pa,
        avgPointsFor: avgFor,
        avgPointsAgainst: avgAg
      }
    });
  }
}

function authOk(req: Request) {
  const secret = process.env.EDGELAB_ADMIN_TOKEN || "";
  const got = req.headers.get("x-edgelab-token") || "";
  return !!secret && got === secret;
}

export async function POST(req: Request) {
  if (!authOk(req)) return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401 });

  const prisma = new PrismaClient();
  try {
    const now = new Date();
    const startYear = envInt("EDGELAB_HISTORY_FROM", 2020);
    const endYear = envInt("EDGELAB_HISTORY_TO", now.getFullYear());
    const sport = await ensureAfl(prisma);

    let total = 0;
    let seasonsProcessed = 0;

    for (let year = startYear; year <= endYear; year++) {
      const season = await ensureSeason(prisma, sport.id, year);
      const games = await fetchCompleted(year);

      for (const g of games) {
        const home = await upsertTeam(prisma, sport.id, g.hteam);
        const away = await upsertTeam(prisma, sport.id, g.ateam);
        const venue = await upsertVenue(prisma, g.venue);

        const startTime = g.date ? new Date(g.date) : null;

        await prisma.match.upsert({
          where: { externalId: String(g.id) },
          create: {
            externalId: String(g.id),
            sportId: sport.id,
            seasonId: season.id,
            round: g.round ?? null,
            roundName: g.round ? `Round ${g.round}` : null,
            startTime,
            status: "FINAL",
            homeTeamId: home.id,
            awayTeamId: away.id,
            venueId: venue?.id ?? null,
            homeScore: typeof g.hscore === "number" ? g.hscore : null,
            awayScore: typeof g.ascore === "number" ? g.ascore : null
          },
          update: {
            seasonId: season.id,
            round: g.round ?? null,
            roundName: g.round ? `Round ${g.round}` : null,
            startTime,
            status: "FINAL",
            homeTeamId: home.id,
            awayTeamId: away.id,
            venueId: venue?.id ?? null,
            homeScore: typeof g.hscore === "number" ? g.hscore : null,
            awayScore: typeof g.ascore === "number" ? g.ascore : null
          }
        });

        total += 1;
      }

      await recomputeTeamSeasonMetrics(prisma, sport.id, season.id);
      seasonsProcessed += 1;
    }

    return Response.json({ ok: true, from: startYear, to: endYear, seasonsProcessed, matchesUpserted: total });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: e?.message ?? "Import failed" }), { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") || "";
  return POST(new Request(req.url, { method: "POST", headers: { "x-edgelab-token": token } }));
}
