# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm install` — install dependencies.
- `npm run check` — syntax-check the CLI entrypoint and every `src/*.js` file with `node --check`.
- `npm start` — run `node ./bin/axisapi-statusline.js`; with no args this renders the statusline.
- `npm run init` — run the CLI `init` command.
- `npm run doctor` — run installation/configuration and API connectivity checks.
- `npm run sync` — resync provider configuration from supported sources.
- `npm run pack:dry` — inspect what will be included in the npm package.
- `npm link` — link the package globally for local CLI testing, then invoke `axisapi-statusline ...`.

There is no test suite configured in `package.json`; use `npm run check` plus focused manual CLI commands for validation.

## Architecture

This is an ESM Node 18+ CLI package published as `@axisapi/statusline`. The executable entrypoint is `bin/axisapi-statusline.js`, which uses `commander` to expose subcommands and calls `renderCommand()` when Claude Code invokes the binary with no arguments.

Command handlers live in `src/commands.js` and coordinate the rest of the modules:

- `init` and `sync` resolve an AxisAPI provider, write local AxisAPI config, and for `init` patch Claude Code `statusLine` settings.
- `doctor` checks local config files, Claude settings, CCSwitch database presence, statusLine wiring, and API connectivity.
- `config`, `clear-cache`, and default rendering are thin wrappers around config/cache/render modules.

Provider detection is centralized in `src/detect.js`. Detection order is: explicit CLI options, process environment, Claude settings env blocks, CCSwitch JSON files, then the CCSwitch SQLite database via `sql.js`. A provider is only accepted if the base URL looks AxisAPI-related and the API key is not a placeholder; additional host keywords can be supplied through `AXISAPI_MATCH_HOST`.

Filesystem locations are defined in `src/paths.js`. The CLI reads/writes user-level files, not repository-local files:

- `~/.axisapi/statusline.json` stores the AxisAPI statusline config.
- `~/.axisapi/cache.json` stores short-lived API responses.
- `~/.claude/settings.json` is patched with `statusLine.command = "axisapi-statusline"`.
- `~/.cc-switch/*` is scanned for provider configuration.

API access is handled by `src/api.js`. It calls `${baseUrl}${endpointPath || '/api/statusline/me'}` with bearer auth, caches successful JSON responses for `cacheSeconds` (default 30), and falls back to stale cache on request failure.

Rendering is handled in `src/render.js`. It consumes Claude Code statusLine JSON from stdin when available, derives model/context display, reads local AxisAPI config, fetches cached/live account data, and prints a compact ` · `-separated status line. If no config or API data exists, it still prints a reduced AxisAPI/model/context line.

`src/utils.js` contains shared JSON file helpers, atomic writes, prompt handling, masking, URL/model formatting, and ANSI color helpers. `scripts/check.cjs` is the only validation script and should be updated if new source directories or entrypoints are added.
