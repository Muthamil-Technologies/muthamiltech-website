import { supabase } from "../../lib/supabase";
// JLPT lessons N5–N1 in 8 languages. Data: public/lessons/v1, written by japtutor-mobile/marketing/lessons/export_content.py
// from the same lesson files the lesson videos use. The app reads the same package from https://japanone.app/lessons/v1/,
// so one schema serves both (see meta.json "schema").
export type Level = "N5" | "N4" | "N3" | "N2" | "N1";
export type IndexEntry = {
  code: string; id: string; level: Level; number: number;
  title: { en: string; ja: string }; situation: string; grammar: string[]; kanji: string[];
  date: string | null; langs: string[]; video: Record<string, string>;
  videoFrom?: { members?: string; at?: string; yt?: string; date: string; video: Record<string, string> };
  free: boolean; // lessons 1-5 of each level: static file on the site; the rest in the private bucket. All need sign-in.
  tr?: Record<string, { title: string; situation: string }>; // per-language title + situation
};
export const titleIn = (e: IndexEntry, lang: string) => e.tr?.[lang]?.title ?? e.title.en;
export const situationIn = (e: IndexEntry, lang: string) => e.tr?.[lang]?.situation ?? e.situation;
export type Word = { ja: string; kana: string; romaji?: string; en: string; pic: string; group: string };
export type Kanji = { char: string; on: string[]; kun: string[]; en: string; examples: [string, string, string][]; note?: string };
export type Grammar = { pattern: string; en: string; examples: [string, string, string][]; tip?: string };
export type Line = { who: string; ja: string; en: string };
export type Quiz = { q: string; options: string[]; answer: number };
export type Lesson = {
  code: string; lang: string; id: string; level: Level; number: number; draft?: boolean;
  title: { en: string; ja: string }; situation: { en: string; place: string }; hook?: string;
  words: Word[]; kanji: Kanji[]; grammar: Grammar[];
  dialogue: { head?: string; say?: string; cast: Record<string, { name: string; role: string }>; lines: Line[]; yourTurn?: { en: string; model: string } };
  quiz: Quiz[];
  translation?: { lang: string; coverage: number; note: string };
};

const BASE = "/lessons/v1";

// Native names, so a learner finds their own language at a glance.
export const LANGS: { id: string; name: string; en: string }[] = [
  { id: "en", name: "English", en: "English" },
  { id: "ta", name: "தமிழ்", en: "Tamil" },
  { id: "vi", name: "Tiếng Việt", en: "Vietnamese" },
  { id: "id", name: "Bahasa Indonesia", en: "Indonesian" },
  { id: "fil", name: "Filipino", en: "Filipino" },
  { id: "hi", name: "हिन्दी", en: "Hindi" },
  { id: "ne", name: "नेपाली", en: "Nepali" },
  { id: "my", name: "မြန်မာ", en: "Burmese" },
];
export const isLang = (s: string | undefined): s is string => !!s && LANGS.some((l) => l.id === s);

export const LEVELS: { level: Level; total: number; line: string }[] = [
  { level: "N5", total: 30, line: "First steps: greetings, numbers, daily life" },
  { level: "N4", total: 35, line: "Everyday conversations and plain forms" },
  { level: "N3", total: 90, line: "Work, study and life in Japan" },
  { level: "N2", total: 79, line: "Business and news Japanese" },
  { level: "N1", total: 98, line: "The top level: formal and written Japanese" },
];

let indexCache: Promise<IndexEntry[]> | null = null;
export function loadIndex(): Promise<IndexEntry[]> {
  indexCache ??= fetch(`${BASE}/index.json`).then((r) => (r.ok ? r.json() : []));
  return indexCache;
}

// Free lessons are static files on the site. Every other lesson lives in the private Supabase bucket "lessons"
// (migration 0011): only a signed-in learner can download it, so the course can't be copied from the site.
export async function loadLesson(level: string, n: number, lang = "en", free = true): Promise<Lesson | null> {
  const path = `${lang}/${level.toLowerCase()}/${n}.json`;
  if (free) {
    const r = await fetch(`${BASE}/${path}`);
    return r.ok ? r.json() : null;
  }
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from("lessons").download(`v1/${path}`);
  return error || !data ? null : JSON.parse(await data.text());
}

// J1N501 = N5 lesson 1, J1N214 = N2 lesson 14 (the code every video and Short shows).
export function parseCode(code: string): { level: string; n: number } | null {
  const m = /^j1n([1-5])(\d{2})$/i.exec(code.trim());
  return m ? { level: `n${m[1]}`, n: Number(m[2]) } : null;
}

export function lessonPath(level: string, n: number, lang = "en") {
  return `${lang === "en" ? "" : `/${lang}`}/learn/${level.toLowerCase()}/${n}`;
}

// New lesson videos (2026-12-30): "videoFrom" holds a video with its opening time ("at", Japan time), so a page changes
// by itself on the public day. A lesson without an open video shows the newest open lesson of its level instead.
// 2026-12-31 (user): signed-in learners get the whole week every Sunday ("members"); on the public day ("at") the video
// plays for everyone, without an account.
const opensAt = (e: IndexEntry, member = false) =>
  new Date((member && e.videoFrom?.members) || (e.videoFrom?.at ?? `${e.videoFrom?.date}T00:00:00+09:00`));
export function videoIn(e: IndexEntry, lang: string, member = false): string | undefined {
  const v = { ...e.video, ...(e.videoFrom && new Date() >= opensAt(e, member) ? e.videoFrom.video : {}) };
  return v[lang] ?? v.en;
}
// YouTube search finds a video only from its public day.
export const onYouTube = (e: IndexEntry) => !!videoIn(e, "en") && (!e.videoFrom?.yt || new Date() >= new Date(e.videoFrom.yt));
// The opening day in the reader's language, only when it is already fixed and still ahead.
export function opensOn(e: IndexEntry, lang: string, member = false): string | undefined {
  if (!e.videoFrom || new Date() >= opensAt(e, member)) return undefined;
  return new Intl.DateTimeFormat(lang, { month: "long", day: "numeric", timeZone: "Asia/Tokyo" }).format(opensAt(e, member));
}
export const newestOpen = (sameLevel: IndexEntry[], lang: string, member = false) =>
  sameLevel.filter((e) => videoIn(e, lang, member)).sort((a, b) => b.number - a.number)[0] as IndexEntry | undefined;
