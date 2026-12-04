// Job listings shown on /work and /jobs/:id (user 2026-12-04). Static for now: two roles from one employer.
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

const EMPLOYER = "SEKAI-ICHI Engineering&IT Solutions株式会社";
const EMAIL = "selvi.p@sekai-ichi.com";

export const JOBS: Job[] = [
  {
    id: "sekai-ichi-design-engineer-japan",
    title: "Design Engineer (Japan)",
    country: "JP",
    place: "Tokyo, Japan",
    employer: EMPLOYER,
    employerAddress: "神奈川県横浜市鶴見区栄町通一丁目4番地34 JAI-BHIMビル",
    corporateNumber: "1020001136311",
    employerUrl: "https://www.sekai-ichi.com/",
    employment: "Full-time",
    pay: { min: 250000, max: 400000, currency: "JPY", unit: "MONTH", note: "Before tax, depending on experience" },
    hours: "8 hours a day",
    daysOff: "Saturday, Sunday and national holidays",
    skills: ["AutoCAD", "Revit Architecture"],
    japanese: "JLPT N3 or above",
    visa: "Visa sponsorship provided by the company",
    who: "Freshers and experienced engineers",
    duties: "Architectural design of apartment buildings in Japan: drawings and 3D models in AutoCAD and Revit Architecture.",
    applyEmail: EMAIL,
    posted: "2026-12-04",
    validThrough: "2027-03-31",
  },
  {
    id: "sekai-ichi-design-engineer-india",
    title: "Design Engineer (India, remote)",
    country: "IN",
    place: "Anywhere in India: work from home (office in Nagpur)",
    employer: EMPLOYER,
    employerAddress: "54-Rukmini Villa, 2nd Floor, Dambhare Layout, near Trimurti Nagar Ring Road, Nagpur 440022, India",
    employerUrl: "https://www.sekai-ichi.com/",
    employment: "Full-time",
    pay: { min: 40000, max: 90000, currency: "INR", unit: "MONTH", note: "Before tax, depending on experience" },
    hours: "9 hours a day",
    daysOff: "Saturday, Sunday and national holidays",
    skills: ["AutoCAD", "Revit Architecture"],
    japanese: "Not required",
    who: "Freshers and experienced engineers",
    duties: "Architectural design of apartment buildings in Japan: drawings and 3D models in AutoCAD and Revit Architecture.",
    applyEmail: EMAIL,
    posted: "2026-12-04",
    validThrough: "2027-03-31",
  },
];

export const jobById = (id?: string) => JOBS.find((j) => j.id === id);

export const formatPay = (p: Job["pay"]) => {
  const f = (n: number) => (p.currency === "JPY" ? `¥${n.toLocaleString("en-US")}` : `₹${n.toLocaleString("en-IN")}`);
  return `${f(p.min)}–${f(p.max)} a month`;
};
