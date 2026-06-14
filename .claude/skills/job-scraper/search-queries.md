# Search Queries for Job Scraper

<!-- SETUP: Customize these queries based on your skills, target roles, and location -->

## Search Sites (Croatian job market)

Deterministic CLI (server-rendered, fast, no browser needed):
- **posao.hr** — one of Croatia's largest boards. Use the `posao-search` skill/CLI:
  `bun run .agents/skills/posao-search/cli/src/cli.ts search --query "<keywords>"`

Browser sweep (`/sweep` — Claude in Chrome; these block plain scraping):
- **mojposao.hr** — the most-visited Croatian career site (member-gated, anti-bot)
- **njuskalo.hr/poslovi** — large classifieds, strong SME / blue-collar coverage
- **burzarada.hzz.hr** — Croatian Employment Service (HZZ), public-sector and all-sector
- **hr.jooble.org** — aggregator (returns 403 to non-browser clients)
- **adorio.hr/poslovi** — aggregator
- **linkedin.com/jobs** — primary white-collar/IT board in Croatia (filter: Croatia / your city)

Secondary (company career pages via Google):
- Direct Google searches with `site:` filters for known target companies
  (e.g. Infobip, Rimac, Span, Photomath, Gideon, Microblink, A1, Hrvatski Telekom).

## Query Categories

Queries are grouped by priority. Combine each with your location terms (e.g.
"Zagreb", "Split", "Rijeka", "Osijek", "remote"/"rad od kuće") where the site
supports it. Posao.hr keyword search accepts Croatian or English terms.

### Priority 1: Full-stack engineering

Your strongest and most desired direction.

```
posao-search: --query "full stack developer"
posao-search: --query "web developer"
site:linkedin.com/jobs "full stack developer" Croatia
site:mojposao.hr full stack developer Zagreb
```

### Priority 2: Junior / entry-level software engineering

```
posao-search: --query "junior developer"
posao-search: --query "junior software engineer"
site:linkedin.com/jobs "junior developer" Croatia
site:mojposao.hr junior programer Zagreb
```

### Priority 3: AI / ML (including junior AI)

```
posao-search: --query "AI engineer"
posao-search: --query "machine learning"
site:linkedin.com/jobs ("AI engineer" OR "ML engineer") Croatia
site:mojposao.hr strojno učenje OR umjetna inteligencija
```

### Priority 4: Broader technical / adjacent

Wider net for general technical and graduate roles.

```
posao-search: --query "software developer"
posao-search: --query "backend developer"
posao-search: --occupation programer
site:linkedin.com/jobs "software engineer" Zagreb
```

## Location Filter

When evaluating results, verify the job location works for you. Define
acceptable areas (Croatian counties / cities):
- Zagreb (Grad Zagreb) and surrounding Zagrebačka županija
- Remote / rad od kuće (fully or hybrid)
- Split, Rijeka, Osijek, Zadar (if open to relocation)
- EU-remote roles posted by Croatian or international employers
- Onsite-only outside the above (borderline — flag)

## Date Filter

Only include jobs posted within the last 14 days, or with an application
deadline that has not yet passed. Posao.hr shows "N dana do isteka" (days to
expiry); skip expired postings. If a posting date cannot be determined, include
it but flag as "date unknown".

## Adapting Queries

If the user specifies a focus area, select queries from the matching category
and also generate 2-3 custom queries for that focus. For example:
- "/scrape AI" -> Priority 3 queries + custom AI/ML-specific queries
- "/scrape Split" -> run the categories with `--city split` / "Split" location terms
