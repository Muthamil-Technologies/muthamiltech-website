import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { PrintBrand } from "../../components/jo/PrintBrand";
import { JoinGroupCard } from "../../components/jo/JoinGroupCard";
import { useAuth } from "../../lib/auth";
import { LANGS, isLang, lessonPath, loadIndex, loadLesson, newestOpen, onYouTube, opensOn, situationIn, titleIn, videoIn, type IndexEntry, type Lesson } from "./jlptLessonData";
import { t } from "./jlptUi";

// japanone.app/learn/n5/1, /vi/learn/n5/1 … : one JLPT lesson, for signed-in learners (others see title + video + sign-in): its YouTube video (id from the
// lesson package index), words, kanji, grammar, conversation and quiz, in the chosen language (Japanese is the same in
// all). After sign-in the PDF button opens the print dialog (Save as PDF) for this page.

// 2026-12-30 (user): videos of lessons 1-5 (free) play without sign-in; from lesson 6 the video needs a free account.
// The lesson's own video; before it is out: when it comes, and the newest open lesson of the same level to watch now.
function LessonVideo({ entry, sameLevel, lang, signedIn }: { entry: IndexEntry; sameLevel: IndexEntry[]; lang: string; signedIn: boolean }) {
  const may = (x: IndexEntry) => signedIn || x.free;
  const out = videoIn(entry, lang);
  const own = may(entry) ? out : undefined;
  const newest = newestOpen(sameLevel, lang);
  const e = own ? entry : newestOpen(sameLevel.filter(may), lang);
  const v = own ?? (e && videoIn(e, lang));
  const day = opensOn(entry, lang);
  const first = sameLevel.find((x) => x.number === 1);
  const firstDay = first && opensOn(first, lang);
  return (
    <section className="overflow-hidden rounded-[22px] bg-jo-navy text-white print:hidden">
      {!own && (
        <div className="p-6">
          <p className="m-0 text-xl font-extrabold">{out ? t(lang, "signUpTitle") : day ? t(lang, "videoOn", { d: day }) : t(lang, "videoSoon")}</p>
          {e ? (
            <p className="mb-0 mt-1.5 leading-relaxed text-[#d9e1ec]">
              {t(lang, e === newest ? "newestNow" : "watchFree", { level: e.level })}{" "}
              <Link to={lessonPath(e.level, e.number, e.langs.includes(lang) ? lang : "en")} className="font-bold text-jo-yellow">{e.code} · {titleIn(e, lang)}</Link>
            </p>
          ) : firstDay && entry.number !== 1 ? (
            <p className="mb-0 mt-1.5 leading-relaxed text-[#d9e1ec]">{t(lang, "firstOn", { level: entry.level, d: firstDay })}</p>
          ) : null}
        </div>
      )}
      {v && e && (
        <div className="aspect-video">
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${v}`} title={`${e.code} ${titleIn(e, lang)}`}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
        </div>
      )}
    </section>
  );
}

function Sheet({ lesson }: { lesson: Lesson }) {
  const { enabled, session } = useAuth();
  const { pathname } = useLocation();
  return (
    <section className="rounded-[22px] bg-white p-6 sm:p-7 print:hidden">
      <strong className="text-xl font-extrabold">{t(lesson.lang, "sheetTitle")}</strong>
      <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">{t(lesson.lang, "sheetBody")}</p>
      {!enabled ? (
        <p className="m-0 text-jo-muted">{t(lesson.lang, "sheetSoon")}</p>
      ) : session ? (
        <button type="button" onClick={() => print()}
          className="rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white disabled:opacity-60">
          {t(lesson.lang, "download")}
        </button>
      ) : (
        <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="inline-block rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white no-underline">
          {t(lesson.lang, "signInPdf")}
        </Link>
      )}
    </section>
  );
}

// 2026-12-26: the lesson files store the right answer first, so the options are shown in a mixed order:
// the same order every visit (seeded by the question), different from question to question (as in the app).
function mixed(q: Lesson["quiz"][number]) {
  let seed = 17;
  for (const ch of `${q.q}|${q.options.join("|")}`) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  seed = seed || 1;
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

function Quiz({ lesson: raw }: { lesson: Lesson }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const lesson = useMemo(() => ({ ...raw, quiz: raw.quiz.map(mixed) }), [raw]);
  const score = lesson.quiz.filter((q, i) => picked[i] === q.answer).length;
  return (
    <section className="rounded-[22px] bg-white p-6 sm:p-7">
      <h2 className="m-0 text-2xl font-black">{t(lesson.lang, "quiz")}</h2>
      <ol className="m-0 mt-4 flex list-none flex-col gap-5 p-0">
        {lesson.quiz.map((q, i) => (
          <li key={i}>
            <p className="m-0 font-bold leading-relaxed">{i + 1}. {q.q}</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {q.options.map((o, k) => {
                const chosen = picked[i] === k, done = picked[i] !== undefined;
                const tone = done && k === q.answer ? "border-green-600 bg-green-50" : chosen ? "border-red-500 bg-red-50" : "border-gray-200 bg-white";
                return (
                  <button key={k} type="button" disabled={done} onClick={() => setPicked({ ...picked, [i]: k })}
                    className={`rounded-xl border-2 px-4 py-2.5 text-left font-semibold ${tone}`}>
                    {"ABCD"[k]}. {o}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      {Object.keys(picked).length === lesson.quiz.length && (
        <p className="mb-0 mt-5 text-lg font-extrabold">{t(lesson.lang, "score", { s: score, t: lesson.quiz.length })}</p>
      )}
    </section>
  );
}

export function JlptLesson() {
  const { level = "n5", n = "1", lang: rawLang } = useParams();
  const lang = isLang(rawLang) ? rawLang : "en";
  const num = Number(n);
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined);
  const [index, setIndex] = useState<IndexEntry[]>([]);
  const { ready, enabled, session } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { loadIndex().then(setIndex); }, []);
  const found = index.find((e) => e.level.toLowerCase() === level.toLowerCase() && e.number === num);
  const free = found?.free ?? false;
  // 2026-12-25: every lesson asks for sign-in (lessons 1-5 too); free = only where the file is kept.
  const locked = !!found && ready && !session;
  useEffect(() => {
    setLesson(undefined);
    window.scrollTo(0, 0);
    if (!found || !ready || locked) return;
    const get = (l: string) => loadLesson(level, num, l, free);
    get(lang).then((l) => (l || lang === "en" ? l : get("en"))).then(setLesson);
  }, [level, num, lang, found, free, ready, locked]);

  const entry = index.find((e) => e.level.toLowerCase() === level.toLowerCase() && e.number === num);
  const sameLevel = index.filter((e) => e.level.toLowerCase() === level.toLowerCase());
  const prev = sameLevel.find((e) => e.number === num - 1), next = sameLevel.find((e) => e.number === num + 1);
  const shown = lesson?.lang ?? lang;
  const link = (e: IndexEntry) => lessonPath(e.level, e.number, e.langs.includes(shown) ? shown : "en");
  const list = shown === "en" ? "/learn/lessons" : `/${shown}/learn/lessons`;

  if (index.length > 0 && !found)
    return (
      <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
        <h1 className="mt-0 text-[32px] font-black">{t(lang, "notFound")}</h1>
        <p className="text-jo-muted">{t(lang, "notOnline")}</p>
        <Link to={lang === "en" ? "/learn/lessons" : `/${lang}/learn/lessons`} className="font-bold">{t(lang, "allLessons")} →</Link>
      </div>
    );
  if (locked && found) {
    return (
      <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-14 sm:px-6">
        <header>
          <p className="m-0 font-extrabold tracking-wide text-jo-muted">{found.code} · JLPT {found.level} · {t(lang, "lesson", { n: found.number })}</p>
          {found.free && onYouTube(found) && <p className="mb-0 mt-1 text-sm leading-relaxed text-jo-muted">{t(lang, "codeNote", { code: found.code, level: found.level, n: found.number })}</p>}
          <h1 className="mb-2 mt-1 text-[36px] font-black leading-tight sm:text-[44px]">{titleIn(found, lang)}</h1>
          <p className="m-0 font-jp text-2xl font-bold" lang="ja">{found.title.ja}</p>
          <p className="mb-0 mt-3 text-lg leading-relaxed text-jo-muted">{situationIn(found, lang)}</p>
        </header>
        <LessonVideo entry={found} sameLevel={sameLevel} lang={lang} signedIn={false} />
        <section className="rounded-[22px] bg-jo-navy p-6 text-white sm:p-8">
          <strong className="text-2xl font-black">{t(lang, "signUpTitle")}</strong>
          <p className="mb-0 mt-2 leading-relaxed text-[#d9e1ec]">
            {t(lang, "grammar")}: <span className="font-jp font-bold text-white">{found.grammar.join(" · ")}</span>
            {found.kanji.length > 0 && <> · {t(lang, "kanji")}: <span className="font-jp font-bold text-white">{found.kanji.join(" ")}</span></>}
          </p>
          <p className="mb-5 mt-2 leading-relaxed text-[#d9e1ec]">
            {t(lang, "signUpBody")}
          </p>
          {enabled ? (
            <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="inline-block rounded-full bg-jo-yellow px-6 py-3 font-bold text-jo-navy no-underline">{t(lang, "signUpBtn")}</Link>
          ) : (
            <p className="m-0 font-bold text-jo-yellow">{t(lang, "accountsSoon")}</p>
          )}
        </section>
        <nav className="flex flex-wrap justify-between gap-3 font-bold">
          <Link to={lang === "en" ? "/learn/lessons" : `/${lang}/learn/lessons`}>{t(lang, "allLessons")}</Link>
        </nav>
      </div>
    );
  }
  if (lesson === undefined) return <div className="mx-auto max-w-[860px] px-4 py-14 text-jo-muted sm:px-6">{t(lang, "loading")}</div>;
  if (lesson === null)
    return (
      <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
        <h1 className="mt-0 text-[32px] font-black">{t(lang, "notFound")}</h1>
        <p className="text-jo-muted">{t(lang, "notOnline")}</p>
        <Link to={lang === "en" ? "/learn/lessons" : `/${lang}/learn/lessons`} className="font-bold">{t(lang, "allLessons")} →</Link>
      </div>
    );

  // Related: same level, sharing kanji with this lesson (most shared first), else the next lessons.
  const related = entry
    ? sameLevel.filter((e) => e.number !== num).map((e) => ({ e, n: e.kanji.filter((k) => entry.kanji.includes(k)).length }))
        .sort((a, b) => b.n - a.n || Math.abs(a.e.number - num) - Math.abs(b.e.number - num)).slice(0, 3).map((x) => x.e)
    : [];
  const romaji = lesson.words.some((w) => w.romaji);
  const nav = (
    <nav className="flex flex-wrap justify-between gap-3 font-bold">
      {prev ? <Link to={link(prev)}>← {prev.code}: {titleIn(prev, shown)}</Link> : <span />}
      <Link to={list}>{t(shown, "allLessons")}</Link>
      {next ? <Link to={link(next)}>{next.code}: {titleIn(next, shown)} →</Link> : <span />}
    </nav>
  );
  return (
    <div className="print-brand mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-14 sm:px-6 print:py-2" lang={shown}>
      <PrintBrand />
      <header>
        <p className="m-0 font-extrabold tracking-wide text-jo-muted">{lesson.code} · JLPT {lesson.level} · {t(shown, "lesson", { n: lesson.number })}</p>
          {entry && onYouTube(entry) && <p className="mb-0 mt-1 text-sm leading-relaxed text-jo-muted">{t(shown, "codeNote", { code: lesson.code, level: lesson.level, n: lesson.number })}</p>}
        <h1 className="mb-2 mt-1 text-[36px] font-black leading-tight sm:text-[44px]">{lesson.title.en}</h1>
        <p className="m-0 font-jp text-2xl font-bold" lang="ja">{lesson.title.ja}</p>
        <p className="mb-0 mt-3 text-lg leading-relaxed text-jo-muted">{lesson.situation.en} {lesson.hook}</p>
      </header>

      {entry && entry.langs.length > 1 && (
        <nav aria-label={t(shown, "language")} className="flex flex-wrap gap-2">
          {LANGS.filter((l) => entry.langs.includes(l.id)).map((l) => (
            <Link key={l.id} to={lessonPath(lesson.level, lesson.number, l.id)} lang={l.id}
              className={`rounded-full px-3.5 py-1 text-sm font-bold no-underline ${l.id === shown ? "bg-jo-navy text-white" : "bg-white text-jo-navy"}`}>
              {l.name}
            </Link>
          ))}
        </nav>
      )}
      {lesson.translation && lesson.translation.coverage < 1 && (
        <p className="m-0 text-sm text-jo-muted">{t(shown, "aiNote")}</p>
      )}

      {entry && <LessonVideo entry={entry} sameLevel={sameLevel} lang={shown} signedIn />}

      <JoinGroupCard />

      <section className="rounded-[22px] bg-white p-6 sm:p-7">
        <h2 className="m-0 text-2xl font-black">{t(shown, "words")}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <tbody>
              {lesson.words.map((w) => (
                <tr key={w.ja + w.en} className="border-t border-gray-100">
                  <td className="py-2 pr-3 text-2xl">{w.pic}</td>
                  <td className="w-1/2 py-2 pr-4 sm:w-auto print:w-auto"><span className="font-jp text-xl font-bold">{w.ja}</span>{w.kana !== w.ja && <span className="block font-jp text-sm text-jo-muted">{w.kana}</span>}
                    {/* phone: romaji under the word, so the Japanese is not squeezed to one letter per line */}
                    {w.romaji && <span className="block text-sm text-jo-muted sm:hidden print:hidden">{w.romaji}</span>}</td>
                  {romaji && <td className="hidden py-2 pr-4 text-jo-muted sm:table-cell print:table-cell">{w.romaji}</td>}
                  <td className="py-2">{w.en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {lesson.kanji.length > 0 && (
        <section className="rounded-[22px] bg-white p-6 sm:p-7">
          <h2 className="m-0 text-2xl font-black">{t(shown, "kanji")}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {lesson.kanji.map((k) => (
              <div key={k.char} className="flex gap-4 rounded-2xl border border-gray-100 p-4">
                <span className="font-jp text-6xl font-bold leading-none">{k.char}</span>
                <div>
                  <p className="m-0 font-extrabold">{k.en}</p>
                  <p className="m-0 mt-1 font-jp text-sm text-jo-muted">音 {k.on.join("、") || "—"} · 訓 {k.kun.join("、") || "—"}</p>
                  <ul className="m-0 mt-2 list-none p-0 text-sm">
                    {k.examples.map(([w, r, en]) => <li key={w}><span className="font-jp font-bold">{w}</span> <span className="font-jp text-jo-muted">{r}</span> · {en}</li>)}
                  </ul>
                </div>
              </div>
            ))}
          </div>
          <p className="mb-0 mt-3 text-xs text-jo-muted">{t(shown, "stroke")}</p>
        </section>
      )}

      <section className="rounded-[22px] bg-white p-6 sm:p-7">
        <h2 className="m-0 text-2xl font-black">{t(shown, "grammar")}</h2>
        {lesson.grammar.map((g) => (
          <div key={g.pattern} className="mt-5">
            <p className="m-0 inline-block rounded-xl bg-[#fdf3d0] px-4 py-2 font-jp text-xl font-black">{g.pattern}</p>
            <p className="mb-2 mt-2 leading-relaxed">{g.en}</p>
            <ul className="m-0 list-none p-0">
              {g.examples.map(([ja, ro, en]) => (
                <li key={ja} className="border-t border-gray-100 py-2"><span className="font-jp text-lg font-bold">{ja}</span><span className="block text-sm text-jo-muted">{ro ? `${ro} · ` : ""}{en}</span></li>
              ))}
            </ul>
            {g.tip && <p className="mb-0 mt-2 font-jp text-sm font-bold text-jo-muted">{t(shown, "tip")}: {g.tip}</p>}
          </div>
        ))}
      </section>

      <section className="rounded-[22px] bg-white p-6 sm:p-7">
        <h2 className="m-0 text-2xl font-black">{t(shown, "conversation")}</h2>
        {lesson.dialogue.head && <p className="mb-0 mt-1 text-jo-muted">{lesson.dialogue.head}</p>}
        <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
          {lesson.dialogue.lines.map((l, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-24 shrink-0 font-jp font-extrabold">{lesson.dialogue.cast[l.who]?.name}</span>
              <span><span className="font-jp text-lg">{l.ja}</span><span className="block text-sm text-jo-muted">{l.en}</span></span>
            </li>
          ))}
        </ul>
        {lesson.dialogue.yourTurn && <p className="mb-0 mt-4 rounded-xl bg-gray-50 p-4"><strong>{lesson.dialogue.yourTurn.en}</strong><span className="mt-1 block font-jp">{lesson.dialogue.yourTurn.model}</span></p>}
      </section>

      <Quiz lesson={lesson} />
      <Sheet lesson={lesson} />

      {related.length > 0 && (
        <section>
          <h2 className="m-0 text-xl font-black">{t(shown, "related")}</h2>
          <ul className="m-0 mt-3 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-3">
            {related.map((e) => (
              <li key={e.id}><Link to={link(e)} className="lift block h-full rounded-xl bg-white px-4 py-3 no-underline">
                <span className="text-xs font-bold text-jo-muted">{e.code}</span>
                <span className="block font-extrabold text-jo-navy">{titleIn(e, shown)}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      {nav}
      {lesson.draft && <p className="m-0 text-xs text-jo-muted">{t(shown, "draft")}</p>}
    </div>
  );
}
