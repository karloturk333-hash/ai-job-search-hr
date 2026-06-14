---
name: posao-search
version: 1.0.0
description: >
  Use this skill whenever the user wants to search for jobs in Croatia, find
  Croatian job listings, look up a specific job posting, or asks anything about
  the Croatian job market — even if they don't mention posao.hr explicitly.
  Invoke for open positions, vacancies, and hiring in Croatia, in Croatian cities
  or sectors, or when the user wants to find work in Croatia.
  Trigger phrases include: posao, poslovi, oglasi za posao, tražim posao,
  zaposlenje, slobodna radna mjesta, natječaj, posao.hr, ljestvica plaća,
  posao Zagreb, posao Split, posao Rijeka, posao Osijek, posao Zadar,
  IT poslovi Zagreb, programer Zagreb, razvojni inženjer, full stack developer
  Hrvatska, junior developer Zagreb, AI inženjer Hrvatska, software developer
  Croatia, praksa, pripravnik, rad od kuće, remote posao Hrvatska,
  jobs in Croatia, job search Croatia, Croatian jobs, work in Croatia,
  developer jobs Zagreb, IT jobs Croatia, find a job in Croatia, vacancies Croatia.
context: fork
allowed-tools: Bash(bun run skills/posao-search/cli/src/cli.ts *)
---

# Posao.hr Search Skill

Search live Croatian job listings from [posao.hr](https://www.posao.hr), one of
Croatia's largest job boards. No authentication required. Listings are
server-rendered, so results are reliable without a browser.

## When to use this skill

- Search Croatian job openings by keyword, job title, or technology
- Browse jobs by occupation, city, or county
- Get the full description, deadline, location, and salary of a specific posting
- Explore the Croatian job market for a profession or skill set

## Commands

### Keyword search

```bash
bun run skills/posao-search/cli/src/cli.ts search --query "<keywords>" [flags]
```

- `--query` / `-q <text>` — keyword search (posts to posao.hr's `/trazilica/`)
- `--limit` / `-l <n>` — cap the number of results returned (client-side)
- `--format` / `-f json|table|plain` — output format (default `json`)

> Keyword search returns the first results page (~15 listings). For broader
> coverage, also browse by occupation/city/county below, or use the
> `/sweep` browser mode for portals that block automation.

### Browse by occupation / city / county

```bash
bun run skills/posao-search/cli/src/cli.ts search --occupation programer --format table
bun run skills/posao-search/cli/src/cli.ts search --city zagreb --page 2 --format table
bun run skills/posao-search/cli/src/cli.ts search --county zagreb --format json
```

- `--occupation <slug>` — posao.hr occupation page (`/zanimanja/<slug>/`)
- `--city <name>` — jobs in a city (`/gradovi/<slug>/`); diacritics are handled
- `--county <name>` — jobs in a county/županija (`/zupanije/<slug>/`)
- `--page <n>` — page number for browse paths (`/stranica/<n>/`)

> **Županija slugs** are the standard county names: `zagreb` (Grad Zagreb),
> `zagrebacka`, `splitsko-dalmatinska`, `primorsko-goranska`, `osjecko-baranjska`,
> `istarska`, `dubrovacko-neretvanska`, `zadarska`, etc. (`inozemstvo` = abroad).
> **Tip:** posao.hr keyword search ranks Croatian terms (`programer`) far better
> than English phrases (`full stack`) — prefer Croatian keywords, or browse by
> occupation/city/county, for tech roles.

### Fetch full job detail

```bash
bun run skills/posao-search/cli/src/cli.ts detail "<job-url>" [--format json|plain]
```

Pass the full job `url` from a `search` result
(e.g. `https://www.posao.hr/oglasi/<slug>/<id>/`). Returns title, company,
location, deadline, salary, employment type, and the full description.

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default — programmatic use, passing URLs to `detail`, feeding `/apply` |
| `table`| Quick human-readable scanning |
| `plain`| Reading a single job's full detail (`detail` command) |

All errors are written to **stderr** as `{ "error": "...", "code": "..." }`
and the process exits with code `1`.

## Natural workflow

1. `search --query "<keywords>"` (or browse by `--occupation`/`--city`) to find
   matching jobs and their `url` values.
2. `detail "<url>"` to get the full description, deadline, and salary.
3. Hand the URL to `/apply` to evaluate fit and draft an application.

## Notes

- Data is from the public `posao.hr` website — no credentials required.
- Salaries are shown in **EUR** (Croatia adopted the euro in January 2023).
- `company` is populated on keyword results and most browse pages.
- Slugs are diacritic-folded automatically (`Zagreb`→`zagreb`, `Šibenik`→`sibenik`).
