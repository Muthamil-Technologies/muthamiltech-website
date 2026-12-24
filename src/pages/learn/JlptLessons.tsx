import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { JoinGroupCard } from "../../components/jo/JoinGroupCard";
import { LANGS, LEVELS, isLang, lessonPath, loadIndex, parseCode, type IndexEntry, type Level } from "./jlptLessonData";

// japanone.app/learn/lessons (and /vi/learn/lessons …): every JLPT lesson N5–N1, open to everyone, with its lesson code.
// N5 and N4 also in 7 more languages.
export function JlptLessons() {
  const { lang: rawLang } = useParams();
  const lang = isLang(rawLang) ? rawLang : "en";
  const [index, setIndex] = useState<IndexEntry[]>([]);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level>(() => (LEVELS.find((l) => `#${l.level}` === location.hash)?.level ?? "N5"));
  const go = useNavigate();
  useEffect(() => { loadIndex().then(setIndex); }, []);

  // One box: a lesson code (J1N501) opens that lesson; any other text searches titles, grammar and kanji in all levels.
  const q = query.trim().toLowerCase();
  const hits = q ? index.filter((e) => [e.code, e.title.en, e.title.ja, e.situation, ...e.grammar, ...e.kanji].join(" ").toLowerCase().includes(q)) : [];
  function find(e: React.FormEvent) {
    e.preventDefault();
    const c = parseCode(query);
    if (c && index.some((x) => x.level.toLowerCase() === c.level && x.number === c.n)) go(lessonPath(c.level, c.n, lang));
    else if (hits.length === 1) go(lessonPath(hits[0].level, hits[0].number, hits[0].langs.includes(lang) ? lang : "en"));
  }
  const card = (e: IndexEntry) => (
    <li key={e.id}>
      <Link to={lessonPath(e.level, e.number, e.langs.includes(lang) ? lang : "en")} className="lift block h-full rounded-xl bg-white px-4 py-3 no-underline">
        <span className="text-xs font-bold text-jo-muted">{e.code} · {e.level} Lesson {e.number}{e.free ? " · free" : ""}{e.video.en ? " · video" : ""}</span>
        <span className="block font-extrabold text-jo-navy">{e.title.en}</span>
        <span className="block font-jp text-sm text-jo-muted" lang="ja">{e.title.ja}</span>
      </Link>
    </li>
  );
  const lv = LEVELS.find((l) => l.level === level)!;
  const list = index.filter((e) => e.level === level);

  return (
    <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">JLPT lessons, N5 to N1</h1>
      <p className="m-0 text-lg leading-relaxed text-jo-muted">
        {index.length || 300}+ lessons, each with its video, the words, kanji and grammar, a conversation and a quiz. Lessons 1 to 5 of each level are open to all; a free account opens the rest. Every video shows a lesson code: type it here.
      </p>

      <form onSubmit={find} role="search" className="mt-6 rounded-[22px] bg-jo-navy p-5 text-white sm:p-6">
        <label className="flex flex-col gap-1.5 font-bold">
          Search lessons or type a lesson code
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="J1N501, ばかりか, restaurant, 駅…" type="search"
            className="rounded-xl border-0 bg-white px-4 py-2.5 text-lg font-bold text-jo-navy placeholder:font-semibold placeholder:text-jo-faint" />
        </label>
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

      {q ? (
        <section className="mt-8" aria-live="polite">
          <h2 className="m-0 text-2xl font-black">{hits.length} lesson{hits.length === 1 ? "" : "s"} found</h2>
          {hits.length === 0 && <p className="text-jo-muted">Nothing matches. Try a grammar point (〜ながら), a kanji, a topic in English, or a code like J1N214.</p>}
          <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">{hits.slice(0, 60).map(card)}</ol>
        </section>
      ) : (
        <>
          <nav aria-label="Levels" className="sticky top-[64px] z-10 -mx-4 mt-8 flex gap-2 overflow-x-auto bg-jo-cream px-4 py-3 font-bold sm:mx-0 sm:px-0">
            {LEVELS.map((l) => (
              <button key={l.level} type="button" aria-pressed={l.level === level}
                onClick={() => { setLevel(l.level); history.replaceState(null, "", `#${l.level}`); }}
                className={`shrink-0 rounded-full px-5 py-2 ${l.level === level ? "bg-jo-navy text-white" : "bg-white text-jo-navy"}`}>
                {l.level} <span className="font-semibold opacity-70">· {l.total}</span>
              </button>
            ))}
          </nav>
          <section className="mt-4">
            <h2 className="m-0 text-2xl font-black">JLPT {lv.level} <span className="text-base font-bold text-jo-muted">· {lv.total} lessons · {lv.line}</span></h2>
            {index.length > 0 && list.length < lv.total && <p className="mb-0 mt-1 text-sm text-jo-muted">{list.length} of {lv.total} online, the rest are being written.</p>}
            {index.length === 0 && <p className="text-jo-muted">Loading lessons…</p>}
            <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">{list.map(card)}</ol>
          </section>
        </>
      )}
    </div>
  );
}
