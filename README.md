# SLink

SLink 是一个基于 Cloudflare Pages、Pages Functions 和 Workers KV 的短链接与 Markdown 便签服务。

## 使用

- 在「短链接」选项卡输入原地址，可选填短码。创建后复制生成的短链接。
- 在「Markdown 便签」选项卡输入正文，可选填标题和短码。创建后复制预览链接或 `.md` 原文链接。

## 架构

静态页面由 Cloudflare Pages 托管，接口和动态路由由 Pages Functions 处理，数据存储在 Workers KV。

```text
Browser
  ├── POST /shorten       创建短链接
  ├── POST /note          创建便签
  ├── GET  /{slug}        短链跳转或便签预览
  └── GET  /{slug}.md     获取原始 Markdown

Pages Functions
  └── Workers KV
```

便签预览页将 Markdown 原文以内嵌 JSON 的形式随页面下发，浏览器端由 `marked` 和 `DOMPurify` 完成渲染，无需再次请求 `/{slug}.md`。`.md` 地址用于查看和下载原文。

## 数据模型

短链接使用以下键和值。

```text
key:   url:{slug}
value: <原网址>
```

便签正文使用以下键和值。

```text
key:   note:{slug}
value: 原始 Markdown
```

便签标题、创建时间和过期时间保存在对应键的元数据里。

```json
{
  "title": "部署记录",
  "createdAt": "2026-07-11T08:00:00.000Z",
  "expiresAt": 1791446400
}
```

## 目录

```text
public/              首页与浏览器端资源
functions/           短链、便签和原文路由
functions/_lib/      请求处理、短码、渲染与 KV 访问
scripts/deploy.mjs   生成临时 Wrangler 配置并发布 Pages
```

短链接和便签保存 90 天。访问时若剩余有效期不足 30 天，会续期至访问后的 90 天。

## API

### 创建短链接

```http
POST /shorten
Content-Type: application/json
```

```json
{
  "url": "<原网址>",
  "customSlug": "docs"
}
```

`customSlug` 可省略，只允许字母、数字、下划线和连字符。

```json
{
  "success": true,
  "slug": "docs",
  "originalUrl": "<原网址>",
  "createdAt": "2026-07-11T08:00:00.000Z",
  "shortUrl": "<站点地址>/docs"
}
```

### 创建便签

```http
POST /note
Content-Type: application/json
```

```json
{
  "title": "部署记录",
  "customSlug": "deploy-notes",
  "content": "# 标题\n\nMarkdown 正文"
}
```

`customSlug` 可省略，与短链接共用短码命名空间。标题最多 160 个字符，正文最多 500,000 个字符。

```json
{
  "success": true,
  "slug": "deploy-notes",
  "title": "部署记录",
  "createdAt": "2026-07-11T08:00:00.000Z",
  "noteUrl": "<站点地址>/deploy-notes",
  "markdownUrl": "<站点地址>/deploy-notes.md"
}
```

### 错误格式

```json
{
  "error": "错误说明"
}
```

## 本地开发

使用 Node.js 22.12 或更新版本。

```sh
npm ci
npm run dev
```

Wrangler 会为本地 Functions 提供独立的 `SLINK_KV`，打开终端显示的地址即可测试短链和便签。

## 部署

### GitHub 推送触发 Pages

在目标 Cloudflare 账号连接 GitHub 仓库，生产分支用 `main`，构建输出目录用 `public`，构建命令留空。对于已有站点，将输出目录更新为 `public`，然后检查 Production 的 `SLINK_KV` 仍指向已有的 KV namespace。首次部署可在 Pages 的 **Settings → Bindings** 添加 KV namespace 绑定，变量名填 `SLINK_KV`。生产和预览可各用自己的 namespace。

### Wrangler 或 GitHub Actions 手动发布

先在目标账号准备名为 `slink` 的 Pages 项目和 KV namespace。迁移已有站点时使用其原有 namespace。

| 配置 | GitHub 仓库设置 | 用途 |
| --- | --- | --- |
| `NAMESPACE_ID` | Actions Secret | 生产 KV namespace ID |
| `CLOUDFLARE_API_TOKEN` | Actions Secret | 目标 Cloudflare 账号的 Pages 编辑权限 |
| `CLOUDFLARE_ACCOUNT_ID` | Actions Variable | Pages 项目所在账号 |

在 GitHub 的 **Actions → Deploy SLink** 中选择 `main` 运行工作流。也可以在本地把这些值设为环境变量，或写入被 Git 忽略的 `.env`，然后运行 `npm ci` 和 `npm run deploy`。部署脚本读取 KV ID 并生成临时配置，Pages Functions 通过 `SLINK_KV` 访问实际存储。

## Markdown 渲染

预览页使用以下固定版本依赖：

- `marked@17.0.1`
- `DOMPurify@3.3.1`
- `lxgw-wenkai-screen-web@1.522.0`

Markdown 经过 DOMPurify 处理后写入页面。正文使用 LXGW WenKai Screen，代码使用 LXGW WenKai Mono Screen。

## 数据兼容性

当前版本只支持上述单键数据格式，不兼容旧版 JSON 或双键便签数据。
