import { PrismaClient } from "@prisma/client";

type SquiggleGame = {
  id: number;
  year: number;
  round: number;
  complete: number; // 0 upcoming, 100 complete
  date: string; // ISO-ish
  hteam: string;
  ateam: string;
  venue?: string;
  updated?: string;
  hscore?: number;
  ascore?: number;
};

type SquiggleResponse = {
  games: SquiggleGame[];
};

const prisma = new PrismaClient();

function envInt(name: string, fallback: number) {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

async function ensureAfl() {
  const sport = await prisma.sport.upsert({
    where: { code: "AFL" },
    create: { code: "AFL", name: "Australian Football League" },
    update: {}
  });
  return sport;
}

async function ensureSeason(sportId: string, year: number) {
  return prisma.season.upsert({
    where: { sportId_year: { sportId, year } },
    create: { sportId, year },
    update: {}
  });
}

async function upsertTeam(sportId: string, name: string) {
  return prisma.team.upsert({
    where: { sportId_name: { sportId, name } },
    create: { sportId, name },
    update: {}
  });
}

async function upsertVenue(name: string | undefined | null) {
  if (!name) return null;
  return prisma.venue.upsert({
    where: { name },
    create: { name },
    update: {}
  });
}

async function fetchUpcoming(year: number): Promise<SquiggleGame[]> {
  // Squiggle API (public)
  const url = `https://api.squiggle.com.au/?q=games;year=${year};complete=0`;
  const res = await fetch(url, { headers: { "user-agent": "EdgeLab/0.1" } });
  if (!res.ok) throw new Error(`Squiggle fetch failed: ${res.status} ${res.statusText}`);
  const data = (await res.json()) as SquiggleResponse;
  return data.games ?? [];
}

async function main() {
  const now = new Date();
  const year = envInt("EDGELAB_YEAR", now.getFullYear());
  const maxUpcoming = envInt("EDGELAB_MAX_UPCOMING", 60);

  const sport = await ensureAfl();
  const season = await ensureSeason(sport.id, year);

  const games = await fetchUpcoming(year);
  // Sort and trim
  games.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const trimmed = games.slice(0, maxUpcoming);

  let upserted = 0;

  for (const g of trimmed) {
    const home = await upsertTeam(sport.id, g.hteam);
    const away = await upsertTeam(sport.id, g.ateam);
    const venue = await upsertVenue(g.venue);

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

  console.log(`✅ EdgeLab fixture import complete.`);
  console.log(`Year: ${year}`);
  console.log(`Imported/updated: ${upserted} upcoming matches.`);
}

main()
  .catch((e) => {
    console.error("❌ Import failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
