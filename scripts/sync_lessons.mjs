// Replaced 2026-12-24. The website lessons now come from japtutor-mobile/marketing/lessons/export_content.py:
//   public/lessons/v1  = index + the FREE lessons only (1-5 of each level), static on the site
//   private bucket     = every lesson, uploaded with scripts/upload_lessons.mjs (needs an account to read)
// The old full copy in public/lessons/<level>/ was removed so the course can't be copied from the site.
console.error("Use: python3 ../_wt/japtutor-lesson3d/marketing/lessons/export_content.py  then  node scripts/upload_lessons.mjs");
process.exit(1);
