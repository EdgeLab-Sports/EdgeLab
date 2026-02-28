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

async function fetchUpcoming(year: number): Promise<SquiggleGame[]> {
  const url = `https://api.squiggle.com.au/?q=games;year=${year};complete=0`;
  const res = await fetch(url, { headers: { "user-agent": "EdgeLab/0.1" }, cache: "no-store" });
  if (!res.ok) throw new Error(`Squiggle fetch failed: ${res.status} ${res.statusText}`);
  const data = (await res.json()) as SquiggleResponse;
  return data.games ?? [];
}

export async function POST(req: Request) {
  const token = process.env.EDGELAB_ADMIN_TOKEN || "";
  const got = req.headers.get("x-edgelab-token") || "";
  if (!token || got !== token) {
    return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401 });
  }

  const prisma = new PrismaClient();

  try {
    const now = new Date();
    const year = envInt("EDGELAB_YEAR", now.getFullYear());
    const maxUpcoming = envInt("EDGELAB_MAX_UPCOMING", 60);

    const sport = await ensureAfl(prisma);
    const season = await ensureSeason(prisma, sport.id, year);

    const games = await fetchUpcoming(year);
    games.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const trimmed = games.slice(0, maxUpcoming);

    let upserted = 0;

    for (const g of trimmed) {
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
          status: "SCHEDULED",
          homeTeamId: home.id,
          awayTeamId: away.id,
          venueId: venue?.id ?? null,
          homeScore: typeof g.hscore === "number" ? g.hscore : null,
          awayScore: typeof g.ascore === "number" ? g.ascore : null
        },
        update: {
          round: g.round ?? null,
          roundName: g.round ? `Round ${g.round}` : null,
          startTime,
          homeTeamId: home.id,
          awayTeamId: away.id,
          venueId: venue?.id ?? null
        }
      });

      upserted += 1;
    }

    return Response.json({ ok: true, year, imported: upserted });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: e?.message ?? "Import failed" }), { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}


export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") || "";
  // Reuse POST by calling it with header
  return POST(new Request(req.url, { method: "POST", headers: { "x-edgelab-token": token } }));
}
