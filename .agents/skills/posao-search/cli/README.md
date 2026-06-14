# posao-cli

CLI for searching jobs on [posao.hr](https://www.posao.hr) (Croatia). Pure Bun +
`fetch` + regex parsing — no runtime dependencies.

## Install / run

```bash
cd .agents/skills/posao-search/cli
bun install            # dev deps only (typescript, @types/bun)
bun run src/cli.ts search --query "programer" --format table
```

## Commands

```bash
# keyword search (POST /trazilica/)
bun run src/cli.ts search --query "full stack developer" --limit 10 --format table

# browse by occupation / city / county
bun run src/cli.ts search --occupation programer --format json
bun run src/cli.ts search --city zagreb --page 2 --format table
bun run src/cli.ts search --county grad-zagreb --format table

# full detail of one posting (pass the URL from a search result)
bun run src/cli.ts detail "https://www.posao.hr/oglasi/<slug>/<id>/" --format plain
```

Flags: `--query/-q`, `--occupation`, `--city`, `--county`, `--page/-p`,
`--limit/-l`, `--format/-f` (`json` default, `table`, `plain`).

## Tests

```bash
bun test
```

Unit tests are deterministic — they parse frozen HTML fixtures in
`tests/fixtures/` (a real `/trazilica/` search result and a job detail page), so
they pass offline and don't depend on live postings. See `../url-reference.md`
for the markup the parsers target.

## Layout

```
src/
  helpers.ts          # network (retry) + parsers: parseJobCards, parseHitCount, parseDetail
  cli.ts              # arg parsing + json/table/plain output
  commands/
    search.ts         # keyword (POST) + occupation/city/county browse (GET)
    detail.ts         # single posting fetch
tests/
  helpers.ts          # runCLI spawn harness
  parse.test.ts       # parser unit tests against fixtures
  fixtures/{search,detail}.html
```
