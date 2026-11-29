import { useState } from "react";
import { useAuth, type OptIn } from "../../lib/auth";
import { LEARNERS_GROUP_URL } from "../../lib/joSections";

// After sign-in, for learners who ticked "Join the JapanOne learners group" when creating their account (saved on the
// account as user_metadata.optin): the link to finish it. A Google Group can't be joined for them, so they tap
// "Join group" once with their Google account. Hidden after "Done" (remembered in this browser).
const DONE_KEY = "jo_optin_done";

export function JoinGroupCard() {
  const { session } = useAuth();
  const [done, setDone] = useState(() => localStorage.getItem(DONE_KEY) === "1");
  const o = session?.user.user_metadata?.optin as OptIn | undefined;
  if (!session || done || !o?.group) return null;
  const finish = () => { localStorage.setItem(DONE_KEY, "1"); setDone(true); };

  return (
    <section className="rounded-[22px] border-2 border-jo-navy bg-white p-6 sm:p-7">
      <strong className="block text-xl font-extrabold">One more tap to join the learners group</strong>
      <p className="mb-4 mt-1.5 leading-relaxed text-jo-muted">Open the group with your Google account and tap "Join group".</p>
      <div className="flex flex-wrap items-center gap-4">
        <a href={LEARNERS_GROUP_URL} target="_blank" rel="noopener" onClick={finish} className="inline-block rounded-full bg-jo-navy px-5 py-2.5 font-bold text-white no-underline">Join the group →</a>
        <button type="button" onClick={finish} className="font-bold text-jo-muted underline">Done</button>
      </div>
    </section>
  );
}
