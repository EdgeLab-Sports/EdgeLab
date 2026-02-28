# EdgeLab (Phase 2: 2020 → current history)

Adds:
- Historical results importer (2020 → current) from Squiggle (complete=100)
- Team season metrics (avg points for/against)
- Recency-weight helper (Model B)
- Expanded schema ready for player stats, markets, odds, recommendations, bet tracking

## Upgrade steps (cloud)
1) Replace your repo contents with this Phase 2 build (or create a new repo/project).
2) Update Vercel Environment Variables:
- DATABASE_URL
- EDGELAB_ADMIN_TOKEN
- EDGELAB_YEAR
- EDGELAB_MAX_UPCOMING
- EDGELAB_HISTORY_FROM=2020
- EDGELAB_HISTORY_TO=2026

3) Run migrations ONCE against Supabase:
```bash
npm install
cp .env.example .env
# paste DATABASE_URL and token into .env
npm run db:migrate
```

4) In the live app:
- `/admin` → Refresh upcoming fixtures
- `/admin` → Import historical results (2020 → now)

Open any match: Team season metrics will populate.

## Next phase
- Venue/opponent/home-away splits (recency-weighted)
- Player match stats ingestion module
- True % model + EV + Kelly + Bet Card + Tracker
