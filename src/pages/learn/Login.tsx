import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { setPendingOptIn, useAuth } from "../../lib/auth";
import { GoogleButton, googleButtonAvailable } from "../../lib/GoogleButton";
import { UI } from "../../data/partnerJa";
import { usePartnerLang } from "../../lib/partnerLang";

// Sign in with email + password, or create an account (name, email, password) confirmed by a 6-digit code sent to
// the email. Forgot password: a code by email, then a new password. Google sign-in is optional, below.
type Mode = "signin" | "signup" | "code" | "forgot" | "reset";

const L = {
  signInTab: { en: "Sign in", ja: "ログイン" },
  signUpTab: { en: "Create account", ja: "アカウント作成" },
  name: { en: "Name", ja: "お名前" },
  password: { en: "Password", ja: "パスワード" },
  newPassword: { en: "New password (8 characters or more)", ja: "新しいパスワード（8文字以上）" },
  passwordHint: { en: "Password (8 characters or more)", ja: "パスワード（8文字以上）" },
  signInBtn: { en: "Sign in", ja: "ログイン" },
  signUpBtn: { en: "Create account", ja: "アカウントを作成" },
  forgot: { en: "Forgot password?", ja: "パスワードをお忘れですか？" },
  codeTitle: { en: "Check your email", ja: "メールをご確認ください" },
  codeLine: { en: "We sent a 6-digit code to {email}. Enter it to finish creating your account.", ja: "{email} に6桁のコードを送りました。入力してアカウント作成を完了してください。" },
  code: { en: "6-digit code", ja: "6桁のコード" },
  verifyBtn: { en: "Confirm", ja: "確認" },
  resend: { en: "Send the code again", ja: "コードを再送信" },
  resent: { en: "Sent again. Check your spam folder too.", ja: "再送信しました。迷惑メールフォルダもご確認ください。" },
  forgotTitle: { en: "Reset your password", ja: "パスワードの再設定" },
  forgotLine: { en: "Enter your email and we'll send you a 6-digit code.", ja: "メールアドレスを入力すると、6桁のコードを送ります。" },
  sendCode: { en: "Send the code", ja: "コードを送信" },
  resetLine: { en: "Enter the code we sent to {email} and choose a new password.", ja: "{email} に送ったコードと新しいパスワードを入力してください。" },
  resetBtn: { en: "Save new password", ja: "新しいパスワードを保存" },
  back: { en: "Back to sign in", ja: "ログインに戻る" },
  short: { en: "Use 8 characters or more for the password.", ja: "パスワードは8文字以上にしてください。" },
  or: { en: "or", ja: "または" },
};

const FIELD = "w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-accent";
const PRIMARY = "w-full rounded-full bg-ink px-6 py-3 font-semibold text-paper hover:bg-accent-deep disabled:opacity-50";
const LINK = "text-sm font-semibold text-accent";

function Field({ id, text, children }: { id: string; text: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-ink" htmlFor={id}>{text}</label>
      {children}
    </div>
  );
}

export function Login() {
  const { session, enabled, signInWithGoogle, signUp, verifyCode, resendCode, signInWithPassword, sendPasswordReset, setPassword } = useAuth();
  const [params] = useSearchParams();
  const next = params.get("next") || "/account";
  // Partners who chose Japanese see this page in Japanese; learners always see English for now.
  const [partnerLang] = usePartnerLang();
  const forPartner = next.startsWith("/partners");
  const ja = forPartner && partnerLang === "ja";
  const t = (x: { en: string; ja: string }) => (ja ? x.ja : x.en);
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPw] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Learners creating an account: ask to join the learners group and the Android beta (the beta needs the group).
  const [group, setGroup] = useState(false);
  const [beta, setBeta] = useState(false);
  useEffect(() => { if (!forPartner) setPendingOptIn({ group: group || beta, beta }); }, [group, beta, forPartner]);

  const onGoogleError = useCallback((message: string) => setError(message), []);

  if (session) return <Navigate to={next} replace />;

  const go = (m: Mode) => { setMode(m); setError(null); setNote(null); setCode(""); };
  async function run(e: FormEvent, fn: () => Promise<void>) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setBusy(true);
    try { await fn(); } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Try again."); } finally { setBusy(false); }
  }
  const needLong = () => { if (password.length < 8) throw new Error(t(L.short)); };

  const emailInput = <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={FIELD} />;
  const codeInput = <input id="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" className={`${FIELD} tracking-[0.4em]`} />;
  const newPwInput = <input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPw(e.target.value)} className={FIELD} />;
  const backLink = <button type="button" onClick={() => go("signin")} className={LINK}>{t(L.back)}</button>;

  const google = (
    <>
      <div className="flex items-center gap-3 text-xs text-ink-faint">
        <div className="h-px flex-1 bg-line" />
        {t(L.or)}
        <div className="h-px flex-1 bg-line" />
      </div>
      {googleButtonAvailable ? (
        <GoogleButton onError={onGoogleError} />
      ) : (
        <button
          type="button"
          onClick={() => signInWithGoogle(next).catch((err) => setError(err instanceof Error ? err.message : "Google sign-in failed. Try again."))}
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
    </>
  );

  const tabs = (
    <div className="grid grid-cols-2 rounded-full border border-line bg-surface p-1 text-sm font-semibold">
      {(["signin", "signup"] as const).map((m) => (
        <button key={m} type="button" onClick={() => go(m)} className={`rounded-full px-4 py-2 ${mode === m ? "bg-ink text-paper" : "text-ink-soft"}`}>
          {t(m === "signin" ? L.signInTab : L.signUpTab)}
        </button>
      ))}
    </div>
  );

  let body: ReactNode;
  if (mode === "signin")
    body = (
      <>
        {tabs}
        <form onSubmit={(e) => run(e, () => signInWithPassword(email.trim(), password))} className="space-y-4">
          <Field id="email" text={t(UI.emailLabel)}>{emailInput}</Field>
          <Field id="password" text={t(L.password)}>
            <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPw(e.target.value)} className={FIELD} />
          </Field>
          <button disabled={busy} className={PRIMARY}>{t(L.signInBtn)}</button>
          <button type="button" onClick={() => go("forgot")} className={LINK}>{t(L.forgot)}</button>
        </form>
        {google}
      </>
    );
  else if (mode === "signup")
    body = (
      <>
        {tabs}
        <form
          onSubmit={(e) => run(e, async () => {
            needLong();
            const { needsCode } = await signUp(name.trim(), email.trim(), password);
            if (needsCode) go("code");
          })}
          className="space-y-4"
        >
          <Field id="name" text={t(L.name)}>
            <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
          </Field>
          <Field id="email" text={t(UI.emailLabel)}>{emailInput}</Field>
          <Field id="password" text={t(L.passwordHint)}>{newPwInput}</Field>
          {!forPartner && (
            <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
              <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={group || beta} disabled={beta} onChange={(e) => setGroup(e.target.checked)} />
                <span><b>Join the JapanOne learners group</b><span className="block text-ink-soft">News about new lessons and app updates. A Google Group: needs a Google account (Gmail).</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={beta} onChange={(e) => setBeta(e.target.checked)} />
                <span><b>Join the Android app beta</b><span className="block text-ink-soft">Test new lessons in the app before launch. Testers join the group too.</span></span>
              </label>
            </div>
          )}
          <button disabled={busy} className={PRIMARY}>{t(L.signUpBtn)}</button>
        </form>
        {google}
      </>
    );
  else if (mode === "code")
    body = (
      <form onSubmit={(e) => run(e, () => verifyCode(email.trim(), code, "signup"))} className="space-y-4">
        <div>
          <div className="font-semibold text-ink">{t(L.codeTitle)}</div>
          <p className="mt-1 text-sm text-ink-soft">{t(L.codeLine).replace("{email}", email)}</p>
        </div>
        <Field id="code" text={t(L.code)}>{codeInput}</Field>
        <button disabled={busy} className={PRIMARY}>{t(L.verifyBtn)}</button>
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" onClick={() => resendCode(email.trim()).then(() => setNote(t(L.resent)), (err) => setError(err.message))} className={LINK}>{t(L.resend)}</button>
          {backLink}
        </div>
      </form>
    );
  else if (mode === "forgot")
    body = (
      <form onSubmit={(e) => run(e, async () => { await sendPasswordReset(email.trim()); go("reset"); })} className="space-y-4">
        <div>
          <div className="font-semibold text-ink">{t(L.forgotTitle)}</div>
          <p className="mt-1 text-sm text-ink-soft">{t(L.forgotLine)}</p>
        </div>
        <Field id="email" text={t(UI.emailLabel)}>{emailInput}</Field>
        <button disabled={busy} className={PRIMARY}>{t(L.sendCode)}</button>
        {backLink}
      </form>
    );
  else
    body = (
      <form onSubmit={(e) => run(e, async () => { needLong(); await verifyCode(email.trim(), code, "recovery"); await setPassword(password); })} className="space-y-4">
        <div>
          <div className="font-semibold text-ink">{t(L.forgotTitle)}</div>
          <p className="mt-1 text-sm text-ink-soft">{t(L.resetLine).replace("{email}", email)}</p>
        </div>
        <Field id="code" text={t(L.code)}>{codeInput}</Field>
        <Field id="password" text={t(L.newPassword)}>{newPwInput}</Field>
        <button disabled={busy} className={PRIMARY}>{t(L.resetBtn)}</button>
        {backLink}
      </form>
    );

  return (
    <div className="mx-auto max-w-md px-6 py-20">
      <div className="text-xs font-bold tracking-wide text-accent">JapanOne</div>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">{t(UI.signInTitle)}</h1>
      <p className="mt-2 text-ink-soft">
        {forPartner
          ? t(UI.signInLine)
          : /^\/learn\/(lessons|n[345]\/)/.test(next)
            ? "Sign in to get every JLPT lesson now, N5 to N3, with a printable sheet for each."
            : "Sign in to use the sample tests, exam plan and speaking practice on the web and keep your results. In the app you don't need an account."}
      </p>

      {!enabled ? (
        <p className="mt-8 rounded-xl border border-line bg-surface p-5 text-sm text-ink-soft">
          Accounts aren't available yet. You can still practise; progress is saved in this browser.{" "}
          <Link to="/learn" className={LINK}>Go to Learn</Link>
        </p>
      ) : (
        <div className="mt-8 space-y-6">{body}</div>
      )}

      {note && <p className="mt-4 text-sm text-ink-soft">{note}</p>}
      {error && <p className="mt-4 text-sm text-accent">{error}</p>}

      <p className="mt-10 text-xs text-ink-faint">
        {t(UI.agree)} <Link to="/terms" className="underline">{t(UI.terms)}</Link> {t(UI.and)}{" "}
        <Link to="/japanone/legal#accounts" className="underline">{t(UI.privacy)}</Link>{ja ? "" : "."}
      </p>
    </div>
  );
}
