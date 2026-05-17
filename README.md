# @axisapi/statusline

AxisAPI StatusLine for Claude Code. It detects your AxisAPI provider from environment variables, Claude Code settings, or CCSwitch, then writes Claude Code `statusLine` config automatically.

## Install

```bash
npm install -g @axisapi/statusline
```

## Initialize

```bash
axisapi-statusline init
```

If auto-detection fails:

```bash
axisapi-statusline init --base-url https://axisapi.cn --api-key sk-axis-xxxx --model claude-sonnet-4-5
```

## Commands

```bash
axisapi-statusline          # render statusline; Claude Code calls this
axisapi-statusline init     # initialize local config and Claude Code statusLine
axisapi-statusline sync     # resync AxisAPI provider from env / Claude settings / CCSwitch
axisapi-statusline doctor   # check config and API connectivity
axisapi-statusline config   # show local config with masked key
axisapi-statusline clear-cache
```

## Backend API contract

The CLI calls:

```http
GET /api/statusline/me
Authorization: Bearer <AxisAPI API Key>
```

Expected JSON:

```json
{
  "platform": "AxisAPI",
  "balance": 23.8,
  "currency": "CNY",
  "todayCost": 1.24,
  "channel": "Claude-A",
  "modelDisplayName": "Sonnet 4.5"
}
```

The rendered statusline may look like:

```text
AxisAPI ¥23.80 · 今日 ¥1.24 · Claude-A · Sonnet 4.5 · 32%
```

## Files

- `~/.axisapi/statusline.json` stores AxisAPI statusline config.
- `~/.axisapi/cache.json` stores short-lived API cache.
- `~/.claude/settings.json` is patched with Claude Code `statusLine`.
- `~/.cc-switch/cc-switch.db` is scanned for AxisAPI provider when available.

## Development

```bash
npm install
npm run check
npm link
axisapi-statusline init --base-url https://axisapi.cn --api-key sk-axis-test
axisapi-statusline doctor
```

## Publish

```bash
npm login
npm publish --access public
```
