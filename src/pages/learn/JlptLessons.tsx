import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { JoinGroupCard } from "../../components/jo/JoinGroupCard";
import { LANGS, LEVELS, isLang, lessonPath, loadIndex, parseCode, type IndexEntry } from "./jlptLessonData";

// japanone.app/learn/lessons (and /vi/learn/lessons …): every JLPT lesson N5–N1, open to everyone, with its lesson code.
// N5 and N4 also in 7 more languages.
export function JlptLessons() {
  const { lang: rawLang } = useParams();
  const lang = isLang(rawLang) ? rawLang : "en";
  const [index, setIndex] = useState<IndexEntry[]>([]);
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const go = useNavigate();
  useEffect(() => { loadIndex().then(setIndex); }, []);

  function find(e: React.FormEvent) {
    e.preventDefault();
    const c = parseCode(code);
    if (c && index.some((x) => x.level.toLowerCase() === c.level && x.number === c.n)) go(lessonPath(c.level, c.n, lang));
    else setBad(true);
  }

  return (
    <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">JLPT lessons, N5 to N1</h1>
      <p className="m-0 text-lg leading-relaxed text-jo-muted">
        {index.length || 300}+ free lessons, each with its video, the words, kanji and grammar, a conversation and a quiz. Every video shows a lesson code: type it here.
      </p>

      <form onSubmit={find} className="mt-6 flex flex-wrap gap-3 rounded-[22px] bg-jo-navy p-5 text-white sm:p-6">
        <label className="flex flex-1 flex-col gap-1.5 font-bold">
          Lesson code
          <input value={code} onChange={(e) => { setCode(e.target.value); setBad(false); }} placeholder="J1N501"
            className="rounded-xl border-0 px-4 py-2.5 text-lg font-bold uppercase text-jo-navy" />
        </label>
        <button type="submit" className="self-end rounded-full bg-jo-yellow px-6 py-2.5 font-bold text-jo-navy">Open lesson</button>
        {bad && <p className="m-0 w-full text-[#ffd7d7]">No lesson with that code. Codes look like J1N501 (N5, lesson 1).</p>}
      </form>

      <nav aria-label="Language" className="mt-6 flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <Link key={l.id} to={l.id === "en" ? "/learn/lessons" : `/${l.id}/learn/lessons`} lang={l.id}
            className={`rounded-full px-4 py-1.5 font-bold no-underline ${l.id === lang ? "bg-jo-navy text-white" : "bg-white text-jo-navy"}`}>
            {l.name}
          </Link>
        ))}
      </nav>
      {lang !== "en" && <p className="mb-0 mt-3 text-sm text-jo-muted">N5 and N4 are ready in {LANGS.find((l) => l.id === lang)?.en}; N3 to N1 open in English for now.</p>}

      <div className="mt-6"><JoinGroupCard /></div>

      <nav aria-label="Levels" className="mt-8 flex flex-wrap gap-2 font-bold">
        {LEVELS.map((lv) => <a key={lv.level} href={`#${lv.level}`} className="rounded-xl bg-white px-4 py-2 no-underline">{lv.level}</a>)}
      </nav>

      {LEVELS.map((lv) => {
        const list = index.filter((e) => e.level === lv.level);
        return (
          <section key={lv.level} id={lv.level} className="mt-10 scroll-mt-24">
            <h2 className="m-0 text-2xl font-black">{lv.level} <span className="text-base font-bold text-jo-muted">· {lv.total} lessons · {lv.line}</span></h2>
            {list.length < lv.total && <p className="mb-0 mt-1 text-sm text-jo-muted">{list.length} of {lv.total} ready, more every week.</p>}
            <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
              {list.map((e) => {
                const l = e.langs.includes(lang) ? lang : "en";
                return (
                  <li key={e.id}>
                    <Link to={lessonPath(e.level, e.number, l)} className="block rounded-xl bg-white px-4 py-3 no-underline">
                      <span className="text-xs font-bold text-jo-muted">{e.code} · Lesson {e.number}{e.video.en ? " · video" : ""}</span>
                      <span className="block font-extrabold text-jo-navy">{e.title.en}</span>
                      <span className="block font-jp text-sm text-jo-muted">{e.title.ja}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
