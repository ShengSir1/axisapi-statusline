# @axisapi/statusline

[![npm version](https://img.shields.io/npm/v/@axisapi/statusline.svg)](https://www.npmjs.com/package/@axisapi/statusline)
[![npm downloads](https://img.shields.io/npm/dm/@axisapi/statusline.svg)](https://www.npmjs.com/package/@axisapi/statusline)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[English](README.md) | 简体中文

一个为 AxisAPI AI 聚合平台打造的 Claude Code 状态栏工具。它可以从环境变量、Claude Code settings 或 CCSwitch 中自动检测 AxisAPI Provider，并自动写入 Claude Code 的 `statusLine` 配置。

本项目参考并致谢 [Haleclipse/CCometixLine](https://github.com/Haleclipse/CCometixLine)。

## 功能特性

- 自动从环境变量、Claude Code settings、CCSwitch JSON 文件和 CCSwitch SQLite 数据中检测 AxisAPI Provider 配置。
- 初始化时自动写入 Claude Code `statusLine.command = "axisapi-statusline"`。
- 在状态栏中展示余额、今日用量、渠道/Provider、模型和上下文使用率。
- 本地缓存成功的 API 响应，提升状态栏渲染速度；请求失败时会回退到旧缓存。
- 提供 `doctor`、`sync`、`config`、`clear-cache` 等命令，便于安装、同步和排查问题。

## 效果预览

### 完整状态栏

```text
AxisAPI ¥23.80 · 今日 ¥1.24 · Claude-A · Sonnet 4.5 · 32%
```

当本地 AxisAPI 配置存在，并且后端 API 成功返回账户数据时显示。

| 字段 | 含义 |
| --- | --- |
| `AxisAPI` | 后端返回的平台名称，或本地配置中的平台名称。 |
| `¥23.80` | 当前账户余额，会根据后端返回的币种格式化。 |
| `今日 ¥1.24` | 今日用量/消费。 |
| `Claude-A` | 后端返回的当前渠道或 Provider。 |
| `Sonnet 4.5` | 后端返回的模型显示名，或 Claude Code 检测到的模型。 |
| `32%` | Claude Code 上下文窗口使用率。 |

### API 不可用，但存在缓存/配置

```text
AxisAPI ¥23.80 · 今日 ¥1.24 · Claude-A · Sonnet 4.5 · 32%
```

如果实时 API 请求失败，但之前存在成功响应缓存，状态栏会回退到旧缓存数据，保证仍可显示有用信息。

| 字段 | 含义 |
| --- | --- |
| `AxisAPI ¥23.80` | 上一次成功 API 响应缓存的平台名称和余额。 |
| `今日 ¥1.24` | 上一次成功 API 响应缓存的今日用量/消费。 |
| `Claude-A` | 缓存中的渠道/Provider。 |
| `Sonnet 4.5` | 缓存或 Claude Code 检测到的模型显示名。 |
| `32%` | Claude Code 当前上下文使用率，需要 Claude Code 提供该输入。 |

### 已初始化，但没有可用 API 数据

```text
AxisAPI · Sonnet 4.5 · 32%
```

当本地 AxisAPI 配置存在，但实时 API 数据和缓存 API 数据都不可用时显示。

| 字段 | 含义 |
| --- | --- |
| `AxisAPI` | 默认平台标识。 |
| `Sonnet 4.5` | 从 Claude Code 输入或本地配置中检测到的模型。 |
| `32%` | Claude Code 上下文窗口使用率。 |

### 通过本地 CCSwitch 代理运行

```text
AxisAPI · Sonnet 4.5 · 32% · via CCSwitch
```

当 `ANTHROPIC_BASE_URL` 指向本地代理，并且没有实时/缓存 API 数据时显示。

| 字段 | 含义 |
| --- | --- |
| `via CCSwitch` | 当前 Claude Code 请求看起来正在通过本地 CCSwitch 代理转发。 |

### 尚未初始化

```text
AxisAPI · Sonnet 4.5 · 32% · 未初始化
```

当 `~/.axisapi/statusline.json` 尚未创建时显示。

| 字段 | 含义 |
| --- | --- |
| `未初始化` | 需要运行 `axisapi-statusline init` 检测并写入 AxisAPI 状态栏配置。 |

## 环境要求

- Node.js 18+
- Claude Code
- AxisAPI 兼容的 Provider / API Key

## 安装

通过 npm 全局安装：

```bash
npm install -g @axisapi/statusline
```

npm 包地址：[@axisapi/statusline](https://www.npmjs.com/package/@axisapi/statusline)

## 快速开始

初始化状态栏：

```bash
axisapi-statusline init
```

如果自动检测失败，可以手动传入 Provider 信息：

```bash
axisapi-statusline init --base-url https://axisapi.cn --api-key sk-axis-xxxx --model claude-sonnet-4-5
```

初始化完成后重启 Claude Code。之后 Claude Code 渲染状态栏时会自动调用 `axisapi-statusline`。

## CLI 命令

```bash
axisapi-statusline          # 渲染状态栏；Claude Code 会调用这个命令
axisapi-statusline init     # 初始化本地配置并写入 Claude Code statusLine
axisapi-statusline sync     # 从环境变量 / Claude settings / CCSwitch 重新同步 AxisAPI Provider
axisapi-statusline doctor   # 检查配置、statusLine 写入情况和 API 连通性
axisapi-statusline config   # 查看本地配置，API Key 会被脱敏
axisapi-statusline clear-cache
```

## Provider 检测顺序

`axisapi-statusline init` 和 `axisapi-statusline sync` 会按以下顺序解析 Provider 配置：

1. 显式 CLI 参数：`--base-url`、`--api-key`、`--model`
2. 当前进程环境变量
3. Claude Code settings 中的 env 配置块
4. CCSwitch JSON 配置文件
5. 通过 `sql.js` 读取 CCSwitch SQLite 数据库

只有当 Base URL 看起来与 AxisAPI 相关，并且 API Key 可用时，Provider 才会被接受。

## 本地文件

本工具会读写用户级配置文件：

| 文件 | 用途 |
| --- | --- |
| `~/.axisapi/statusline.json` | AxisAPI 状态栏配置 |
| `~/.axisapi/cache.json` | 短期 API 响应缓存 |
| `~/.claude/settings.json` | Claude Code `statusLine` 配置 |
| `~/.cc-switch/*` | 可用时扫描其中的 Provider 配置 |

## 后端 API 约定

CLI 会请求：

```http
GET /api/statusline/me
Authorization: Bearer <AxisAPI API Key>
```

期望返回 JSON：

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

## 本地开发

```bash
npm install
npm run check
npm link
axisapi-statusline init --base-url https://axisapi.cn --api-key sk-axis-test
axisapi-statusline doctor
```

常用脚本：

```bash
npm start        # 运行 node ./bin/axisapi-statusline.js
npm run init     # 运行 init 命令
npm run doctor   # 运行诊断
npm run sync     # 重新同步 Provider 配置
npm run pack:dry # 预览 npm 包内容
```

当前没有配置测试套件。请使用 `npm run check` 以及有针对性的 CLI 手动命令进行验证。

## 致谢

- 感谢 [CCometixLine](https://github.com/Haleclipse/CCometixLine) 带来的灵感与参考。
- 本项目为使用 AxisAPI 兼容 Provider 的 Claude Code 用户而构建。

## 开源协议

[MIT](LICENSE)
