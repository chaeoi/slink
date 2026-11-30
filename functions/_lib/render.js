const FONT_STYLESHEET = "https://registry.npmmirror.com/lxgw-wenkai-screen-web/1.522.0/files/style.css";
const MARKED_SCRIPT = "https://registry.npmmirror.com/marked/17.0.1/files/lib/marked.umd.js";
const PURIFY_SCRIPT = "https://registry.npmmirror.com/dompurify/3.3.1/files/dist/purify.min.js";

// 便签预览页：正文以内嵌 JSON 提供，由 /assets/js/note.js 在浏览器端渲染。
export function notePage(note) {
    return new Response(noteHtml(note), {
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            "Vary": "Accept",
            "Content-Security-Policy": [
                "default-src 'self'",
                `script-src 'self' ${new URL(MARKED_SCRIPT).origin}`,
                `style-src 'self' ${new URL(FONT_STYLESHEET).origin}`,
                `font-src 'self' ${new URL(FONT_STYLESHEET).origin} data:`,
                "img-src 'self' https: data:",
                "connect-src 'self'",
                "object-src 'none'",
                "base-uri 'none'",
                "frame-ancestors 'none'"
            ].join("; "),
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

// 同一 URL 按 Accept 头返回 HTML 或原文，必须带 Vary: Accept 防止缓存串型。
export function plainTextFile(markdown, headOnly) {
    return new Response(headOnly ? null : markdown, {
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            "Vary": "Accept",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

export function markdownFile(slug, markdown, headOnly) {
    return new Response(headOnly ? null : markdown, {
        headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Content-Disposition": `inline; filename="${slug}.md"`,
            "Cache-Control": "public, max-age=300",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

export function notFoundPage() {
    return new Response(notFoundHtml(), {
        status: 404,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

function noteHtml(note) {
    const title = note.title || "便签预览";
    const createdAt = formatDate(note.createdAt);
    const markdownPath = `/${encodeURIComponent(note.slug)}.md`;
    const escapedTitle = escapeHtml(title);
    const createdAtHtml = note.createdAt
        ? `<time datetime="${escapeHtml(note.createdAt)}">${escapeHtml(createdAt)}</time>`
        : `<span>${escapeHtml(createdAt)}</span>`;

    return `<!doctype html>
<html lang="zh-CN">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <title>${escapedTitle} - SLink</title>
    <link rel="icon" type="image/svg+xml" href="/assets/icons/favicon.svg">
    <link rel="preconnect" href="https://registry.npmmirror.com" crossorigin>
    <link rel="stylesheet" href="${FONT_STYLESHEET}">
    <link rel="stylesheet" href="/assets/css/note.css">
    <script src="${MARKED_SCRIPT}" integrity="sha384-KwzR5her+zXi/Bzz4PVrBjkrjsBZy9adZtt3jA6Jgj3/hzPihRUV6HqMONpTe7Ll" crossorigin="anonymous" defer></script>
    <script src="${PURIFY_SCRIPT}" integrity="sha384-80VlBZnyAwkkqtSfg5NhPyZff6nU4K/qniLBL8Jnm4KDv6jZhLiYtJbhglg/i9ww" crossorigin="anonymous" defer></script>
    <script type="module" src="/assets/js/note.js"></script>
</head>
<body>
    <header class="site-header page-width">
        <h1>${escapedTitle}</h1>
        <div class="note-meta">
            ${createdAtHtml}
        </div>
    </header>

    <main class="note-shell page-width">
        <article class="markdown" id="noteContent" aria-live="polite">
            <p class="loading-state">正在加载正文...</p>
        </article>
        <footer class="note-actions">
            <button class="action primary" type="button" data-copy="content">复制原文</button>
            <button class="action" type="button" data-copy="url">复制链接</button>
            <a class="action" href="${markdownPath}" download>下载便签</a>
            <a class="action" href="/">创建新便签</a>
        </footer>
    </main>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>
    <script type="application/json" id="noteData">${jsonForScript({ markdown: note.markdown })}</script>
</body>
</html>`;
}

function notFoundHtml() {
    return `<!doctype html>
<html lang="zh-CN">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <title>未找到该短链或便签 - SLink</title>
    <link rel="icon" type="image/svg+xml" href="/assets/icons/favicon.svg">
    <link rel="preconnect" href="https://registry.npmmirror.com" crossorigin>
    <link rel="stylesheet" href="${FONT_STYLESHEET}">
    <link rel="stylesheet" href="/assets/css/app.css">
</head>
<body>
    <div class="app-shell">
        <header class="app-header">
            <h1>🔗 SLink</h1>
        </header>
        <main class="not-found">
            <p class="status-code">404</p>
            <h2>未找到该短链或便签</h2>
            <p class="hint">它可能已过期、被删除，或者地址输入有误。</p>
            <a class="home-button" href="/">返回首页</a>
        </main>
    </div>
</body>
</html>`;
}

function jsonForScript(value) {
    return JSON.stringify(value).replace(/</g, "\\u003c");
}

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "未知时间";
    return new Intl.DateTimeFormat("zh-CN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Shanghai"
    }).format(date);
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
