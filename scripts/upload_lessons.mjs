// Upload the full lesson package (every lesson, every language) to the PRIVATE Supabase bucket "lessons", so the
// website opens lessons 6+ only for signed-in learners (migration 0011_lesson_library.sql). Run from Website/:
//   node scripts/upload_lessons.mjs            (all files)      node scripts/upload_lessons.mjs --dry-run
// Package: japtutor-mobile/marketing/lessons/package_v1 (python3 export_content.py). Needs VITE_SUPABASE_URL
// (.env.local) and SUPABASE_SERVICE_ROLE_KEY (.env.publish.local, never committed).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const env = {};
for (const f of [".env.local", ".env.publish.local"]) {
  try {
    for (const line of readFileSync(join(root, f), "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* optional */ }
}
const url = process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
const dry = process.argv.includes("--dry-run");
const PKG = process.env.LESSON_PACKAGE ?? join(root, "..", "_wt", "japtutor-lesson3d", "marketing", "lessons", "package_v1");

const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith(".json")) files.push(p);
  }
})(PKG);
console.log(`${files.length} files in ${PKG}`);
if (dry) process.exit(0);
if (!url || !key) { console.error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }

const sb = createClient(url, key, { auth: { persistSession: false } });
let ok = 0, failed = 0;
for (let i = 0; i < files.length; i += 8) {
  await Promise.all(files.slice(i, i + 8).map(async (f) => {
    const path = `v1/${relative(PKG, f)}`;
    const { error } = await sb.storage.from("lessons").upload(path, readFileSync(f), { contentType: "application/json", upsert: true });
    if (error) { failed++; console.error(path, error.message); } else ok++;
  }));
}
console.log(`uploaded ${ok}, failed ${failed}`);
process.exit(failed ? 1 : 0);
