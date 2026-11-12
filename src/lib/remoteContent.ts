import { applyPublishedContent } from "./joContent";

// Content published to Supabase (scripts/publish_content.mjs) after this build. The build's own
// copy is the fallback: if Supabase is down, paused or slow, the site shows what it was built with.
// The newest bundle is kept in this browser, so repeat visits start with it at once.

const SCHEMA = 1;
const CACHE = "jo-content-v1";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

type Bundle = { id: number; published_at: string; body: { guides?: unknown; dailyKanji?: unknown } };

function readCache(): Bundle | null {
  try {
    const b = JSON.parse(localStorage.getItem(CACHE) ?? "null") as Bundle | null;
    return b && typeof b.id === "number" && b.body ? b : null;
  } catch {
    return null;
  }
}

function newerThanBuild(b: Bundle) {
  return Date.parse(b.published_at) > Date.parse(__BUILD_TIME__);
}

async function fetchNewer(afterId: number): Promise<Bundle | null> {
  if (!url || !anonKey || import.meta.env.VITE_MOCK_DB === "1") return null;
  const q = `schema=eq.${SCHEMA}&id=gt.${afterId}&order=id.desc&limit=1&select=id,published_at,body`;
  const res = await fetch(`${url}/rest/v1/content_bundles?${q}`, { headers: { apikey: anonKey } });
  if (!res.ok) return null;
  const [row] = (await res.json()) as Bundle[];
  if (!row) return null;
  try {
    localStorage.setItem(CACHE, JSON.stringify(row));
  } catch { /* storage full or blocked: still use it this visit */ }
  return row;
}

/** Use the newest published content before the first render. With a cached bundle this costs
 *  nothing; on a first visit it waits at most `waitMs` for Supabase, then goes on without it. */
export async function loadPublishedContent(waitMs = 800) {
  const cached = readCache();
  if (cached && newerThanBuild(cached)) applyPublishedContent(cached.body);
  const fresh = fetchNewer(cached?.id ?? 0).catch(() => null);
  if (cached) return; // the fetch keeps running and refreshes the cache for the next visit
  const row = await Promise.race([fresh, new Promise<null>((r) => setTimeout(() => r(null), waitMs))]);
  if (row && newerThanBuild(row)) applyPublishedContent(row.body);
}
