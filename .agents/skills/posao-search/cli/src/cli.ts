#!/usr/bin/env bun
import { writeError, type JobCard } from "./helpers";
import { runSearch, type SearchOptions } from "./commands/search";
import { runDetail, type DetailResult } from "./commands/detail";

type Flags = Record<string, string | boolean>;

const SHORT: Record<string, string> = { q: "query", l: "limit", p: "page", f: "format" };

function parseArgs(argv: string[]): { positional: string[]; flags: Flags } {
  const positional: string[] = [];
  const flags: Flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    let key: string | null = null;
    if (a.startsWith("--")) key = a.slice(2);
    else if (a.startsWith("-") && a.length === 2) key = SHORT[a[1]] ?? a[1];
    if (key !== null) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("-")) flags[key] = true;
      else {
        flags[key] = next;
        i++;
      }
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

const str = (v: string | boolean | undefined): string | undefined =>
  typeof v === "string" ? v : undefined;

function formatJobsTable(jobs: JobCard[]): string {
  if (jobs.length === 0) return "No jobs found.";
  const lines = jobs.map((j) => {
    const bits = [
      j.title,
      j.company ? `@ ${j.company}` : "",
      j.location ? `· ${j.location}` : "",
      j.salary ? `· ${j.salary}` : "",
      j.deadline ? `· ${j.deadline}` : "",
    ].filter(Boolean);
    return `${bits.join(" ")}\n  ${j.url}`;
  });
  return lines.join("\n");
}

function formatDetailPlain(d: DetailResult): string {
  const rows: [string, string | null][] = [
    ["Title", d.title],
    ["Company", d.company],
    ["Location", d.location],
    ["Deadline", d.deadline],
    ["Salary", d.salary],
    ["Employment", d.employmentType],
    ["URL", d.url],
  ];
  const head = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  return `${head}\n\n${d.description ?? ""}`.trim();
}

async function cmdSearch(flags: Flags): Promise<void> {
  const opts: SearchOptions = {
    query: str(flags.query),
    occupation: str(flags.occupation),
    city: str(flags.city),
    county: str(flags.county),
    page: Math.max(1, parseInt(str(flags.page) ?? "1", 10) || 1),
    limit: flags.limit ? parseInt(str(flags.limit) ?? "0", 10) || undefined : undefined,
  };
  const result = await runSearch(opts);
  const format = str(flags.format) ?? "json";
  if (format === "table" || format === "plain") {
    process.stdout.write(
      `${result.jobs.length} of ${result.total} jobs (page ${result.page})\n\n` +
        formatJobsTable(result.jobs) +
        "\n"
    );
  } else {
    process.stdout.write(
      JSON.stringify(
        { meta: { total: result.total, page: result.page, returned: result.jobs.length, source: result.source }, jobs: result.jobs },
        null,
        2
      ) + "\n"
    );
  }
}

async function cmdDetail(positional: string[], flags: Flags): Promise<void> {
  const target = positional[0];
  if (!target) throw new Error("Usage: detail <job-url> [--format json|plain]");
  const result = await runDetail(target);
  const format = str(flags.format) ?? "json";
  if (format === "plain") process.stdout.write(formatDetailPlain(result) + "\n");
  else process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0];
  const { positional, flags } = parseArgs(argv.slice(1));

  try {
    switch (command) {
      case "search":
        await cmdSearch(flags);
        break;
      case "detail":
        await cmdDetail(positional, flags);
        break;
      default:
        writeError(
          `Unknown command: ${command ?? "(none)"}. Use "search" or "detail".`,
          "USAGE"
        );
        process.exit(1);
    }
  } catch (err) {
    writeError(err instanceof Error ? err.message : String(err), "ERROR");
    process.exit(1);
  }
}

await main();
