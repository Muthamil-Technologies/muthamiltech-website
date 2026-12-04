import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Heading } from "../../components/jo/SectionParts";
import { JOBS, formatPay, jobById, type Job } from "../../data/jobs";
import { useAuth } from "../../lib/auth";

// Job cards on /work and one page per job at /jobs/:id (user 2026-12-04). Anyone can read a job; "Apply" needs a
// JapanOne login and then opens the applicant's own email to the employer. JapanOne stores no application data:
// collecting CVs would make us a 特定募集情報等提供事業者 (notification to MHLW needed first).


export function JobsSection() {
  return (
    <section className="pt-20" id="jobs">
      <Heading title="Jobs" />
      <p className="m-0 -mt-3 mb-6 max-w-[70ch]">From employers we have checked. You apply to the employer directly; JapanOne is not a recruiter and takes no fees.</p>
      <div className="grid gap-4 md:grid-cols-2" data-reveal>
        {JOBS.map((j) => (
          <Link key={j.id} to={`/jobs/${j.id}`} className="flex flex-col gap-3 rounded-[28px] bg-white p-7 text-jo-navy no-underline shadow-sm ring-1 ring-black/5 hover:ring-jo-navy">
            <p className="m-0 text-sm font-bold text-jo-muted">{j.place}</p>
            <h3 className="m-0 text-[24px] font-black leading-tight">{j.title}</h3>
            <p className="m-0 text-[20px] font-bold text-[#17714c]">{formatPay(j.pay)}</p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0 text-sm">
              {[...j.skills, `Japanese: ${j.japanese}`, j.employment, ...(j.visa ? ["Visa sponsorship"] : [])].map((t) => (
                <li key={t} className="rounded-full bg-jo-cream px-3 py-1">{t}</li>
              ))}
            </ul>
            <p className="m-0 text-sm text-jo-muted">{j.employer}</p>
          </Link>
        ))}
      </div>
      <p className="t-small m-0 mt-4 text-jo-muted">Pay is before tax. Check every detail with the employer before you decide.</p>
    </section>
  );
}

function jsonLd(j: Job) {
  return {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: j.title.replace(/ \(.*\)$/, ""),
    description: `<p>${j.duties}</p><p>Skills: ${j.skills.join(", ")}. Japanese: ${j.japanese}. ${j.who} welcome.</p>${j.visa ? `<p>${j.visa}.</p>` : ""}<p>Hours: ${j.hours}. Days off: ${j.daysOff}.</p>`,
    datePosted: j.posted,
    validThrough: `${j.validThrough}T23:59`,
    employmentType: "FULL_TIME",
    hiringOrganization: { "@type": "Organization", name: j.employer, sameAs: j.employerUrl },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: j.place.split(",")[0], ...(j.place.split(",").length > 2 ? { addressRegion: j.place.split(",")[1].trim() } : {}), addressCountry: j.country } },
    baseSalary: { "@type": "MonetaryAmount", currency: j.pay.currency, value: { "@type": "QuantitativeValue", minValue: j.pay.min, maxValue: j.pay.max, unitText: j.pay.unit } },
  };
}

function mailto(j: Job) {
  const subject = `Application: ${j.title} (via JapanOne)`;
  const body = [
    `Hello,`, ``, `I would like to apply for the ${j.title} position.`, ``,
    `Name:`, `Phone:`, `Current location:`, `Years of experience (AutoCAD / Revit):`,
    ...(j.country === "JP" ? [`Japanese level (JLPT):`, `Current visa / residence status (if in Japan):`] : []),
    ``, `My résumé is attached.`, ``, `Thank you.`,
  ].join("\n");
  return `mailto:${j.applyEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function JobPage() {
  const { id } = useParams();
  const j = jobById(id);
  const { session } = useAuth();
  useEffect(() => {
    if (!j) return;
    document.title = `${j.title} | Jobs | JapanOne`;
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.text = JSON.stringify(jsonLd(j));
    document.head.appendChild(s);
    return () => s.remove();
  }, [j]);
  if (!j) return <Navigate to="/work#jobs" replace />;

  const rows: [string, string][] = [
    ["Employer", j.employer],
    ["Work location", j.place],
    ["Pay", `${formatPay(j.pay)} (${j.pay.note.toLowerCase()})`],
    ["Employment", j.employment],
    ["Hours", j.hours],
    ["Days off", j.daysOff],
    ["Skills", j.skills.join(", ")],
    ["Japanese", j.japanese],
    ...(j.visa ? [["Visa", j.visa] as [string, string]] : []),
    ["Who can apply", j.who],
    ["Duties", j.duties],
    ["Employer address", j.employerAddress],
    ...(j.corporateNumber ? [["Corporate number", j.corporateNumber] as [string, string]] : []),
    ["Contact", j.applyEmail],
  ];

  return (
    <div className="mx-auto max-w-[860px] px-4 pb-24 pt-12 sm:px-6">
      <Link to="/work#jobs" className="font-bold text-jo-navy no-underline hover:underline">← All jobs</Link>
      <p className="m-0 mt-8 font-bold text-jo-muted">{j.place}</p>
      <h1 className="t-section m-0 mt-2">{j.title}</h1>
      <p className="m-0 mt-3 text-[24px] font-black text-[#17714c]">{formatPay(j.pay)}</p>

      <dl className="m-0 mt-8 grid grid-cols-1 gap-x-6 rounded-[28px] bg-white p-7 sm:grid-cols-[180px_1fr] sm:p-9">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="pt-3 text-sm font-bold text-jo-muted">{k}</dt>
            <dd className="m-0 border-b border-black/5 pb-3 pt-1 sm:pt-3">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-col items-start gap-3 rounded-[28px] bg-jo-navy p-7 text-white sm:p-9">
        {session ? (
          <>
            <a href={mailto(j)} className="rounded-full bg-jo-yellow px-7 py-4 text-[18px] font-black text-jo-navy no-underline">Apply by email →</a>
            <p className="m-0 max-w-[60ch] text-white/80">Your email app opens with a message to the employer. Attach your résumé and send it. JapanOne doesn't see or keep your application.</p>
          </>
        ) : (
          <>
            <Link to={`/login?next=/jobs/${j.id}`} className="rounded-full bg-jo-yellow px-7 py-4 text-[18px] font-black text-jo-navy no-underline">Log in to apply →</Link>
            <p className="m-0 max-w-[60ch] text-white/80">A JapanOne account takes a minute. After you log in, you apply to the employer directly by email.</p>
          </>
        )}
      </div>

      <p className="t-small m-0 mt-6 text-jo-muted">
        Posted {j.posted}. JapanOne checked that the employer is a registered company. It is not a recruiter, takes no fees and is not part of the hiring decision. Never pay anyone to get a job.
      </p>
    </div>
  );
}
