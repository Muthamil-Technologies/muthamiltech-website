// Publish the JapanOne content to Supabase so the app and japanone.app pick it up without a
// deploy or an app update. Run from Website/ after sync_content.py and export_app_content.mjs:
//   node scripts/publish_content.mjs "what changed"
// Needs VITE_SUPABASE_URL (in .env.local) and SUPABASE_SERVICE_ROLE_KEY (in .env.publish.local,
// never committed). Add --dry-run to check without writing.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const env = {};
for (const f of [".env.local", ".env.publish.local"]) {
  try {
    for (const line of readFileSync(join(root, f), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* file is optional */ }
}
const url = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const dry = process.argv.includes("--dry-run");
const note = process.argv.slice(2).filter((a) => !a.startsWith("--")).join(" ") || null;

const body = JSON.parse(readFileSync(join(root, "..", "japtalk-mobile", "assets", "data", "japanone_content.json"), "utf8"));

// The same checks the clients make before they use a bundle.
const problems = [];
if (!Array.isArray(body.guides) || body.guides.length === 0) problems.push("no guides");
for (const g of body.guides ?? []) {
  if (!g.id || !g.section || !g.title || !Array.isArray(g.slides) || !g.slides.length) problems.push(`guide ${g.id ?? "?"} is incomplete`);
  if (!Array.isArray(g.sources) || !g.sources.length) problems.push(`guide ${g.id} has no source`);
  for (const s of g.slides ?? []) for (const k of ["title", "body", "note"])
    if (/\bfree\b/i.test((s[k] ?? "").replace(/tax-free/gi, ""))) problems.push(`guide ${g.id} says "free"`);
}
if (!Array.isArray(body.dailyKanji) || body.dailyKanji.length === 0) problems.push("no daily kanji");
for (const k of ["sections", "tools", "study", "work", "scholarships"]) if (!body[k]) problems.push(`missing ${k}`);
if (problems.length) {
  console.error("Not published:\n- " + [...new Set(problems)].join("\n- "));
  process.exit(1);
}

const size = Buffer.byteLength(JSON.stringify(body));
console.log(`${body.guides.length} guides, ${body.dailyKanji.length} kanji days, ${(size / 1024).toFixed(0)} KB, generated ${body.generated}`);
if (dry) process.exit(0);
if (!url || !key) {
  console.error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (put the key in Website/.env.publish.local).");
  process.exit(1);
}

const res = await fetch(`${url}/rest/v1/content_bundles`, {
  method: "POST",
  headers: { apikey: key, ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }), "Content-Type": "application/json", Prefer: "return=representation" },
  body: JSON.stringify({ schema: 1, body, note }),
});
if (!res.ok) {
  console.error(`Publish failed: ${res.status} ${await res.text()}`);
  process.exit(1);
}
const [row] = await res.json();
console.log(`Published bundle #${row.id} at ${row.published_at}. The app picks it up on its next launch, the website on the next visit.`);
