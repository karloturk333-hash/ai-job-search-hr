import { BASE_URL, htmlFetch, parseDetail, type JobDetail } from "../helpers";

export interface DetailResult extends JobDetail {
  url: string;
}

/**
 * Fetch a single posao.hr job posting. Accepts the full job URL (the `url`
 * field returned by `search`) or an `/oglasi/<slug>/<id>/` path. A bare numeric
 * id is rejected because posao.hr URLs are slug-based and the slug is required.
 */
export async function runDetail(idOrUrl: string): Promise<DetailResult> {
  let url: string;
  if (/^https?:\/\//i.test(idOrUrl)) {
    url = idOrUrl;
  } else if (idOrUrl.startsWith("/oglasi/")) {
    url = `${BASE_URL}${idOrUrl}`;
  } else {
    throw new Error(
      "Pass the full job URL from search results, " +
        "e.g. https://www.posao.hr/oglasi/<slug>/<id>/"
    );
  }
  const html = await htmlFetch(url);
  return { ...parseDetail(html), url };
}
