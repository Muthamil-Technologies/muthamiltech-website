import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { mergeGuestProgress } from "./progress";
import { supabase } from "./supabase";

export type Profile = { display_name: string | null; plan: "free" | "pro"; plan_expires_at: string | null };

type AuthState = {
  ready: boolean;
  enabled: boolean; // false when Supabase isn't configured (guest-only mode)
  session: Session | null;
  profile: Profile | null;
  signInWithGoogle: (next?: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<{ needsCode: boolean }>;
  verifyCode: (email: string, code: string, kind: "signup" | "recovery") => Promise<void>;
  resendCode: (email: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  setPassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

const redirectTo = (next = "/learn") => `${window.location.origin}${next}`;

// Sign-in checkboxes (learners): join the JapanOne learners Google Group / the Android beta. Kept in this browser
// until sign-in finishes, then saved on the account (user_metadata.optin) so the owner can invite those emails in bulk.
// Sign-up also carries it (options.data), so it is saved even if the code is entered in another browser.
export type OptIn = { group: boolean; beta: boolean };
const OPTIN_KEY = "jo_optin_pending";
export function setPendingOptIn(o: OptIn | null) {
  if (o && (o.group || o.beta)) localStorage.setItem(OPTIN_KEY, JSON.stringify(o));
  else localStorage.removeItem(OPTIN_KEY);
}
function pendingOptIn(): OptIn | null {
  try { return JSON.parse(localStorage.getItem(OPTIN_KEY) || "null"); } catch { return null; }
}
// Cleared only once the account has it, so a reload right after sign-in doesn't lose it.
async function savePendingOptIn() {
  const o = pendingOptIn();
  if (!o || !supabase) return;
  const { error } = await supabase.auth.updateUser({ data: { optin: { ...o, at: new Date().toISOString() } } });
  if (!error) localStorage.removeItem(OPTIN_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
      if (data.session) savePendingOptIn();
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Keep what someone practised as a guest before signing in.
      if (event === "SIGNED_IN" && s) {
        mergeGuestProgress(s.user.id);
        // Deferred: calling auth methods inside onAuthStateChange can deadlock supabase-js.
        setTimeout(savePendingOptIn, 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) {
      setProfile(null);
      return;
    }
    supabase
      .from("profiles")
      .select("display_name, plan, plan_expires_at")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => setProfile((data as Profile) ?? null));
  }, [session]);

  const value: AuthState = {
    ready,
    enabled: !!supabase,
    session,
    profile,
    async signInWithGoogle(next) {
      if (!supabase) return;
      const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo(next) } });
      if (error) throw error;
    },
    // Email + password accounts. New accounts are confirmed with a 6-digit code sent by email (Supabase "Confirm
    // signup" template uses {{ .Token }}); the name goes to profiles.display_name via full_name.
    async signUp(name, email, password) {
      if (!supabase) return { needsCode: false };
      const o = pendingOptIn();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name, ...(o ? { optin: { ...o, at: new Date().toISOString() } } : {}) } },
      });
      if (error) throw error;
      // The server sends no code to an email that already has an account; it only answers without identities.
      if (data.user && data.user.identities?.length === 0)
        throw new Error("This email already has an account. Sign in with your password, or use Continue with Google. No password yet? Tap Forgot password.");
      return { needsCode: !data.session };
    },
    async verifyCode(email, code, kind) {
      if (!supabase) return;
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: kind === "signup" ? "email" : "recovery" });
      if (error) throw error;
    },
    async resendCode(email) {
      if (!supabase) return;
      const { error } = await supabase.auth.resend({ type: "signup", email });
      if (error) throw error;
    },
    async signInWithPassword(email, password) {
      if (!supabase) return;
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async sendPasswordReset(email) {
      if (!supabase) return;
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
    },
    async setPassword(password) {
      if (!supabase) return;
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    async signOut() {
      await supabase?.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
