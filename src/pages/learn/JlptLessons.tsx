import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { JoinGroupCard } from "../../components/jo/JoinGroupCard";
import { useAuth } from "../../lib/auth";
import { LEVELS, lessonDate, loadIndex, openToAll, type IndexEntry } from "./jlptLessonData";

// japanone.app/learn/lessons: every JLPT lesson N5–N3 with its date. The list is open to everyone; each lesson opens for
// everyone on its day, and signing in (email link or Google) opens every lesson now.
export function JlptLessons() {
  const [index, setIndex] = useState<IndexEntry[]>([]);
  const { ready, enabled, session } = useAuth();
  useEffect(() => { loadIndex().then(setIndex); }, []);
  const written = index.filter((e) => e.written).length;
  return (
    <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">JLPT lessons, N5 to N3</h1>
      <p className="m-0 text-lg leading-relaxed text-jo-muted">
        One lesson a day from January 4, 2027. Each lesson has a video, the words, kanji and grammar, a conversation, a quiz and a printable sheet.
      </p>

      {ready && enabled && (
        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-jo-navy p-6 text-white sm:p-7">
          {session ? (
            <span className="text-lg font-bold">You're signed in: every lesson is open, with its printable sheet.</span>
          ) : (
            <>
              <span className="flex flex-col gap-1">
                <strong className="text-xl font-extrabold">Get every lesson now</strong>
                <span className="text-[#d9e1ec]">Sign in with your email and all {written || index.length} lessons open today, not one a day.</span>
              </span>
              <Link to="/login?next=%2Flearn%2Flessons" className="rounded-full bg-jo-yellow px-5 py-2.5 font-bold text-jo-navy no-underline">
                Sign in
              </Link>
            </>
          )}
        </section>
      )}

      <div className="mt-6"><JoinGroupCard /></div>

      {LEVELS.map((lv) => (
        <section key={lv.level} className="mt-10">
          <h2 className="m-0 text-2xl font-black">{lv.level} <span className="text-base font-bold text-jo-muted">· {lv.lessons} lessons from {lv.from}</span></h2>
          <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
            {index.filter((e) => e.level === lv.level).map((e) => {
              const locked = !session && !openToAll(e.date);
              return (
                <li key={e.id}>
                  <Link to={`/learn/${e.level.toLowerCase()}/${e.number}`} className="block rounded-xl bg-white px-4 py-3 no-underline">
                    <span className="text-xs font-bold text-jo-muted">
                      Lesson {e.number} · {lessonDate(e.date)}{!e.written ? " · coming soon" : locked ? " · sign in to open" : ""}
                    </span>
                    <span className="block font-extrabold text-jo-navy">{e.title}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
