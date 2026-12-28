import { Link, Navigate, useParams } from "react-router-dom";
import { GuideSection, ToolPanel } from "../../components/jo/SectionParts";
import { sectionById } from "../../lib/joSections";
import { lessonPath, parseCode } from "../learn/jlptLessonData";

// Fallback page for a section without its own overview.
export function JOSection() {
  const { section = "" } = useParams();
  const code = parseCode(section);
  if (code) return <Navigate to={lessonPath(code.level, code.n)} replace />; // japanone.app/J1N501 → N5 lesson 1
  const s = sectionById(section);
  if (!s || s.id === "shop") return <Navigate to="/" replace />;

  return (
    <>
      <header style={{ background: s.tint }}>
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
          <h1 className="t-section m-0">{s.label}</h1>
          <p className="m-0 mt-3 text-[20px]">{s.line}</p>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-6">
        <ToolPanel id={s.id} />
        <GuideSection id={s.id} />
        <p className="pt-12 text-jo-muted">
          More guides for this section are being checked against official sources. <Link to="/guides">All guides →</Link>
        </p>
      </div>
    </>
  );
}
