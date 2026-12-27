// Top of every printed page / saved PDF (lesson, study plan): logo, name, website. Not shown on screen.
// The page-foot line (JapanOne · japanone.app · page number) is the @page rule in index.css.
export function PrintBrand() {
  return (
    <div className="hidden items-center gap-3 border-b-2 border-jo-navy pb-3 print:flex">
      <img src="/japanone_logo_180.png" alt="" width={52} height={52} className="rounded-full" />
      <div>
        <strong className="block text-2xl font-black leading-tight text-jo-navy">JapanOne</strong>
        <span className="block text-sm font-bold text-jo-muted">Your professional guide to Japan</span>
      </div>
      <strong className="ml-auto text-lg text-jo-navy">japanone.app</strong>
    </div>
  );
}
