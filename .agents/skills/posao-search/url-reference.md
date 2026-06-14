# posao.hr URL & markup reference

Reverse-engineered from live pages (June 2026). Useful when extending the CLI.

## Endpoints

| Purpose | Method | URL |
|---|---|---|
| Keyword search | `POST` | `https://www.posao.hr/trazilica/` — body `sKljucne=<keywords>&is_submitted=1` |
| Jobs by occupation | `GET` | `https://www.posao.hr/zanimanja/<slug>/` |
| Jobs by city | `GET` | `https://www.posao.hr/gradovi/<slug>/` |
| Jobs by county (županija) | `GET` | `https://www.posao.hr/zupanije/<slug>/` |
| Jobs by industry | `GET` | `https://www.posao.hr/djelatnosti/<slug>/` |
| Pagination (browse paths) | `GET` | append `stranica/<n>/` to a browse URL |
| Single job posting | `GET` | `https://www.posao.hr/oglasi/<slug>/<id>/` |

Notes:
- Keyword search is a **POST** — a plain `GET /trazilica/?sKljucne=…` returns the
  homepage, not results. Keyword results are page 1 only.
- `/oglasi/` (no slug) redirects to the homepage, which uses different markup.

## Search-result card markup

Each result is a single `<a>` wrapping a `search_grid` div:

```html
<a href="https://www.posao.hr/oglasi/<slug>/<id>/" class="with-salary">
  <div class="bold search_grid even">
    <div class="search_left_right">
      <div class="title">Job title (m/ž)</div>
      <div class="flex-content">
        <div class="res_date_time_comp location">City</div>
        <div class="res_date_time_comp deadline">16 dana do isteka</div>
        <div class="res_date_time_comp salary">Plaća u oglasu</div>
        <div class="employer res_date_time_comp company">Company d.o.o.</div>
      </div>
    </div>
  </div>
</a>
```

- The `search_grid` class distinguishes real results from homepage/sidebar
  `list_jobs_single` cards and navigation links (which also link to `/oglasi/`).
- On `/zanimanja|gradovi|zupanije/` browse pages the company div is
  `class="employer res_date_time_comp"` (no `company` token) — the parser falls
  back from `company` to `employer`.
- Class attributes mix single and double quotes; the parser accepts both.

## Job-detail markup

- Title: `<h1>…</h1>`
- Company: `<a … href=".../<company>-svi-poslovi/<id>/">Company</a>`
- Labelled fields: `…single_job_ad_left">Label:</div><div …single_job_ad_right">Value</div>`
  - `Rok prijave:` → application deadline (`DD.MM.YYYY.`)
  - `Mjesto rada:` → work location
  - `Plaća:` → salary (EUR); fallback regex `Plaća:\s*(…)` from the page text
- Description: `<div class="… job_description_segmets …">…</div>`
