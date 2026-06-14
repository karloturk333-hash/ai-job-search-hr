# /sweep - Live Croatian Job-Market Sweep (Claude in Chrome)

You are running a full-market sweep of current Croatian job openings. Optional
`$ARGUMENTS` narrows the sweep (e.g. a role like `full stack`, a city like
`Split`, or `remote`); if empty, use the full query set from the user's profile.

Follow the **`job-market-sweep` skill** (`.claude/skills/job-market-sweep/SKILL.md`)
as your procedure. Key rules:

1. **Check capability first.** This sweep needs **Claude for Chrome** connected.
   If it is not available, say so and fall back: run the `posao-search` CLI for
   posao.hr and ask the user to paste other portals' listings into `/apply`.
   Do not pretend to browse.

2. **Load the query set** from `.claude/skills/job-scraper/search-queries.md`
   (apply any narrowing from `$ARGUMENTS`). Do not invent target roles.

3. **CLI leg first** (cheap, deterministic): for each role, run
   `bun run .agents/skills/posao-search/cli/src/cli.ts search --query "<role>" --format json`.

4. **Browser leg**: sweep MojPosao, Njuškalo, HZZ Burza rada, Jooble, Adorio,
   and LinkedIn Jobs (Croatia) one portal at a time, human-paced. Enter
   keyword + city, apply a recency filter, scroll/paginate a few pages, and read
   each listing. **Never** bypass a captcha or login — if a portal challenges,
   skip it and record that gap.

5. **Normalize → dedupe → fit-rank** exactly as the skill specifies. Dedupe by
   canonical URL, then by `company + title + location`, cross-checking
   `job_scraper/seen_jobs.json`. Rank with the `04-job-evaluation.md` criteria.

6. **Present** one ranked table (high fit first) with `source` and link, then
   append newly seen jobs to `job_scraper/seen_jobs.json`. Offer to run
   `/apply <url>` on any pick (applications are **English-only**).

7. **Report coverage honestly**: list which portals were swept, which were
   skipped and why, and pages-per-query. This is a strong sample of the market,
   **not** "every job in Croatia" — say so.
