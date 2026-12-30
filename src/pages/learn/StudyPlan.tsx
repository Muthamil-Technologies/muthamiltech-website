import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PrintBrand } from "../../components/jo/PrintBrand";
import { LEVELS, lessonPath, loadIndex, type IndexEntry, type Level } from "./jlptLessonData";

// japanone.app/learn/study-plan: one JLPT level, one lesson a day, by day number (Day 1 = lesson 1).
// Every 7-day week: days 6 and 7 also have a review. Day 6 reviews that week's days 1–4, day 7 reviews days 5–7.
// Review code: J1N3R01 = N3 review 1. Dates only appear when the learner adds the plan to a calendar from a start day.
type Review = { code: string; n: number; lessons: IndexEntry[] };
type Day = { day: number; lesson: IndexEntry; review?: Review };

const reviewCode = (level: Level, n: number) => `J1${level}R${String(n).padStart(2, "0")}`;

function buildPlan(index: IndexEntry[], level: Level): Day[] {
  const lessons = index.filter((e) => e.level === level).sort((a, b) => a.number - b.number);
  const days: Day[] = lessons.map((lesson, i) => ({ day: i + 1, lesson }));
  let n = 0;
  for (const d of days) {
    const inWeek = ((d.day - 1) % 7) + 1, weekStart = d.day - inWeek + 1;
    if (inWeek !== 6 && inWeek !== 7) continue;
    const [from, to] = inWeek === 6 ? [weekStart, weekStart + 3] : [weekStart + 4, d.day];
    d.review = { code: reviewCode(level, ++n), n, lessons: days.slice(from - 1, to).map((x) => x.lesson) };
  }
  // Last week cut short: the last day's review takes every lesson not yet reviewed (N3 day 90 reviews days 85–90).
  const last = days[days.length - 1];
  if (last) {
    const reviewed = new Set(days.flatMap((d) => d.review?.lessons.map((l) => l.id) ?? []));
    const rest = days.filter((d) => !reviewed.has(d.lesson.id)).map((d) => d.lesson);
    if (rest.length && last.review) last.review.lessons.push(...rest);
    else if (rest.length) last.review = { code: reviewCode(level, ++n), n, lessons: rest };
  }
  return days;
}

const pad = (x: number) => String(x).padStart(2, "0");
// Floating local time (no Z): the event sits at the chosen hour wherever the learner is.
const local = (d: Date, h: number, m = 0) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;

function icsFor(days: Day[], level: Level, start: string, hour: number) {
  const base = new Date(`${start}T00:00:00`);
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JapanOne//Study plan//EN", `X-WR-CALNAME:JapanOne ${level} in ${days.length} days`];
  for (const d of days) {
    const date = new Date(base); date.setDate(base.getDate() + d.day - 1);
    const url = `https://japanone.app${lessonPath(d.lesson.level, d.lesson.number)}`;
    const title = `Day ${d.day}: ${d.lesson.code}${d.review ? ` + review ${d.review.code}` : ""}`;
    const desc = `${d.lesson.code} ${d.lesson.title.en}\\n${url}${d.review ? `\\nReview ${d.review.code}: ${d.review.lessons.map((l) => l.code).join(", ")}` : ""}`;
    out.push(["BEGIN:VEVENT", `UID:${level}-day${d.day}-${start}@japanone.app`, `DTSTAMP:${now}`,
      `DTSTART:${local(date, hour)}`, `DTEND:${local(date, hour, d.review ? 59 : 30)}`, `SUMMARY:${title}`, `URL:${url}`, `DESCRIPTION:${desc}`,
      "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "END:VALARM", "END:VEVENT"].join("\r\n"));
  }
  out.push("END:VCALENDAR");
  return out.join("\r\n");
}

const todayIso = () => { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };

export function StudyPlan() {
  const [index, setIndex] = useState<IndexEntry[]>([]);
  const [level, setLevel] = useState<Level | null>(() => LEVELS.find((l) => `#${l.level}` === location.hash)?.level ?? null);
  const [start, setStart] = useState(todayIso);
  const [hour, setHour] = useState(8);
  useEffect(() => { loadIndex().then(setIndex); }, []);
  const days = useMemo(() => (level ? buildPlan(index, level) : []), [index, level]);
  const weeksCount = Math.ceil(days.length / 7);
  const reviews = days.filter((d) => d.review).length;

  const weeks: Day[][] = [];
  for (const d of days) { if ((d.day - 1) % 7 === 0) weeks.push([]); weeks[weeks.length - 1].push(d); }

  function save() {
    if (!level) return;
    const blob = new Blob([icsFor(days, level, start, hour)], { type: "text/calendar" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `japanone-${level.toLowerCase()}-plan.ics` });
    a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <div className="print-brand mx-auto max-w-[860px] px-4 py-14 sm:px-6 print:py-2">
      <PrintBrand />
      {!level ? (
        <>
          <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">Which JLPT level do you want to pass?</h1>
          <p className="m-0 text-lg leading-relaxed text-jo-muted">Pick one level. You get your plan week by week: one lesson a day, and a review of the week's lessons on day 6 and day 7.</p>
          <ol className="m-0 mt-6 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
            {LEVELS.map((l) => (
              <li key={l.level}>
                <button type="button" onClick={() => { setLevel(l.level); history.replaceState(null, "", `#${l.level}`); scrollTo(0, 0); }}
                  className="lift block w-full rounded-xl bg-white px-5 py-4 text-left">
                  <span className="block text-2xl font-black text-jo-navy">JLPT {l.level}</span>
                  <span className="block text-jo-muted">{l.line}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <button type="button" onClick={() => { setLevel(null); history.replaceState(null, "", location.pathname); }}
            className="mb-4 font-bold text-jo-navy print:hidden">← Change level</button>
          <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">JLPT {level} in {weeksCount || "…"} weeks</h1>
          <p className="m-0 text-lg leading-relaxed text-jo-muted">
            One lesson a day. On day 6 and day 7 of every week, also review that week's lessons. Start any day.
          </p>
          {days.length > 0 && (
            <p className="mb-0 mt-3 rounded-xl bg-white px-4 py-3 leading-relaxed text-jo-muted">
              <strong className="text-jo-navy">What is {days[0].lesson.code}?</strong> It's the video code: J1 = JapanOne, {level} = your level, 01 = lesson 1. Type a code in YouTube search to watch that lesson once its video is out. A code with R, like {reviewCode(level, 1)}, means review: go back to the lessons listed next to it.
            </p>
          )}
        </>
      )}

      {days.length > 0 && (
        <section className="mt-6 rounded-[22px] bg-jo-navy p-5 text-white sm:p-6">
          <p className="m-0 text-2xl font-black">{weeksCount} weeks · {days.length} lessons + {reviews} reviews</p>
          <div className="mt-4 flex flex-wrap items-end gap-3 print:hidden">
            <label className="flex flex-col gap-1 text-sm font-bold">Start day
              <input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)}
                className="rounded-xl border-0 bg-white px-3 py-2 font-bold text-jo-navy" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-bold">Study time
              <select value={hour} onChange={(e) => setHour(Number(e.target.value))} className="rounded-xl border-0 bg-white px-3 py-2 font-bold text-jo-navy">
                {[6, 7, 8, 9, 12, 18, 19, 20, 21].map((h) => <option key={h} value={h}>{pad(h)}:00</option>)}
              </select>
            </label>
            <button type="button" onClick={save} className="rounded-xl bg-white px-4 py-2 font-extrabold text-jo-navy">Add to my calendar</button>
            <button type="button" onClick={() => print()} className="rounded-xl border-2 border-white px-4 py-2 font-extrabold text-white">Print / PDF</button>
          </div>
          <p className="mb-0 mt-3 text-sm opacity-80 print:hidden">The calendar puts Day 1 on your start day, one day after another, with a reminder at your study time.</p>
        </section>
      )}

      {level && index.length === 0 && <p className="text-jo-muted">Loading the lessons…</p>}

      {weeks.map((w, i) => (
        <section key={i} className="mt-8 break-inside-avoid">
          <h2 className="m-0 text-xl font-black">Week {i + 1} <span className="text-base font-bold text-jo-muted">· day {w[0].day} – {w[w.length - 1].day}</span></h2>
          <ol className="m-0 mt-3 flex list-none flex-col gap-1.5 p-0">
            {w.map((d) => (
              <li key={d.day} className="rounded-xl bg-white px-4 py-2.5">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="w-[56px] shrink-0 text-sm font-bold text-jo-muted">Day {d.day}</span>
                  <Link to={lessonPath(d.lesson.level, d.lesson.number)} className="font-extrabold text-jo-navy no-underline">
                    <span className="text-sm text-jo-muted">{d.lesson.code}</span> {d.lesson.title.en}
                  </Link>
                </div>
                {d.review && (
                  <div className="mt-1.5 rounded-lg bg-jo-cream px-3 py-1.5 text-sm font-bold text-jo-navy sm:ml-[68px]">
                    + Review {d.review.code}: {d.review.lessons.map((l) => l.code).join(", ")}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}

      {days.length > 0 && (
        <p className="mt-8 rounded-xl bg-white px-4 py-3 text-jo-muted">Missed a day? Every lesson stays open. Do two the next day, or move on and catch up on day 6 or 7.</p>
      )}
    </div>
  );
}
