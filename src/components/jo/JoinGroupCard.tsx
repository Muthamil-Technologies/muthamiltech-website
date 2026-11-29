import { useState } from "react";
import { useAuth, type OptIn } from "../../lib/auth";
import { ANDROID_TEST_URL, LEARNERS_GROUP_URL } from "../../lib/joSections";

// After sign-in, for learners who ticked "Join the learners group" / "Join the Android beta" on the sign-in page
// (saved on the account as user_metadata.optin): the links to finish it. Google Groups can't be joined for them, so
// they tap through once with their Google account. Hidden after "Done" (remembered in this browser).
const DONE_KEY = "jo_optin_done";

export function JoinGroupCard() {
  const { session } = useAuth();
  const [done, setDone] = useState(() => localStorage.getItem(DONE_KEY) === "1");
  const o = session?.user.user_metadata?.optin as OptIn | undefined;
  if (!session || done || !o || !(o.group || o.beta)) return null;
  const finish = () => { localStorage.setItem(DONE_KEY, "1"); setDone(true); };
  const btn = "inline-block rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white no-underline";

  return (
    <section className="rounded-[22px] border-2 border-jo-navy bg-white p-6 sm:p-7">
      <strong className="block text-xl font-extrabold">One more tap to finish joining</strong>
      <p className="mb-0 mt-1.5 leading-relaxed text-jo-muted">
        You asked to join {o.beta ? "the learners group and the Android beta" : "the learners group"}. Use your Google account, in this order:
      </p>
      <ol className="m-0 mt-4 flex list-none flex-col gap-4 p-0">
        <li className="flex flex-wrap items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-jo-navy font-black text-white">1</span>
          <a href={LEARNERS_GROUP_URL} target="_blank" rel="noopener" className={btn}>Join the group →</a>
          <span className="text-jo-muted">Tap "Join group".</span>
        </li>
        {o.beta && (
          <li className="flex flex-wrap items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-jo-navy font-black text-white">2</span>
            <a href={ANDROID_TEST_URL} target="_blank" rel="noopener" className={btn}>Become a tester →</a>
            <span className="text-jo-muted">On your Android phone. Not available yet? Wait a minute after joining the group.</span>
          </li>
        )}
      </ol>
      <button type="button" onClick={finish} className="mt-5 font-bold text-jo-muted underline">Done</button>
    </section>
  );
}
