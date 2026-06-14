import { test, expect, describe } from "bun:test";
import { join } from "path";
import { parseJobCards, parseHitCount, parseDetail } from "../src/helpers";

const fixture = (name: string): Promise<string> =>
  Bun.file(join(import.meta.dir, "fixtures", name)).text();

describe("parseJobCards (posao.hr search results)", () => {
  test("parses every result card from the fixture", async () => {
    const cards = parseJobCards(await fixture("search.html"));
    expect(cards.length).toBe(15);
    for (const c of cards) {
      expect(c.id).toMatch(/^\d+$/);
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.url).toMatch(/^https:\/\/www\.posao\.hr\/oglasi\/.+\/\d+\/$/);
    }
  });

  test("extracts all fields of the first card", async () => {
    const [first] = parseJobCards(await fixture("search.html"));
    expect(first).toEqual({
      id: "1195641",
      title: "CNC programer (m/ž)",
      company: "PLAN posredovanje pri zapošljavanju",
      location: "okolica Düsseldorfa (Njemačka)",
      deadline: "16 dana do isteka",
      salary: "Plaća u oglasu",
      url: "https://www.posao.hr/oglasi/cnc-programer-m-z/1195641/",
    });
  });

  test("returns unique ids (no duplicate/sidebar cards leaking in)", async () => {
    const cards = parseJobCards(await fixture("search.html"));
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
  });

  test("returns an empty array for markup with no result cards", () => {
    expect(parseJobCards("<html><body>nema rezultata</body></html>")).toEqual([]);
  });
});

describe("parseHitCount", () => {
  test("counts the results present on the page", async () => {
    expect(parseHitCount(await fixture("search.html"))).toBe(15);
  });
});

describe("parseDetail (posao.hr job page)", () => {
  test("extracts the core fields of a job posting", async () => {
    const d = parseDetail(await fixture("detail.html"));
    expect(d.title).toBe("CNC programer (m/ž)");
    expect(d.company).toBe("PLAN posredovanje pri zapošljavanju");
    expect(d.deadline).toContain("30.06.2026");
    expect(d.location).toContain("Düsseldorf");
    expect(d.salary).toContain("€");
    expect(d.description ?? "").toContain("Programiranje");
  });
});
