---
name: job-market-sweep
description: >
  Use this skill when the user wants a live, full-market sweep of Croatian job
  openings using the browser (Claude in Chrome) — especially to "find all the
  jobs on the market right now", or to cover portals that block automated CLI
  scraping (MojPosao, Njuškalo, HZZ Burza rada, Jooble, LinkedIn). Complements
  the deterministic CLI tools (posao-search) by driving the user's own logged-in
  browser session across every major Croatian portal, collecting listings into a
  single deduplicated, fit-ranked shortlist. Trigger phrases: sweep the market,
  find all jobs now, pretraži sve portale, svi oglasi za posao, scan every job
  board, full market scan, find jobs across all Croatian portals.
allowed-tools: Read, Write, Bash, WebFetch
---

# Croatian Job-Market Sweep (Claude in Chrome)

Drive the user's **Claude for Chrome** browser session across every major
Croatian job portal, collect current listings into one normalized,
deduplicated, fit-ranked shortlist, and hand the best matches to `/apply`.

This is the catch-all for breadth. The fast deterministic path
(`posao-search` CLI) covers posao.hr; this sweep covers the portals that block
plain scraping by using a real, human-paced browser the user is already logged
into.

## Prerequisites (tell the user if missing)

- **Claude for Chrome** connected and active (this skill needs browser control).
- The user signed in to the portals they care about (LinkedIn, MojPosao) in that
  Chrome profile, so member-only listings are visible.
- A populated profile (`/setup`) so fit ranking is meaningful.

If Claude in Chrome is **not** available, fall back to: run the `posao-search`
CLI for posao.hr, and ask the user to paste listings/URLs from the other portals
into `/apply` directly. Say so explicitly rather than pretending to sweep.

## Portal access matrix

| Portal | URL | How to access | Why |
|---|---|---|---|
| **Posao.hr** | posao.hr | **CLI first** (`posao-search`), browser only if needed | Server-rendered; CLI is faster & deterministic |
| **MojPosao** | mojposao.hr | **Browser** | JS-rendered + anti-bot; ToS restricts automation — use the user's own session |
| **Njuškalo Poslovi** | njuskalo.hr/poslovi | **Browser** | Aggressive anti-bot blocks plain fetch |
| **HZZ Burza rada** | burzarada.hzz.hr | **Browser** | ASP.NET cookie/viewstate flow defeats plain fetch |
| **Jooble** | hr.jooble.org | **Browser** | Returns 403/anti-bot to non-browser clients |
| **Adorio** | adorio.hr/poslovi | **Browser** | Aggregator; server-rendered but inconsistent markup |
| **LinkedIn Jobs** | linkedin.com/jobs (Croatia) | **Browser** (logged in) | Member-gated; primary white-collar/IT board in HR |

## Procedure

1. **Load the query set.** Read `.claude/skills/job-scraper/search-queries.md`
   for the user's target roles, skills, cities, and remote preference. Build the
   per-portal query list from it (don't invent roles).

2. **Run the CLI leg first** (cheap, deterministic):
   ```bash
   bun run .agents/skills/posao-search/cli/src/cli.ts search --query "<role>" --format json
   ```
   for each target role. Collect those JobCards.

3. **Sweep each browser portal** (human-paced — one portal at a time):
   - Navigate to the portal's search, enter the keyword + city, submit.
   - Apply recency filters where available (last 7/14 days).
   - Scroll/paginate to load results (cap per the user's request, e.g. first
     2–3 pages per query). **Do not** attempt to bypass captchas or logins —
     this is the user's own session; if a portal challenges, skip it and note it.
   - Extract each listing into the normalized record below by reading the page.

4. **Normalize** every listing (CLI + browser) to one shape:
   ```json
   {
     "title": "Full Stack Developer",
     "company": "Infobip",
     "location": "Zagreb",
     "remote": "hybrid|remote|onsite|unknown",
     "salary": "EUR … or null",
     "posted": "relative or date, approximate",
     "url": "https://…",
     "source": "posao.hr|mojposao|njuskalo|hzz|jooble|adorio|linkedin"
   }
   ```

5. **Deduplicate** across sources. Key on canonical `url`; if URLs differ
   (aggregators relink), fall back to normalized `company` + `title` + `location`.
   Cross-check against `job_scraper/seen_jobs.json` so already-seen jobs aren't
   re-surfaced (preserve that file's existing dedupe contract).

6. **Fit-rank** using `.claude/skills/job-application-assistant/04-job-evaluation.md`
   criteria and the candidate profile. Tag each as high / medium / low fit.

7. **Present** a single ranked table (high fit first) with source and link.
   Append newly seen jobs to `job_scraper/seen_jobs.json`. Offer to run
   `/apply <url>` on any pick.

## Honesty & limits (always state these)

- Report **coverage actually achieved**: which portals were swept, which were
  skipped (challenged/login/unavailable), and how many pages per query. Never
  imply "every job in Croatia" — this is a strong sample, not a census.
- Dates from relative labels ("prije 3 dana") are approximate.
- Respect each portal's Terms of Service; stay human-paced; never defeat
  anti-bot or auth. When a portal blocks, skip and say so.
- Generated applications are **English-only** (see `/apply`).
