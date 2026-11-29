// JLPT lessons N5–N3 (one a day from Jan 4, 2027). Data: public/lessons (scripts/sync_lessons.mjs), the same lesson
// files the lesson videos and the app use.
export type IndexEntry = { id: string; level: "N5" | "N4" | "N3"; number: number; date: string; title: string; situation: string; written: boolean };
export type Word = { ja: string; kana: string; romaji: string; en: string; pic: string; group: string };
export type Kanji = { char: string; on: string[]; kun: string[]; en: string; examples: [string, string, string][]; note?: string };
export type Grammar = { pattern: string; en: string; examples: [string, string, string][]; tip?: string };
export type Line = { who: string; ja: string; en: string };
export type Quiz = { q: string; options: string[]; answer: number };
export type Lesson = {
  id: string; level: string; number: number; date: string; status: string;
  title: { en: string; ja: string }; situation: { en: string; place: string }; hook: string;
  words: Word[]; kanji: Kanji[]; grammar: Grammar[];
  dialogue: { head?: string; cast: Record<string, { name: string; role: string }>; lines: Line[]; yourTurn: { en: string; model: string } };
  quiz: Quiz[];
};

let indexCache: Promise<IndexEntry[]> | null = null;
export function loadIndex(): Promise<IndexEntry[]> {
  indexCache ??= fetch("/lessons/index.json").then((r) => (r.ok ? r.json() : []));
  return indexCache;
}

export async function loadLesson(level: string, n: number): Promise<Lesson | null> {
  const r = await fetch(`/lessons/${level.toLowerCase()}/${n}.json`);
  return r.ok ? r.json() : null;
}

export function todayJst() {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}

// A lesson is open to everyone from its air day (8:00 Japan time video day). Before that, signing in (email link or
// Google) opens every written lesson: the whole course early, as text + PDF.
export function openToAll(date: string) {
  return todayJst() >= date;
}

export function lessonDate(iso: string) {
  return new Date(`${iso}T00:00:00+09:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Tokyo" });
}

export const LEVELS = [
  { level: "N5", from: "Jan 4", lessons: 30 },
  { level: "N4", from: "Feb 3", lessons: 35 },
  { level: "N3", from: "Mar 10", lessons: 90 },
] as const;
