import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LEVELS, lessonDate, loadIndex, type IndexEntry } from "./jlptLessonData";

// japanone.app/learn/lessons: every JLPT lesson N5–N3 with its date. Open to everyone.
export function JlptLessons() {
  const [index, setIndex] = useState<IndexEntry[]>([]);
  useEffect(() => { loadIndex().then(setIndex); }, []);
  return (
    <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">JLPT lessons, N5 to N3</h1>
      <p className="m-0 text-lg leading-relaxed text-jo-muted">
        One lesson a day from January 4, 2027. Each lesson has a video, the words, kanji and grammar, a conversation, a quiz and a printable sheet.
      </p>
      {LEVELS.map((lv) => (
        <section key={lv.level} className="mt-10">
          <h2 className="m-0 text-2xl font-black">{lv.level} <span className="text-base font-bold text-jo-muted">· {lv.lessons} lessons from {lv.from}</span></h2>
          <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
            {index.filter((e) => e.level === lv.level).map((e) => (
              <li key={e.id}>
                <Link to={`/learn/${e.level.toLowerCase()}/${e.number}`} className="block rounded-xl bg-white px-4 py-3 no-underline">
                  <span className="text-xs font-bold text-jo-muted">Lesson {e.number} · {lessonDate(e.date)}</span>
                  <span className="block font-extrabold text-jo-navy">{e.title}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
