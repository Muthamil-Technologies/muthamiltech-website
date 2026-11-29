import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { setPendingOptIn, useAuth } from "../../lib/auth";
import { GoogleButton, googleButtonAvailable } from "../../lib/GoogleButton";
import { UI } from "../../data/partnerJa";
import { usePartnerLang } from "../../lib/partnerLang";

export function Login() {
  const { session, enabled, signInWithGoogle, sendEmailLink } = useAuth();
  const [params] = useSearchParams();
  const next = params.get("next") || "/account";
  // Partners who chose Japanese see this page in Japanese; learners always see English for now.
  const [partnerLang] = usePartnerLang();
  const forPartner = next.startsWith("/partners");
  const ja = forPartner && partnerLang === "ja";
  const t = (x: { en: string; ja: string }) => (ja ? x.ja : x.en);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Learner sign-in only: ask to join the learners group and the Android beta (the beta needs the group).
  const [group, setGroup] = useState(false);
  const [beta, setBeta] = useState(false);
  useEffect(() => { if (!forPartner) setPendingOptIn({ group: group || beta, beta }); }, [group, beta, forPartner]);

  const onGoogleError = useCallback((message: string) => setError(message), []);

  if (session) return <Navigate to={next} replace />;

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await sendEmailLink(email.trim(), next);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send the link. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setError(null);
    try {
      await signInWithGoogle(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed. Try again.");
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <div className="text-xs font-bold tracking-wide text-accent">JapanOne</div>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">{t(UI.signInTitle)}</h1>
      <p className="mt-2 text-ink-soft">{forPartner
          ? t(UI.signInLine)
          : /^\/learn\/(lessons|n[345]\/)/.test(next)
            ? "Sign in to get every JLPT lesson now, N5 to N3, with a printable sheet for each. Use your email: we send you a sign-in link, no password needed. Google sign-in works too."
            : "Sign in to use the sample tests, exam plan and speaking practice on the web and keep your results. No password needed. In the app you don't need an account."}</p>

      {!enabled ? (
        <p className="mt-8 rounded-xl border border-line bg-surface p-5 text-sm text-ink-soft">
          Accounts aren't available yet. You can still practise; progress is saved in this browser.{" "}
          <Link to="/learn" className="font-semibold text-accent">Go to Learn</Link>
        </p>
      ) : sent ? (
        <div className="mt-8 rounded-xl border border-line bg-surface p-6">
          <div className="font-semibold text-ink">{t(UI.checkEmail)}</div>
          <p className="mt-2 text-sm text-ink-soft">{t(UI.emailSent).replace("{email}", email)}</p>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {!forPartner && (
            <fieldset className="m-0 !mb-6 space-y-3 rounded-xl border border-line bg-surface p-4">
              <legend className="px-1 text-sm font-semibold text-ink">Also, if you like</legend>
              <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={group || beta} disabled={beta} onChange={(e) => setGroup(e.target.checked)} />
                <span><b>Join the JapanOne learners group</b><span className="block text-ink-soft">News about new lessons and app updates. A Google Group: needs a Google account (Gmail).</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={beta} onChange={(e) => setBeta(e.target.checked)} />
                <span><b>Join the Android app beta</b><span className="block text-ink-soft">Test new lessons in the app before launch. Testers join the group too.</span></span>
              </label>
            </fieldset>
          )}

          {googleButtonAvailable ? (
            <GoogleButton onError={onGoogleError} />
          ) : (
            <button
              onClick={onGoogle}
              className="flex w-full items-center justify-center gap-3 rounded-full border border-line bg-surface px-6 py-3 font-semibold text-ink hover:shadow-md"
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z" />
              </svg>
              {t(UI.google)}
            </button>
          )}

          <div className="flex items-center gap-3 text-xs text-ink-faint">
            <div className="h-px flex-1 bg-line" />
            {t(UI.or)}
            <div className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={onEmail} className="space-y-3">
            <label className="block text-sm font-medium text-ink" htmlFor="email">
              {t(UI.emailLabel)}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent"
            />
            <button
              disabled={busy}
              className="w-full rounded-full bg-ink px-6 py-3 font-semibold text-paper hover:bg-accent-deep disabled:opacity-50"
            >
              {busy ? t(UI.sending) : t(UI.sendLink)}
            </button>
          </form>
        </div>
      )}

      {error && <p className="mt-4 text-sm text-accent">{error}</p>}

      <p className="mt-10 text-xs text-ink-faint">
        {t(UI.agree)} <Link to="/terms" className="underline">{t(UI.terms)}</Link> {t(UI.and)}{" "}
        <Link to="/japanone/legal#accounts" className="underline">{t(UI.privacy)}</Link>{ja ? "" : "."}
      </p>
    </div>
  );
}
