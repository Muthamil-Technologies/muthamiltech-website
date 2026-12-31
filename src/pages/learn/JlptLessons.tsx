import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { JoinGroupCard } from "../../components/jo/JoinGroupCard";
import { LANGS, LEVELS, isLang, lessonPath, loadIndex, parseCode, situationIn, titleIn, videoIn, type IndexEntry, type Level } from "./jlptLessonData";
import { useAuth } from "../../lib/auth";
import { t } from "./jlptUi";

// japanone.app/learn/lessons (and /vi/learn/lessons …): every JLPT lesson N5–N1, open to everyone, with its lesson code.
// N5 and N4 also in 7 more languages.
export function JlptLessons() {
  const { lang: rawLang } = useParams();
  const lang = isLang(rawLang) ? rawLang : "en";
  const { session } = useAuth();
  const [index, setIndex] = useState<IndexEntry[]>([]);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level>(() => (LEVELS.find((l) => `#${l.level}` === location.hash)?.level ?? "N5"));
  const go = useNavigate();
  useEffect(() => { loadIndex().then(setIndex); }, []);

  // One box: a lesson code (J1N501) opens that lesson; any other text searches titles, grammar and kanji in all levels.
  const q = query.trim().toLowerCase();
  const hits = q ? index.filter((e) => [e.code, e.title.en, titleIn(e, lang), e.title.ja, e.situation, situationIn(e, lang), ...e.grammar, ...e.kanji].join(" ").toLowerCase().includes(q)) : [];
  function find(e: React.FormEvent) {
    e.preventDefault();
    const c = parseCode(query);
    if (c && index.some((x) => x.level.toLowerCase() === c.level && x.number === c.n)) go(lessonPath(c.level, c.n, lang));
    else if (hits.length === 1) go(lessonPath(hits[0].level, hits[0].number, hits[0].langs.includes(lang) ? lang : "en"));
  }
  const card = (e: IndexEntry) => (
    <li key={e.id}>
      <Link to={lessonPath(e.level, e.number, e.langs.includes(lang) ? lang : "en")} className="lift block h-full rounded-xl bg-white px-4 py-3 no-underline">
        <span className="text-xs font-bold text-jo-muted">{e.code} · {e.level} {t(lang, "lesson", { n: e.number })}{videoIn(e, lang, !!session) ? ` · ${t(lang, "video")}` : ""}</span>
        <span className="block font-extrabold text-jo-navy">{e.langs.includes(lang) ? titleIn(e, lang) : e.title.en}</span>
        <span className="block font-jp text-sm text-jo-muted" lang="ja">{e.title.ja}</span>
      </Link>
    </li>
  );
  const lv = LEVELS.find((l) => l.level === level)!;
  const list = index.filter((e) => e.level === level);

  return (
    <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">{t(lang, "listTitle")}</h1>
      <p className="m-0 text-lg leading-relaxed text-jo-muted">
        {t(lang, "listIntro", { n: index.length || 300 })}
      </p>

      <form onSubmit={find} role="search" className="mt-6 rounded-[22px] bg-jo-navy p-5 text-white sm:p-6">
        <label className="flex flex-col gap-1.5 font-bold">
          {t(lang, "searchLabel")}
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t(lang, "placeholder")} type="search"
            className="rounded-xl border-0 bg-white px-4 py-2.5 text-lg font-bold text-jo-navy placeholder:font-semibold placeholder:text-jo-faint" />
        </label>
      </form>

      <nav aria-label={t(lang, "language")} className="mt-6 flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <Link key={l.id} to={l.id === "en" ? "/learn/lessons" : `/${l.id}/learn/lessons`} lang={l.id}
            className={`rounded-full px-4 py-1.5 font-bold no-underline ${l.id === lang ? "bg-jo-navy text-white" : "bg-white text-jo-navy"}`}>
            {l.name}
          </Link>
        ))}
      </nav>
      {lang !== "en" && <p className="mb-0 mt-3 text-sm text-jo-muted">{t(lang, "langNote")}</p>}

      <div className="mt-6"><JoinGroupCard /></div>

      {q ? (
        <section className="mt-8" aria-live="polite">
          <h2 className="m-0 text-2xl font-black">{hits.length === 1 ? t(lang, "found1") : t(lang, "found", { n: hits.length })}</h2>
          {hits.length === 0 && <p className="text-jo-muted">{t(lang, "nothing")}</p>}
          <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">{hits.slice(0, 60).map(card)}</ol>
        </section>
      ) : (
        <>
          <nav aria-label={t(lang, "levels")} className="sticky top-[64px] z-10 -mx-4 mt-8 flex gap-2 overflow-x-auto bg-jo-cream px-4 py-3 font-bold sm:mx-0 sm:px-0">
            {LEVELS.map((l) => (
              <button key={l.level} type="button" aria-pressed={l.level === level}
                onClick={() => { setLevel(l.level); history.replaceState(null, "", `#${l.level}`); }}
                className={`shrink-0 rounded-full px-5 py-2 ${l.level === level ? "bg-jo-navy text-white" : "bg-white text-jo-navy"}`}>
                {l.level} <span className="font-semibold opacity-70">· {l.total}</span>
              </button>
            ))}
          </nav>
          <section className="mt-4">
            <h2 className="m-0 text-2xl font-black">JLPT {lv.level} <span className="text-base font-bold text-jo-muted">· {t(lang, "lessons", { n: lv.total })} · {t(lang, lv.level)}</span></h2>
            {index.length > 0 && list.length < lv.total && <p className="mb-0 mt-1 text-sm text-jo-muted">{t(lang, "onlineOf", { n: list.length, t: lv.total })}</p>}
            {index.length === 0 && <p className="text-jo-muted">{t(lang, "loadingLessons")}</p>}
            <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">{list.map(card)}</ol>
          </section>
        </>
      )}
    </div>
  );
}
