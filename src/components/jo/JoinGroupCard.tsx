import { useState } from "react";
import { useAuth } from "../../lib/auth";
import { ANDROID_TEST_URL, APP_STORE_URL, LEARNERS_GROUP_URL } from "../../lib/joSections";

// Shown to signed-in learners (lesson list and lesson pages) until they finish or close it:
//   1. join the JapanOne learners Google Group (lesson news; it is also the Android tester list),
//   2. once joined, join the Android beta (Play opt-in), or get the iPhone app.
// We can't see group membership, so "I've joined" is the learner's own answer. Remembered in this browser.
const KEY = "jo_group_step";
type Step = "group" | "beta" | "done";

export function JoinGroupCard() {
  const { session } = useAuth();
  const [step, setStep] = useState<Step>(() => (localStorage.getItem(KEY) as Step) || "group");
  if (!session || step === "done") return null;
  const go = (s: Step) => { localStorage.setItem(KEY, s); setStep(s); };
  const btn = "inline-block rounded-full px-5 py-2.5 font-bold no-underline";

  return (
    <section className="rounded-[22px] border-2 border-jo-navy bg-white p-6 sm:p-7">
      <p className="m-0 text-sm font-extrabold tracking-wide text-jo-muted">Step {step === "group" ? 1 : 2} of 2</p>
      {step === "group" ? (
        <>
          <strong className="mt-1 block text-xl font-extrabold">Join the JapanOne learners group</strong>
          <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">
            Hear about new lessons and app updates first. It's a Google Group, so join with your Google account (Gmail).
            No Google account? Skip this: every lesson stays open here.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={LEARNERS_GROUP_URL} target="_blank" rel="noopener" className={`${btn} bg-jo-navy text-white`}>Join the group →</a>
            <button type="button" onClick={() => go("beta")} className={`${btn} border-2 border-jo-navy text-jo-navy`}>I've joined</button>
            <button type="button" onClick={() => go("done")} className="font-bold text-jo-muted underline">Not now</button>
          </div>
        </>
      ) : (
        <>
          <strong className="mt-1 block text-xl font-extrabold">Thanks for joining! Want to test the app too?</strong>
          <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">
            On Android, group members can join the beta: tap "Become a tester" with the same Google account, then install
            JapanOne from Google Play. If it says the page isn't available, wait a minute and try again.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={ANDROID_TEST_URL} target="_blank" rel="noopener" onClick={() => go("done")} className={`${btn} bg-jo-navy text-white`}>Become a tester (Android) →</a>
            <a href={APP_STORE_URL} target="_blank" rel="noopener" onClick={() => go("done")} className={`${btn} border-2 border-jo-navy text-jo-navy`}>I'm on iPhone</a>
            <button type="button" onClick={() => go("done")} className="font-bold text-jo-muted underline">Not now</button>
          </div>
        </>
      )}
    </section>
  );
}
