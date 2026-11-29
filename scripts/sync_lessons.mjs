// Copies the JLPT lesson files (japtutor-mobile/marketing/lessons) into public/lessons for the website:
//   public/lessons/index.json        all 155 lessons: id, level, number, date, title, situation (+ written: has a lesson file)
//   public/lessons/<level>/<n>.json  one written lesson (words, kanji, grammar, dialogue, quiz)
// Same files the lesson videos and the app use. Run after lesson changes:  node scripts/sync_lessons.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, "../../japtutor-mobile/marketing/lessons");
const OUT = path.resolve(here, "../public/lessons");
const syllabus = JSON.parse(fs.readFileSync(path.join(SRC, "syllabus.json"), "utf8"));
const index = [];
let written = 0;
for (const s of syllabus) {
  const lv = s.level.toLowerCase();
  const f = path.join(SRC, lv, `lesson${String(s.number).padStart(2, "0")}.json`);
  const has = fs.existsSync(f);
  if (has) {
    const L = JSON.parse(fs.readFileSync(f, "utf8"));
    delete L.shorts; delete L.intro; delete L.recap;   // video-only fields
    fs.mkdirSync(path.join(OUT, lv), { recursive: true });
    fs.writeFileSync(path.join(OUT, lv, `${s.number}.json`), JSON.stringify({ ...L, date: s.date }));
    written++;
  }
  index.push({ id: s.id, level: s.level, number: s.number, date: s.date, title: s.title, situation: s.situation, written: has });
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index));
console.log(`public/lessons: ${index.length} lessons in the index, ${written} written`);
