import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { JoinGroupCard } from "../../components/jo/JoinGroupCard";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { LANGS, isLang, lessonPath, loadIndex, loadLesson, type IndexEntry, type Lesson } from "./jlptLessonData";

// japanone.app/learn/n5/1, /vi/learn/n5/1 … : one JLPT lesson, open to everyone: its YouTube video (id from the
// lesson package index), words, kanji, grammar, conversation and quiz, in the chosen language (Japanese is the same in
// all). The PDF sheet comes after sign-in (private Supabase Storage bucket "lesson-sheets", short-lived signed link).
const SHEETS_BUCKET = "lesson-sheets";

function Sheet({ lesson }: { lesson: Lesson }) {
  const { enabled, session } = useAuth();
  const { pathname } = useLocation();
  const [state, setState] = useState<"idle" | "busy" | "missing">("idle");
  async function download() {
    if (!supabase) return;
    setState("busy");
    const { data, error } = await supabase.storage.from(SHEETS_BUCKET).createSignedUrl(`${lesson.id}.pdf`, 300);
    if (error || !data) { setState("missing"); return; }
    setState("idle");
    window.open(data.signedUrl, "_blank", "noopener");
  }
  return (
    <section className="rounded-[22px] bg-white p-6 sm:p-7">
      <strong className="text-xl font-extrabold">Printable sheet (PDF)</strong>
      <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">All the words, kanji, grammar, the conversation and the quiz from this lesson in one PDF, to print or keep on your phone.</p>
      {!enabled ? (
        <p className="m-0 text-jo-muted">PDF sheets come with a JapanOne account, opening soon.</p>
      ) : session ? (
        <button type="button" onClick={download} disabled={state === "busy"}
          className="rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white disabled:opacity-60">
          {state === "busy" ? "Preparing…" : "Download the PDF"}
        </button>
      ) : (
        <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="inline-block rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white no-underline">
          Sign in to download the PDF
        </Link>
      )}
      {state === "missing" && <p className="mb-0 mt-3 text-jo-muted">This sheet isn't ready yet. Please try again on the lesson day.</p>}
    </section>
  );
}

function Quiz({ lesson }: { lesson: Lesson }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const score = lesson.quiz.filter((q, i) => picked[i] === q.answer).length;
  return (
    <section className="rounded-[22px] bg-white p-6 sm:p-7">
      <h2 className="m-0 text-2xl font-black">Quiz</h2>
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
        <p className="mb-0 mt-5 text-lg font-extrabold">Your score: {score} / {lesson.quiz.length}</p>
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
  const locked = !!found && !free && ready && !session;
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
        <h1 className="mt-0 text-[32px] font-black">Lesson not found</h1>
        <p className="text-jo-muted">This lesson isn't online yet. Check the lesson list.</p>
        <Link to="/learn/lessons" className="font-bold">All lessons →</Link>
      </div>
    );
  if (locked && found) {
    const v = found.video.en;
    return (
      <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-14 sm:px-6">
        <header>
          <p className="m-0 font-extrabold tracking-wide text-jo-muted">{found.code} · JLPT {found.level} · Lesson {found.number}</p>
          <h1 className="mb-2 mt-1 text-[36px] font-black leading-tight sm:text-[44px]">{found.title.en}</h1>
          <p className="m-0 font-jp text-2xl font-bold" lang="ja">{found.title.ja}</p>
          <p className="mb-0 mt-3 text-lg leading-relaxed text-jo-muted">{found.situation}</p>
        </header>
        {v && (
          <div className="aspect-video overflow-hidden rounded-[22px] bg-jo-navy">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${v}`} title={`${found.code} ${found.title.en}`}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
          </div>
        )}
        <section className="rounded-[22px] bg-jo-navy p-6 text-white sm:p-8">
          <strong className="text-2xl font-black">Sign up free to open this lesson</strong>
          <p className="mb-0 mt-2 leading-relaxed text-[#d9e1ec]">
            Grammar: <span className="font-jp font-bold text-white">{found.grammar.join(" · ")}</span>
            {found.kanji.length > 0 && <> · Kanji: <span className="font-jp font-bold text-white">{found.kanji.join(" ")}</span></>}
          </p>
          <p className="mb-5 mt-2 leading-relaxed text-[#d9e1ec]">
            With a free JapanOne account you get every lesson N5 to N1: the words, kanji, grammar, conversation, quiz and PDF, in your language. Lessons 1 to 5 of each level are open to try.
          </p>
          {enabled ? (
            <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="inline-block rounded-full bg-jo-yellow px-6 py-3 font-bold text-jo-navy no-underline">Sign up free</Link>
          ) : (
            <p className="m-0 font-bold text-jo-yellow">Accounts open soon.</p>
          )}
        </section>
        <nav className="flex flex-wrap justify-between gap-3 font-bold">
          <Link to={lessonPath(found.level, 1)}>Try lesson 1 of {found.level} free</Link>
          <Link to="/learn/lessons">All lessons</Link>
        </nav>
      </div>
    );
  }
  if (lesson === undefined) return <div className="mx-auto max-w-[860px] px-4 py-14 text-jo-muted sm:px-6">Loading…</div>;
  if (lesson === null)
    return (
      <div className="mx-auto max-w-[860px] px-4 py-14 sm:px-6">
        <h1 className="mt-0 text-[32px] font-black">Lesson not found</h1>
        <p className="text-jo-muted">This lesson isn't online yet. Check the lesson list.</p>
        <Link to="/learn/lessons" className="font-bold">All lessons →</Link>
      </div>
    );

  // Related: same level, sharing kanji with this lesson (most shared first), else the next lessons.
  const related = entry
    ? sameLevel.filter((e) => e.number !== num).map((e) => ({ e, n: e.kanji.filter((k) => entry.kanji.includes(k)).length }))
        .sort((a, b) => b.n - a.n || Math.abs(a.e.number - num) - Math.abs(b.e.number - num)).slice(0, 3).map((x) => x.e)
    : [];
  const video = entry?.video[shown] ?? entry?.video.en;
  const romaji = lesson.words.some((w) => w.romaji);
  const nav = (
    <nav className="flex flex-wrap justify-between gap-3 font-bold">
      {prev ? <Link to={link(prev)}>← {prev.code}: {prev.title.en}</Link> : <span />}
      <Link to={list}>All lessons</Link>
      {next ? <Link to={link(next)}>{next.code}: {next.title.en} →</Link> : <span />}
    </nav>
  );
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-14 sm:px-6" lang={shown}>
      <header>
        <p className="m-0 font-extrabold tracking-wide text-jo-muted">{lesson.code} · JLPT {lesson.level} · Lesson {lesson.number}</p>
        <h1 className="mb-2 mt-1 text-[36px] font-black leading-tight sm:text-[44px]">{lesson.title.en}</h1>
        <p className="m-0 font-jp text-2xl font-bold" lang="ja">{lesson.title.ja}</p>
        <p className="mb-0 mt-3 text-lg leading-relaxed text-jo-muted">{lesson.situation.en} {lesson.hook}</p>
      </header>

      {entry && entry.langs.length > 1 && (
        <nav aria-label="Language" className="flex flex-wrap gap-2">
          {LANGS.filter((l) => entry.langs.includes(l.id)).map((l) => (
            <Link key={l.id} to={lessonPath(lesson.level, lesson.number, l.id)} lang={l.id}
              className={`rounded-full px-3.5 py-1 text-sm font-bold no-underline ${l.id === shown ? "bg-jo-navy text-white" : "bg-white text-jo-navy"}`}>
              {l.name}
            </Link>
          ))}
        </nav>
      )}
      {lesson.translation && lesson.translation.coverage < 1 && (
        <p className="m-0 text-sm text-jo-muted">AI-assisted translation; a few lines are still in English. Spotted a mistake? Tell us on the contact page.</p>
      )}

      {video ? (
        <div className="aspect-video overflow-hidden rounded-[22px] bg-jo-navy">
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${video}`} title={`${lesson.code} ${lesson.title.en}`}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
        </div>
      ) : (
        <section className="flex flex-col items-center justify-center gap-2 rounded-[22px] bg-jo-navy p-6 text-center text-white">
          <p className="m-0 text-xl font-bold">Watch this lesson on YouTube</p>
          <p className="m-0 text-[#d9e1ec]">Search <strong className="text-jo-yellow">{lesson.code}</strong> on our channel.</p>
        </section>
      )}

      <JoinGroupCard />

      <section className="rounded-[22px] bg-white p-6 sm:p-7">
        <h2 className="m-0 text-2xl font-black">Words</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <tbody>
              {lesson.words.map((w) => (
                <tr key={w.ja + w.en} className="border-t border-gray-100">
                  <td className="py-2 pr-3 text-2xl">{w.pic}</td>
                  <td className="py-2 pr-4"><span className="font-jp text-xl font-bold">{w.ja}</span>{w.kana !== w.ja && <span className="block font-jp text-sm text-jo-muted">{w.kana}</span>}</td>
                  {romaji && <td className="py-2 pr-4 text-jo-muted">{w.romaji}</td>}
                  <td className="py-2">{w.en}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {lesson.kanji.length > 0 && (
        <section className="rounded-[22px] bg-white p-6 sm:p-7">
          <h2 className="m-0 text-2xl font-black">Kanji</h2>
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
          <p className="mb-0 mt-3 text-xs text-jo-muted">Stroke order in the video: KanjiVG (CC BY-SA 3.0).</p>
        </section>
      )}

      <section className="rounded-[22px] bg-white p-6 sm:p-7">
        <h2 className="m-0 text-2xl font-black">Grammar</h2>
        {lesson.grammar.map((g) => (
          <div key={g.pattern} className="mt-5">
            <p className="m-0 inline-block rounded-xl bg-[#fdf3d0] px-4 py-2 font-jp text-xl font-black">{g.pattern}</p>
            <p className="mb-2 mt-2 leading-relaxed">{g.en}</p>
            <ul className="m-0 list-none p-0">
              {g.examples.map(([ja, ro, en]) => (
                <li key={ja} className="border-t border-gray-100 py-2"><span className="font-jp text-lg font-bold">{ja}</span><span className="block text-sm text-jo-muted">{ro ? `${ro} · ` : ""}{en}</span></li>
              ))}
            </ul>
            {g.tip && <p className="mb-0 mt-2 font-jp text-sm font-bold text-jo-muted">Tip: {g.tip}</p>}
          </div>
        ))}
      </section>

      <section className="rounded-[22px] bg-white p-6 sm:p-7">
        <h2 className="m-0 text-2xl font-black">Conversation</h2>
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
          <h2 className="m-0 text-xl font-black">Related lessons</h2>
          <ul className="m-0 mt-3 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-3">
            {related.map((e) => (
              <li key={e.id}><Link to={link(e)} className="lift block h-full rounded-xl bg-white px-4 py-3 no-underline">
                <span className="text-xs font-bold text-jo-muted">{e.code}</span>
                <span className="block font-extrabold text-jo-navy">{e.title.en}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      {nav}
      {lesson.status.startsWith("draft") && <p className="m-0 text-xs text-jo-muted">Draft: this lesson is still being checked.</p>}
    </div>
  );
}
