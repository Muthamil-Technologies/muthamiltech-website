// Job listings shown on /work and /jobs/:id (user 2026-12-04). Static for now.
// Japan ads must show employer name, address, contact, duties, work location and pay (Employment Security Act,
// MHLW guidance from Dec 2024). Applicants apply to the employer directly: JapanOne collects nothing.
export type Job = {
  id: string;
  title: string;
  country: "JP" | "IN";
  place: string;
  employer: string;
  employerAddress: string;
  corporateNumber?: string;
  employerUrl: string;
  employment: string;
  pay: { min: number; max: number; currency: "JPY" | "INR"; unit: "MONTH"; note: string };
  hours: string;
  daysOff: string;
  skills: string[];
  japanese: string;
  visa?: string;
  who: string;
  duties: string;
  applyEmail: string;
  posted: string;
  validThrough: string;
};

// None at the moment: both roles removed 2026-12-28 (user). The Work page hides its Jobs part while this is empty.
export const JOBS: Job[] = [];

export const jobById = (id?: string) => JOBS.find((j) => j.id === id);

export const formatPay = (p: Job["pay"]) => {
  const f = (n: number) => (p.currency === "JPY" ? `¥${n.toLocaleString("en-US")}` : `₹${n.toLocaleString("en-IN")}`);
  return `${f(p.min)}–${f(p.max)} a month`;
};
