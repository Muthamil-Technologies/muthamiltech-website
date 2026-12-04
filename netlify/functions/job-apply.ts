// POST /.netlify/functions/job-apply  { id }  with "Authorization: Bearer <Supabase access token>"
// Emails the logged-in user the application steps for one job (user 2026-12-04). It only writes to the user's own
// verified account email and stores nothing; the user then applies to the employer directly.
// Needs the Netlify env var RESEND_API_KEY (Resend, domain japanone.app). Sender noreply@japanone.app.
import { JOBS, formatPay } from "../../src/data/jobs";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://yqcoevfxjdmwlywgjtsf.supabase.co";
// Public anon key (already in the site's JS bundle); env var wins if set.
const ANON = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_5gOUF2hSX3wh6fKY2UWkzA_WlOeVT9q";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const json = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "POST only" });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "Please log in first." });
  const { id } = await req.json().catch(() => ({ id: "" }));
  const job = JOBS.find((j) => j.id === id);
  if (!job) return json(404, { error: "Job not found." });

  // Who is this? Ask Supabase with the user's own token: we only ever email that verified address.
  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, authorization: `Bearer ${token}` } });
  if (!u.ok) return json(401, { error: "Your login has expired. Please log in again." });
  const user = await u.json();
  const to: string | undefined = user?.email;
  if (!to || !(user.email_confirmed_at || user.confirmed_at)) return json(403, { error: "Please confirm your email address first." });
  const name: string = user?.user_metadata?.name || user?.user_metadata?.full_name || "";

  const subject = `Application: ${job.title}`;
  const steps = [
    `Write an email to <b>${esc(job.applyEmail)}</b> with the subject <b>"${esc(subject)}"</b>.`,
    `Attach your résumé (PDF).`,
    `In the email, write your name, phone number, where you live now and your years of AutoCAD / Revit experience.`,
    ...(job.country === "JP" ? [`Also write your Japanese level (JLPT) and, if you are in Japan now, your residence status.`] : []),
    `The company will contact you directly.`,
  ];
  const rows: [string, string][] = [
    ["Employer", job.employer], ["Work location", job.place], ["Pay", `${formatPay(job.pay)} (${job.pay.note.toLowerCase()})`],
    ["Employment", job.employment], ["Hours", job.hours], ["Days off", job.daysOff], ["Japanese", job.japanese],
    ...(job.visa ? [["Visa", job.visa] as [string, string]] : []), ["Duties", job.duties], ["Employer address", job.employerAddress],
  ];
  const html = `<div style="font-family:Arial,sans-serif;color:#12263f;max-width:560px;line-height:1.5">
<p>${name ? `Hi ${esc(name)},` : "Hi,"}</p>
<p>Thank you for your interest in the <b>${esc(job.title)}</b> job. Here is how to apply.</p>
<h3 style="margin:24px 0 8px">How to apply</h3>
<ol>${steps.map((s) => `<li style="margin-bottom:6px">${s}</li>`).join("")}</ol>
<h3 style="margin:24px 0 8px">The job</h3>
<table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#5a6b80;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join("")}</table>
<p style="margin-top:24px">Full details: <a href="https://japanone.app/jobs/${esc(job.id)}">japanone.app/jobs/${esc(job.id)}</a></p>
<p style="color:#5a6b80;font-size:13px;margin-top:24px">JapanOne is not a recruiter, takes no fees and is not part of the hiring decision. Never pay anyone to get a job.<br>You got this email because you asked for the application steps on japanone.app.</p>
</div>`;
  const text = `How to apply: ${job.title}\n\n${steps.map((s, i) => `${i + 1}. ${s.replace(/<[^>]+>/g, "")}`).join("\n")}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nhttps://japanone.app/jobs/${job.id}`;

  const key = process.env.RESEND_API_KEY;
  if (!key) return json(500, { error: "Email is not set up yet. Please try again later." });
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: "JapanOne <noreply@japanone.app>", to: [to], subject: `How to apply: ${job.title}`, html, text }),
  });
  if (!r.ok) return json(502, { error: "We couldn't send the email. Please try again in a minute." });
  return json(200, { sentTo: to });
};
