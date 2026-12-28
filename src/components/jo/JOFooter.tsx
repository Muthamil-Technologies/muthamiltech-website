import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { social } from "../../lib/brand";
import { MENU_SECTIONS } from "../../lib/joSections";
import { JOHeader } from "./JOHeader";

export function JOFooter() {
  return (
    <footer className="print:hidden bg-jo-navy-deep text-[#b9c6d6]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-9 px-4 py-11 sm:px-6">
        <div className="flex max-w-sm flex-col gap-2.5">
          <strong className="text-[22px] font-black text-white">JapanOne</strong>
          <span className="-mt-1 font-semibold text-white">Your professional guide to Japan</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-9">
          <div className="flex flex-col gap-2">
            <strong className="text-white">Explore</strong>
            {MENU_SECTIONS.map((s) => (
              <Link key={s.id} to={`/${s.id}`} className="text-[#b9c6d6] hover:text-white">{s.label}</Link>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <strong className="text-white">Company</strong>
            <Link to="/contact" className="text-[#b9c6d6] hover:text-white">Contact us</Link>
            <Link to="/japanone/legal" className="text-[#b9c6d6] hover:text-white">Privacy &amp; support</Link>
            <Link to="/terms" className="text-[#b9c6d6] hover:text-white">Terms of Use</Link>
          </div>
          <div className="flex flex-col gap-2">
            <strong className="text-white">Follow</strong>
            <a href={social.tiktok} className="text-[#b9c6d6] hover:text-white">TikTok</a>
            <a href={social.instagram} className="text-[#b9c6d6] hover:text-white">Instagram</a>
            <a href={social.youtube} className="text-[#b9c6d6] hover:text-white">YouTube</a>
            <a href={social.facebook} className="text-[#b9c6d6] hover:text-white">Facebook</a>
          </div>
        </nav>
      </div>
      <div className="mx-auto max-w-[1200px] px-4 pb-7 text-sm sm:px-6">
        © 2026 JapanOne · General information, not legal or visa advice · Facts from official sources (ISA, MEXT, JASSO, MHLW), with the date checked · No copying or scraping (<Link to="/terms" className="text-[#b9c6d6] underline hover:text-white">Terms of Use</Link>)
      </div>
    </footer>
  );
}

// Section entrances (see index.css): each [data-reveal] block's parts rise in as it scrolls into view.
function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    const seen = new WeakSet<Element>();
    const watch = () => document.querySelectorAll<HTMLElement>(".jo [data-reveal]").forEach((b) => {
      if (seen.has(b)) return;
      seen.add(b);
      [...b.children].forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(Math.min(i, 8))));
      io.observe(b);
    });
    watch();
    // Blocks that arrive later (listings from the database) must be shown too, or they stay invisible.
    const late = new MutationObserver(watch);
    late.observe(document.body, { childList: true, subtree: true });
    document.documentElement.setAttribute("data-reveal-ready", "");
    return () => { io.disconnect(); late.disconnect(); };
  }, [pathname]);
}

// A new page starts at the top (links to a #part of a page scroll there instead).
function useScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
}

export function JOLayout({ children }: { children: React.ReactNode }) {
  useScrollTop();
  useReveal();
  return (
    <div className="jo flex min-h-svh flex-col">
      <JOHeader />
      <main className="flex-1">{children}</main>
      <JOFooter />
    </div>
  );
}
