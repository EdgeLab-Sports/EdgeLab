import { prisma } from "@/lib/prisma";

export async function GET() {
  const matches = await prisma.match.findMany({
    where: { sport: { code: "AFL" }, startTime: { not: null } },
    orderBy: [{ startTime: "asc" }],
    take: 60,
    include: { homeTeam: true, awayTeam: true, venue: true, season: true }
  });

  return Response.json({ matches });
}
