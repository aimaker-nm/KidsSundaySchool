/**
 * Prebuilt HTML shells for the lesson routes (static export).
 *
 * The shells are identical: every lesson page reads its week / age group from the real URL at
 * runtime (see useLesson.ts), so we only need enough shells for the common case. Weeks beyond
 * this set — and church-scoped `/<slug>/lesson/...` URLs — are served by the rewrites in
 * apps/web/public/_redirects, which fall back to the week-1 shell for the same sub-page.
 */
export const PREBUILT_WEEKS = Array.from({ length: 12 }, (_, i) => String(i + 1));
export const AGE_GROUPS = ["0-4", "5-9", "10-12", "13-19"];

export function lessonStaticParams(): { weekId: string; ageGroup: string }[] {
  return PREBUILT_WEEKS.flatMap((weekId) => AGE_GROUPS.map((ageGroup) => ({ weekId, ageGroup })));
}
