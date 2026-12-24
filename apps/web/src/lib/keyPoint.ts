/**
 * A key point is a short statement, optionally followed by an explanation:
 * "I can share with others. I can share my snack and my toys."
 * The statement shows in bold on the lesson page and is the label used in default workbook activities.
 */
export function splitKeyPoint(text: string): { lead: string; detail: string } {
  const m = text.trim().match(/^(.+?[.!?])\s+(\S[\s\S]*)$/);
  return m ? { lead: m[1], detail: m[2] } : { lead: text.trim(), detail: "" };
}
