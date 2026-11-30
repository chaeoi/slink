import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const namespaceId = process.env.NAMESPACE_ID?.trim();
if (!namespaceId || !/^[0-9a-f]{32}$/i.test(namespaceId)) {
  console.error("请设置有效的 NAMESPACE_ID。");
  process.exit(1);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const stateDir = resolve(root, ".wrangler");
mkdirSync(stateDir, { recursive: true });
const directory = mkdtempSync(join(stateDir, "deploy-"));
try {
  const publicDirectory = join(directory, "public");
  mkdirSync(publicDirectory);
  cpSync(join(root, "index.html"), join(publicDirectory, "index.html"));
  cpSync(join(root, "assets"), join(publicDirectory, "assets"), { recursive: true });
  cpSync(join(root, "functions"), join(directory, "functions"), { recursive: true });

  writeFileSync(join(directory, "wrangler.json"), JSON.stringify({
    name: "slink",
    compatibility_date: "2024-01-01",
    pages_build_output_dir: "./public",
    env: {
      production: { kv_namespaces: [{ binding: "SLINK_KV", id: namespaceId }] },
    },
  }), { mode: 0o600 });

  const wrangler = resolve(root, "node_modules/wrangler/bin/wrangler.js");
  const env = { ...process.env };
  delete env.NAMESPACE_ID;
  const result = spawnSync(process.execPath, [wrangler, "pages", "deploy", "--branch", "main"], {
    cwd: directory, env, stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
