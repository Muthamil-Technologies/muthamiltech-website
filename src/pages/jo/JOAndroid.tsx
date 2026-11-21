import { Link } from "react-router-dom";

// Android beta: the three direct steps (replaces the old Google Form sign-up). The Google Group is the
// closed-test tester list in Play Console, so joining it is what makes the opt-in link work.
const STEPS: { title: string; body: string; href: string; cta: string }[] = [
  {
    title: "Join the tester group",
    body: "Open it on your Android phone, signed in with the Google account you use for Play. Tap \"Join group\".",
    href: "https://groups.google.com/g/japanese-learners",
    cta: "Join the group",
  },
  {
    title: "Accept the test",
    body: "Tap \"Become a tester\". If it says the page isn't available, wait a minute after joining the group and try again.",
    href: "https://play.google.com/apps/testing/com.muthamiltech.japtalk",
    cta: "Become a tester",
  },
  {
    title: "Install JapanOne",
    body: "Install from Google Play like any app. Updates come through Play automatically.",
    href: "https://play.google.com/store/apps/details?id=com.muthamiltech.japtalk",
    cta: "Open Google Play",
  },
];

export function JOAndroid() {
  return (
    <div className="mx-auto max-w-[760px] px-4 py-14 sm:px-6">
      <h1 className="mb-3 mt-0 text-[36px] font-black sm:text-[44px]">JapanOne for Android (beta)</h1>
      <p className="m-0 text-lg leading-relaxed text-jo-muted">
        JapanOne is in beta on Android. Get it in three steps, about two minutes. Please do them in this order.
      </p>

      <ol className="m-0 mt-8 flex list-none flex-col gap-4 p-0">
        {STEPS.map((s, i) => (
          <li key={s.href} className="rounded-[22px] bg-white p-6 sm:p-7">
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

      <div className="mt-8 rounded-[22px] bg-white p-6 sm:p-7">
        <strong className="text-lg font-extrabold">Tell us what to fix</strong>
        <p className="mb-0 mt-1.5 leading-relaxed text-jo-muted">
          Something confusing, broken or missing? Send it on Instagram @japanone_app or through our{" "}
          <Link to="/contact" className="font-bold">contact form</Link>. Every message helps us get JapanOne onto Google Play for everyone.
        </p>
      </div>
      <p className="mt-6 text-sm text-jo-muted">On iPhone? JapanOne is on the App Store.</p>
    </div>
  );
}
