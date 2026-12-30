import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { lessonPath, parseCode } from "./jlptLessonData";

// japanone.app/pdf/J1N506 (or .pdf): the link we send when someone comments a lesson code. PDFs of lessons 1-5 are open
// static files (public/pdf). From lesson 6 (user 2026-12-30) this page asks for the free sign-in, then gets the file
// from the private bucket "lesson-sheets". It lives under /learn so the way back after sign-in is the same as for lessons.
export function PdfLink() {
  const { file = "" } = useParams();
  return <Navigate to={`/learn/pdf/${file.replace(/\.pdf$/i, "").toUpperCase()}`} replace />;
}

export function LessonPdf() {
  const { code: raw = "" } = useParams();
  const code = raw.toUpperCase();
  const c = parseCode(code);
  const open = !!c && c.n <= 5;
  const { ready, session } = useAuth();
  const { pathname } = useLocation();
  const [file, setFile] = useState<{ code: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!c || open || !session || !supabase) return;
    let url: string | null = null, gone = false;
    supabase.storage.from("lesson-sheets").download(`${code}.pdf`).then(({ data }) => {
      if (gone) return;
      url = data ? URL.createObjectURL(new Blob([data], { type: "application/pdf" })) : null;
      setFile({ code, url });
    });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, session?.user.id]);
  const btn = "inline-block rounded-full bg-jo-yellow px-6 py-3 font-bold text-jo-navy no-underline";
  const got = file?.code === code ? file : null;
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-4 py-14 sm:px-6">
      <h1 className="m-0 text-[36px] font-black leading-tight sm:text-[44px]">{c ? `Your PDF: ${code}` : "PDF not found"}</h1>
      <section className="rounded-[22px] bg-jo-navy p-6 text-white sm:p-8">
        {!c ? (
          <p className="m-0 leading-relaxed">Check the lesson code. It looks like this: J1N501.</p>
        ) : open ? (
          <a href={`/pdf/${code}.pdf`} className={btn}>Open the PDF</a>
        ) : !ready ? (
          <p className="m-0">Loading…</p>
        ) : !session ? (
          <>
            <strong className="text-2xl font-black">Sign in free to get your PDF</strong>
            <p className="mb-5 mt-2 leading-relaxed text-[#d9e1ec]">All the words, the grammar steps, the kanji readings and the conversation of JLPT N{code[3]} lesson {c.n}. Your free account opens every lesson too.</p>
            <Link to={`/login?next=${encodeURIComponent(pathname)}`} className={btn}>Sign in free</Link>
          </>
        ) : !got ? (
          <p className="m-0">Loading…</p>
        ) : got.url ? (
          <a href={got.url} download={`JapanOne_${code}.pdf`} className={btn}>Download the PDF</a>
        ) : (
          <p className="m-0 leading-relaxed">This PDF isn't ready yet. Please try again later.</p>
        )}
      </section>
      <nav className="flex flex-wrap justify-between gap-3 font-bold">
        {c && <Link to={lessonPath(c.level, c.n)}>Go to lesson {code}</Link>}
        <Link to="/learn/lessons">All lessons</Link>
      </nav>
    </div>
  );
}
