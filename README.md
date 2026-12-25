# SLink

轻量短链接与 Markdown 便签服务。

## 网页使用

- **短链接**：输入原网址与可选自定义短码，生成可一键复制的短链接。
- **Markdown 便签**：输入正文与可选标题、自定义短码，生成网页预览链接及 `.md` 原文下载链接。
- 短链接与便签默认保存 90 天；被访问时若剩余有效期不足 30 天，会自动续期至访问后的 90 天。

## 接口

### 创建短链接

`POST /api/shorten`（`Content-Type: application/json`）

```json
{
  "url": "https://example.com",
  "customSlug": "docs"
}
```

`customSlug` 可省略，仅允许字母、数字、下划线和连字符。成功返回：

```json
{
  "success": true,
  "slug": "docs",
  "originalUrl": "https://example.com",
  "createdAt": "2026-07-11T08:00:00.000Z",
  "shortUrl": "https://<域名>/docs"
}
```

### 创建便签

`POST /api/note`（`Content-Type: application/json`）

```json
{
  "title": "记录标题",
  "customSlug": "deploy-notes",
  "content": "# 标题\n\nMarkdown 正文"
}
```

`customSlug` 可省略，与短链接共用短码命名空间；标题最多 160 字符，正文最多 500,000 字符。成功返回：

```json
{
  "success": true,
  "slug": "deploy-notes",
  "title": "记录标题",
  "createdAt": "2026-07-11T08:00:00.000Z",
  "noteUrl": "https://<域名>/deploy-notes",
  "markdownUrl": "https://<域名>/deploy-notes.md"
}
```

### 访问与错误

- `GET /{slug}`：短链 302 跳转，或打开便签渲染预览页。
- `GET /{slug}.md`：查看或下载便签原始 Markdown。
- 错误响应统一返回 `{"error": "错误说明"}`。

## 启用配置

在面板绑定名为 `slink` 的 Workers KV 命名空间（变量名 `slink`）。
