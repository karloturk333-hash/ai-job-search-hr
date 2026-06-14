export const BASE_URL = "https://www.posao.hr";

const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64; rv:124.0) Gecko/20100101 Firefox/124.0";

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n");
}

/** Decode the HTML entities posao.hr actually emits. */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ");
}

/** Strip tags, decode entities, collapse whitespace. */
function clean(html: string): string {
  return decodeHtmlEntities(stripTags(html)).replace(/\s+/g, " ").trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ---------------------------------------------------------------------------
// Network (retry with exponential backoff + jitter).
// ---------------------------------------------------------------------------

async function fetchWithRetry(url: string, init?: RequestInit): Promise<Response> {
  const maxRetries = 6;
  let delay = 500;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, {
      redirect: "follow",
      ...init,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "hr,en;q=0.9",
        ...(init?.headers ?? {}),
      },
    });
    if (response.status === 429 || response.status >= 500) {
      if (attempt === maxRetries) {
        throw new Error(`Request failed: ${response.status} ${response.statusText}`);
      }
      const jitter = Math.floor(Math.random() * 500);
      await new Promise((r) => setTimeout(r, delay + jitter));
      delay = Math.min(delay * 2, 5000);
      continue;
    }
    if (response.status === 404) throw new Error("Job not found");
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`);
    }
    return response;
  }
  throw new Error("Request failed after max retries");
}

export async function htmlFetch(url: string): Promise<string> {
  return (await fetchWithRetry(url)).text();
}

/** Keyword search on posao.hr is a POST to /trazilica/ with form fields. */
export async function postForm(
  path: string,
  form: Record<string, string>
): Promise<string> {
  const body = new URLSearchParams(form).toString();
  const response = await fetchWithRetry(`${BASE_URL}${path}`, {
    method: "POST",
    body,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return response.text();
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

export interface JobCard {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  deadline: string | null;
  salary: string | null;
  url: string;
}

/**
 * Pull a `<div class="… CLS …">value</div>` field out of one card's HTML.
 * Matches CLS as an exact whitespace-delimited class token (so `title` does not
 * match inside `title-icon`), and returns the first such div with non-empty text
 * (skipping empty icon/wrapper divs that share the token).
 */
function cardField(body: string, cls: string): string | null {
  // Anchor on the class (nesting-safe), matching CLS as a whole space-delimited
  // token so `title` won't match inside `title-icon`. Iterate to skip empty
  // icon/wrapper divs that share the token and return the first with text.
  const c = escapeRegExp(cls);
  const re = new RegExp(
    `<div class=["'](?:[^"']*\\s)?${c}(?:\\s[^"']*)?["']>([\\s\\S]*?)</div>`,
    "gi"
  );
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const value = clean(m[1]);
    if (value.length) return value;
  }
  return null;
}

/**
 * Parse posao.hr search-result cards. Each result is a single
 * `<a href=".../oglasi/<slug>/<id>/"> … <div class="…search_grid…"> … </a>`.
 * The `search_grid` guard skips homepage/sidebar `list_jobs_single` links,
 * navigation, and company links, which use different markup.
 */
export function parseJobCards(html: string): JobCard[] {
  const results: JobCard[] = [];
  const cardRe =
    /<a\s+href="(https:\/\/www\.posao\.hr\/oglasi\/[^"]+?\/(\d+)\/)"[^>]*>([\s\S]*?)<\/a>/g;
  let match: RegExpExecArray | null;
  while ((match = cardRe.exec(html)) !== null) {
    const [, url, id, body] = match;
    if (!/search_grid/.test(body)) continue;
    const title = cardField(body, "title");
    if (!title) continue;
    results.push({
      id,
      title,
      company: cardField(body, "company") ?? cardField(body, "employer"),
      location: cardField(body, "location"),
      deadline: cardField(body, "deadline"),
      salary: cardField(body, "salary"),
      url,
    });
  }
  return results;
}

/**
 * Total result count. Posao.hr's POST results page does not expose a reliable
 * numeric total, so we fall back to the number of cards actually on the page.
 */
export function parseHitCount(html: string): number {
  const m = html.match(/Prona[đdj]en[a-z]*\s*(?:je\s*)?([\d.]+)\s*poslova/i);
  if (m) return parseInt(m[1].replace(/\./g, ""), 10) || 0;
  return parseJobCards(html).length;
}

export interface JobDetail {
  title: string | null;
  company: string | null;
  location: string | null;
  deadline: string | null;
  salary: string | null;
  employmentType: string | null;
  description: string | null;
}

/** Pull a labelled field: `…single_job_ad_left">Label:…</div><div …single_job_ad_right">value</div>`. */
function labelValue(html: string, label: string): string | null {
  const re = new RegExp(
    `single_job_ad_left[^"']*["']>\\s*${escapeRegExp(label)}[^<]*</div>\\s*` +
      `<div[^>]*single_job_ad_right[^"']*["']>([\\s\\S]*?)</div>`,
    "i"
  );
  const m = html.match(re);
  return m ? clean(m[1]) || null : null;
}

export function parseDetail(html: string): JobDetail {
  const titleM = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = titleM ? clean(titleM[1]) || null : null;

  const compM = html.match(
    /<a[^>]*-svi-poslovi\/\d+\/"[^>]*>([\s\S]*?)<\/a>/i
  );
  const company = compM ? clean(compM[1]) || null : null;

  const deadline = labelValue(html, "Rok prijave");
  const location = labelValue(html, "Mjesto rada");
  let salary = labelValue(html, "Plaća");
  const employmentType =
    labelValue(html, "Vrsta zaposlenja") ?? labelValue(html, "Vrsta posla");

  let description: string | null = null;
  const descM = html.match(
    /class=["'][^"']*job_description_segmets[^"']*["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/i
  );
  if (descM) description = clean(descM[1]).slice(0, 4000) || null;

  if (!salary) {
    const og = html.match(/Pla[ćc]a:\s*([^.<]+)/i);
    salary = og ? clean(og[1]) || null : null;
  }

  return { title, company, location, deadline, salary, employmentType, description };
}
