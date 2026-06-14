import {
  BASE_URL,
  postForm,
  htmlFetch,
  parseJobCards,
  parseHitCount,
  type JobCard,
} from "../helpers";

export interface SearchOptions {
  query?: string;
  occupation?: string;
  city?: string;
  county?: string;
  page: number;
  limit?: number;
}

export interface SearchResult {
  jobs: JobCard[];
  total: number;
  page: number;
  source: string;
}

/** Croatian-diacritic-aware slug for posao.hr SEO paths (zagreb, grad-zagreb…). */
function slugify(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[čć]/g, "c")
    .replace(/đ/g, "d")
    .replace(/š/g, "s")
    .replace(/ž/g, "z")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Search posao.hr. Keyword search is a POST to /trazilica/; browsing by
 * occupation/city/county uses the server-rendered SEO listing pages, which
 * support `/stranica/<n>/` pagination.
 */
export async function runSearch(opts: SearchOptions): Promise<SearchResult> {
  let html: string;
  let source: string;

  if (opts.query) {
    // Keyword search does not paginate via a simple GET; page 1 only.
    source = `trazilica?sKljucne=${opts.query}`;
    html = await postForm("/trazilica/", {
      sKljucne: opts.query,
      is_submitted: "1",
    });
  } else if (opts.occupation || opts.city || opts.county) {
    const segment = opts.occupation
      ? `zanimanja/${slugify(opts.occupation)}`
      : opts.city
        ? `gradovi/${slugify(opts.city)}`
        : `zupanije/${slugify(opts.county!)}`;
    const pageSeg = opts.page > 1 ? `stranica/${opts.page}/` : "";
    source = `/${segment}/${pageSeg}`;
    html = await htmlFetch(`${BASE_URL}/${segment}/${pageSeg}`);
  } else {
    throw new Error(
      "Provide --query <keywords>, or one of --occupation / --city / --county"
    );
  }

  let jobs = parseJobCards(html);
  const total = parseHitCount(html);
  if (opts.limit && opts.limit > 0) jobs = jobs.slice(0, opts.limit);
  return { jobs, total, page: opts.page, source };
}
