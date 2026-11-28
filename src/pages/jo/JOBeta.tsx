import { Link } from "react-router-dom";
import { APP_STORE_URL } from "../../lib/joSections";

// japanone.app/beta: the "link in bio" for the Dec 7 – Jan 1 stories ("Want lessons early? Join the
// beta testers"). Explains the JLPT lesson series and how to join the Android beta. The Google Group
// is the closed-test tester list in Play Console. ANDROID_PACKAGE: swap to the new package once its
// closed test is set up (memory: handoff-laptop-to-mac, 2026-11-29).
const ANDROID_PACKAGE = "com.muthamiltech.japtalk";
const GROUP_URL = "https://groups.google.com/g/japanese-learners";

const SCHEDULE: { when: string; what: string }[] = [
  { when: "Jan 4", what: "N5: 30 lessons, one a day" },
  { when: "Feb 3", what: "N4: 35 lessons" },
  { when: "Mar 10", what: "N3: 90 lessons, until early June" },
  { when: "April", what: "JLPT quizzes for the July exam" },
];

const STEPS: { title: string; body: string; href: string; cta: string }[] = [
  {
    title: "Join the tester group",
    body: "Open it on your Android phone, signed in with the Google account you use for Play. Tap \"Join group\".",
    href: GROUP_URL,
    cta: "Join the group",
  },
  {
    title: "Accept the test",
    body: "Tap \"Become a tester\". If it says the page isn't available, wait a minute after joining the group and try again.",
    href: `https://play.google.com/apps/testing/${ANDROID_PACKAGE}`,
    cta: "Become a tester",
  },
  {
    title: "Install JapanOne",
    body: "Install from Google Play like any app. New lessons arrive through Play updates.",
    href: `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`,
    cta: "Open Google Play",
  },
];

export function JOBeta() {
  return (
    <div className="mx-auto max-w-[760px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">Join the JapanOne beta</h1>
      <p className="m-0 inline-block rounded-full bg-jo-navy px-4 py-1.5 text-sm font-bold text-white">First 100 testers only · Android</p>
      <p className="mb-0 mt-4 text-lg leading-relaxed text-jo-muted">
        Daily JLPT lessons start on January 4, from N5 to N3. Each lesson has a video, a quiz and a sheet you can print.
        Beta testers get every lesson in the app before launch and tell us what to improve before everyone else sees them.
        When 100 testers have joined, the beta closes.
      </p>

      <section className="mt-8 rounded-[22px] bg-white p-6 sm:p-7">
        <strong className="text-xl font-extrabold">The lesson plan</strong>
        <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
          {SCHEDULE.map((s) => (
            <li key={s.when} className="flex items-baseline gap-4">
              <span className="w-[72px] shrink-0 font-black">{s.when}</span>
              <span className="leading-relaxed text-jo-muted">{s.what}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-[22px] bg-white p-6 sm:p-7">
        <strong className="text-xl font-extrabold">What we ask</strong>
        <p className="mb-0 mt-1.5 leading-relaxed text-jo-muted">
          Keep the app installed for 14 days, open it a few times, and tell us what's confusing, broken or missing.
          Your feedback decides what we fix first, and it helps us bring JapanOne to Google Play for everyone.
        </p>
      </section>

      <h2 className="mb-0 mt-10 text-2xl font-black">On Android: three steps</h2>
      <p className="mb-0 mt-1.5 leading-relaxed text-jo-muted">About two minutes. Please do them in this order.</p>
      <ol className="m-0 mt-5 flex list-none flex-col gap-4 p-0">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-[22px] bg-white p-6 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-jo-navy text-lg font-black text-white">{i + 1}</span>
              <div>
                <strong className="text-xl font-extrabold">{s.title}</strong>
                <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">{s.body}</p>
                <a href={s.href} target="_blank" rel="noopener" className="inline-block rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white no-underline">
                  {s.cta} →
                </a>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-6 rounded-[22px] bg-white p-6 sm:p-7">
        <strong className="text-xl font-extrabold">On iPhone</strong>
        <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">
          JapanOne is already on the App Store. Lessons arrive there in an app update, and every lesson is also on japanone.app.
        </p>
        <a href={APP_STORE_URL} target="_blank" rel="noopener" className="inline-block rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white no-underline">
          Open the App Store →
        </a>
      </section>

      <div className="mt-6 rounded-[22px] bg-white p-6 sm:p-7">
        <strong className="text-lg font-extrabold">Tell us what to fix</strong>
        <p className="mb-0 mt-1.5 leading-relaxed text-jo-muted">
          Send it on Instagram @japanone_app or through our{" "}
          <Link to="/contact" className="font-bold">contact form</Link>.
        </p>
      </div>
    </div>
  );
}
