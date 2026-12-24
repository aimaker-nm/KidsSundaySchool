"use client";
import { splitKeyPoint } from "@/lib/keyPoint";
import type { Lesson, WorkbookSection, WorkbookSectionKind } from "@kss/types";

/**
 * Shared, data-driven workbook renderer.
 *
 * Used inline on the lesson page (`variant="card"`, themed cards) and as the printable
 * workbook page (`variant="sheet"`, divided grid, print-friendly). The page content comes from
 * `lesson.workbook.sections`; rows that still have the old `{activity, prompt, prayerGuide}`
 * shape get an age-appropriate default page built from those fields and the lesson itself
 * (see `resolveWorkbookSections`).
 */

export type WorkbookPalette = {
  /** Solid header colour, e.g. "bg-orange-500". */
  bg: string;
  /** Light tint for callouts, e.g. "bg-orange-50". */
  light: string;
  /** Accent text, e.g. "text-orange-600". */
  text: string;
  /** Accent border, e.g. "border-orange-400". */
  border: string;
};

const SHEET_PALETTE: WorkbookPalette = {
  bg: "bg-orange-500", light: "bg-amber-50", text: "text-orange-600", border: "border-amber-300",
};

const KIND_META: Record<WorkbookSectionKind, { icon: string; title: string; color: (p: WorkbookPalette) => string; weight: (s: WorkbookSection) => number }> = {
  colour:    { icon: "🎨", title: "Colour & Circle",        color: (p) => p.bg,          weight: () => 3 },
  draw:      { icon: "✏️", title: "Draw",                   color: () => "bg-blue-500",  weight: () => 3 },
  match:     { icon: "🔗", title: "Match",                  color: () => "bg-amber-500", weight: (s) => s.kind === "match" ? s.pairs.length : 3 },
  trace:     { icon: "📖", title: "Trace the Memory Verse", color: () => "bg-green-600", weight: (s) => 2 + (s.kind === "trace" ? (s.lines ?? 2) : 0) },
  fill:      { icon: "🧩", title: "Fill in the Blanks",     color: () => "bg-indigo-500", weight: (s) => s.kind === "fill" ? 1 + s.sentences.length : 2 },
  checklist: { icon: "✅", title: "My Checklist",           color: () => "bg-teal-600",  weight: (s) => s.kind === "checklist" ? 1 + s.items.length : 2 },
  reflect:   { icon: "🤔", title: "Reflection Questions",   color: (p) => p.bg,          weight: (s) => s.kind === "reflect" ? (s.scenario ? 2 : 0) + s.questions.length * (1 + (s.lines ?? 2)) : 4 },
  write:     { icon: "✍️", title: "Write",                  color: () => "bg-blue-600",  weight: (s) => s.kind === "write" ? 1 + (s.lines ?? 4) : 4 },
  prayer:    { icon: "🙏", title: "Prayer",                 color: () => "bg-purple-600", weight: () => 2 },
};

function isKnownKind(k: string): k is WorkbookSectionKind {
  return Object.prototype.hasOwnProperty.call(KIND_META, k);
}

/* ─── defaults for rows without `sections` ─── */

const FALLBACK_ICONS = ["⭐", "❤️", "🙏", "😊", "💪", "🎁"];

/** Blank out the two longest words of a sentence ("God loves a ____ giver."). */
function blankOut(sentence: string): string {
  const words = sentence.split(/\s+/).filter(Boolean);
  const candidates = words
    .map((w, i) => ({ i, len: w.replace(/[^a-z]/gi, "").length }))
    .filter((c) => c.len >= 4)
    .sort((a, b) => b.len - a.len)
    .slice(0, Math.min(2, Math.max(1, Math.floor(words.length / 4))))
    .map((c) => c.i);
  return words
    .map((w, i) => (candidates.includes(i) ? w.replace(/[a-z]+/gi, (m) => "_".repeat(Math.max(4, m.length))) : w))
    .join(" ");
}

/**
 * The sections to render for a lesson. Uses `workbook.sections` when present; otherwise builds an
 * age-appropriate default page from the legacy summary fields and the lesson content:
 *   0-4 → colour / draw / trace / prayer      5-9  → trace / match / draw / prayer
 *   10-12 → fill / reflect / checklist / prayer   13-19 → reflect / fill / prayer
 */
export function resolveWorkbookSections(lesson: Lesson, age: string): WorkbookSection[] {
  const wb = lesson.workbook ?? { activity: "", prompt: "" };
  const given = (wb.sections ?? []).filter((s) => s && typeof s === "object" && isKnownKind(String((s as any).kind)));
  if (given.length > 0) return given;

  // Labels stay short: only the statement, without the explanation or its full stop.
  const kp = (lesson.keyPoints ?? []).filter(Boolean).map((k) => splitKeyPoint(k).lead.replace(/\.$/, ""));
  const think = (lesson.teachingExtra?.thinkAboutIt ?? "")
    .split("\n").map((s) => s.replace(/^\d+\.\s*/, "").trim()).filter(Boolean);
  const questions = think.length > 0 ? think : ["What did you learn today?", "How will you live this out this week?"];
  const verse = (lesson.memoryVerse ?? "").trim();
  const prayer: WorkbookSection[] = wb.prayerGuide ? [{ kind: "prayer", text: wb.prayerGuide }] : [];
  const drawPrompt = wb.prompt || "Draw a picture about today's lesson.";
  const match: WorkbookSection[] = kp.length > 0
    ? [{ kind: "match", instruction: "Draw a line to match.", pairs: kp.map((label, i) => ({ label, icon: FALLBACK_ICONS[i % FALLBACK_ICONS.length] })) }]
    : [];
  const trace: WorkbookSection[] = verse ? [{ kind: "trace" }] : [];
  const fill: WorkbookSection[]  = verse
    ? [{ kind: "fill", instruction: "Complete the memory verse.", sentences: [`${blankOut(verse)}${lesson.memoryVerseRef ? `  (${lesson.memoryVerseRef})` : ""}`] }]
    : [];

  switch (age) {
    case "0-4":
      return [
        { kind: "colour", title: "Colour & Circle", prompt: "Colour the picture." },
        { kind: "draw", title: wb.activity || "Draw", prompt: drawPrompt },
        ...trace.map((t) => ({ ...t, lines: 1 } as WorkbookSection)),
        ...prayer,
      ];
    case "5-9":
      return [
        ...trace,
        ...match,
        { kind: "draw", title: wb.activity || "Draw", prompt: drawPrompt },
        ...prayer,
      ];
    case "10-12":
      return [
        ...fill,
        { kind: "reflect", title: wb.activity || "Reflection Questions", scenario: wb.prompt || undefined, questions },
        ...(kp.length ? [{ kind: "checklist", title: "This Week I Will…", items: kp } as WorkbookSection] : []),
        ...prayer,
      ];
    default:
      return [
        { kind: "reflect", title: wb.activity || "Reflection Questions", scenario: wb.prompt || undefined, questions },
        ...fill,
        ...prayer,
      ];
  }
}

/** Split sections into two roughly balanced columns (by rendered height), preserving order. */
function splitColumns(sections: WorkbookSection[]): [WorkbookSection[], WorkbookSection[]] {
  const weights = sections.map((s) => KIND_META[s.kind].weight(s));
  const half = weights.reduce((a, b) => a + b, 0) / 2;
  const left: WorkbookSection[] = [];
  let acc = 0;
  for (let i = 0; i < sections.length; i++) {
    if (i > 0 && acc + weights[i] / 2 > half) break;
    left.push(sections[i]);
    acc += weights[i];
  }
  return [left, sections.slice(left.length)];
}

/* ─── primitives ─── */

function DrawBox({ label, minH, icon = "✏️", accent, sheet }: { label?: string; minH: number; icon?: string; accent?: string; sheet: boolean }) {
  return (
    <div className={`border-2 border-dashed ${accent ?? "border-gray-300"} rounded-2xl ${sheet ? "bg-gray-50" : "bg-white"} flex flex-col items-center justify-center w-full`}
      style={{ minHeight: minH }}>
      {label && <p className="text-xs md:text-sm text-gray-400 font-semibold text-center px-4 mt-3">{label}</p>}
      <span className="text-4xl my-3">{icon}</span>
    </div>
  );
}

function Lines({ n = 4, color = "border-gray-300" }: { n?: number; color?: string }) {
  return (
    <div className="space-y-2.5 mt-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={`h-9 border-b-2 border-dashed ${color}`} />
      ))}
    </div>
  );
}

function Blanked({ sentence }: { sentence: string }) {
  const parts = sentence.split(/(_{2,})/);
  return (
    <span>
      {parts.map((p, i) =>
        /^_{2,}$/.test(p)
          ? <span key={i} className="inline-block align-baseline border-b-2 border-gray-500 mx-1" style={{ width: Math.max(56, p.length * 11), height: "1.1em" }} />
          : <span key={i}>{p}</span>,
      )}
    </span>
  );
}

/* ─── section bodies ─── */

function SectionBody({ s, lesson, P, sheet, tile }: { s: WorkbookSection; lesson: Lesson; P: WorkbookPalette; sheet: boolean; tile: boolean }) {
  const txt = sheet ? "text-sm md:text-base" : "text-sm";
  const sub = sheet ? "text-xs md:text-sm" : "text-xs";
  const boxH = tile ? (sheet ? 200 : 140) : (sheet ? 180 : 150);

  switch (s.kind) {
    case "colour":
      return (
        <div>
          <p className={`${sub} text-gray-600 mb-2`}>{s.prompt}</p>
          <DrawBox label="Colour here" icon="🎨" minH={boxH} accent={sheet ? undefined : P.border} sheet={sheet} />
        </div>
      );
    case "draw":
      return (
        <div>
          <p className={`${sub} text-gray-600 mb-2`}>{s.prompt}</p>
          <DrawBox label="Draw here" minH={boxH} accent={sheet ? undefined : "border-blue-300"} sheet={sheet} />
        </div>
      );
    case "match":
      return (
        <div>
          {s.instruction && <p className={`${sub} text-gray-600 mb-3`}>{s.instruction}</p>}
          <div className={sheet ? "space-y-4" : "space-y-3"}>
            {s.pairs.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className={`${sub} font-bold text-gray-700 leading-tight`} style={tile && !sheet ? { maxWidth: 96, wordBreak: "break-word" } : undefined}>{p.label}</span>
                <div className="flex-1 border-b-2 border-dashed border-amber-300 mx-1" />
                <span className={`${sheet ? "text-2xl md:text-3xl" : "text-xl"} flex-shrink-0`}>{p.icon}</span>
              </div>
            ))}
          </div>
        </div>
      );
    case "trace": {
      const text = (s.text ?? lesson.memoryVerse ?? "").trim();
      return (
        <div>
          <p className={`${sub} text-gray-600 mb-2`}>Trace the words, then write them yourself.</p>
          <p className="text-xl md:text-2xl font-black tracking-widest leading-relaxed"
            style={{ color: "#e5e7eb", WebkitTextStroke: "1px #9ca3af" }}>
            {text}
          </p>
          {!s.text && lesson.memoryVerseRef && (
            <p className={`${P.text} text-xs font-black mt-1 uppercase tracking-widest`}>{lesson.memoryVerseRef}</p>
          )}
          <Lines n={s.lines ?? 2} />
        </div>
      );
    }
    case "fill":
      return (
        <div>
          {s.instruction && <p className={`${sub} text-gray-600 mb-3`}>{s.instruction}</p>}
          <div className="space-y-4">
            {s.sentences.map((sentence, i) => (
              <p key={i} className={`${txt} font-semibold text-gray-800 leading-loose`}>
                {s.sentences.length > 1 ? `${i + 1}. ` : ""}<Blanked sentence={sentence} />
              </p>
            ))}
          </div>
        </div>
      );
    case "checklist":
      return (
        <div>
          {s.instruction && <p className={`${sub} text-gray-600 mb-3`}>{s.instruction}</p>}
          <div className="space-y-2.5">
            {s.items.map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-5 h-5 border-2 border-gray-400 rounded flex-shrink-0 mt-0.5" />
                <span className={`${txt} text-gray-800 font-semibold`}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      );
    case "reflect":
      return (
        <div className={sheet ? "space-y-4" : "space-y-3"}>
          {s.scenario && (
            <div className={`${sheet ? "bg-amber-50 border border-amber-200" : `${P.light} border ${P.border} border-opacity-30`} rounded-2xl p-4`}>
              <p className={`${txt} font-bold text-gray-800 leading-relaxed`}>{s.scenario}</p>
            </div>
          )}
          {s.questions.map((q, i) => (
            <div key={i} className={sheet ? "" : `${tile ? "" : `${P.light} rounded-xl p-3`}`}>
              <p className={`${txt} font-bold text-gray-700 mb-1`}>{i + 1}. {q}</p>
              <Lines n={s.lines ?? 2} color={sheet ? "border-gray-300" : "border-gray-200"} />
            </div>
          ))}
        </div>
      );
    case "write":
      return (
        <div>
          <p className={`${txt} text-gray-600 leading-relaxed mb-1`}>{s.prompt}</p>
          <Lines n={s.lines ?? 4} color={sheet ? "border-gray-300" : "border-gray-200"} />
        </div>
      );
    case "prayer":
      return tile ? (
        <div className={`flex ${sheet ? "gap-4" : "flex-col justify-between gap-2"} h-full`}>
          <p className={`flex-1 ${sub} text-gray-700 italic leading-relaxed`}>{s.text}</p>
          <span className={`${sheet ? "text-4xl md:text-6xl" : "text-4xl"} flex-shrink-0 self-end mt-auto`}>🧒</span>
        </div>
      ) : (
        <p className={`${txt} text-gray-700 italic leading-relaxed`}>{s.text}</p>
      );
    default:
      return null;
  }
}

/* ─── the page ─── */

export function Workbook({ lesson, age, variant, palette }: {
  lesson: Lesson;
  age: string;
  /** "card": themed cards inside the lesson page. "sheet": full-width printable workbook page. */
  variant: "card" | "sheet";
  palette?: WorkbookPalette;
}) {
  const sheet = variant === "sheet";
  const P = palette ?? SHEET_PALETTE;
  const sections = resolveWorkbookSections(lesson, age);
  const avoidBreak = { breakInside: "avoid" as const };

  if (sections.length === 0) {
    return <p className="text-sm text-gray-500 italic p-6 text-center">No workbook activities for this lesson yet.</p>;
  }

  /* ── Ages 0-4: playful 2×2 tiles ── */
  if (age === "0-4") {
    return (
      <div className={sheet
        ? "grid grid-cols-2 divide-x divide-y divide-gray-200 h-full"
        : "grid grid-cols-2 gap-3"}
        style={sheet ? { minHeight: "calc(100vh - 140px)" } : undefined}>
        {sections.map((s, i) => {
          const meta = KIND_META[s.kind];
          const color = meta.color(P);
          const title = s.title ?? meta.title;
          return (
            <div key={i} style={avoidBreak}
              className={sheet ? "flex flex-col" : "bg-white rounded-[14px] overflow-hidden border border-ld-text/[.08] flex flex-col"}>
              <div className={`${color} text-white ${sheet ? "px-4 md:px-6 py-2.5" : "px-3 py-2"} flex items-center gap-2`}>
                <span className="text-base">{meta.icon}</span>
                <span className={`${sheet ? "text-xs md:text-sm" : "text-xs"} font-black uppercase tracking-wide`}>{title}</span>
              </div>
              <div className={`flex-1 ${sheet ? "p-4 md:p-6" : "p-3 md:p-4"}`}>
                <SectionBody s={s} lesson={lesson} P={P} sheet={sheet} tile />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  /* ── Ages 5-9 / 10-12 / 13-19: two balanced columns ── */
  const badges = age === "5-9";
  const [left, right] = splitColumns(sections);
  let letter = 0;

  const renderSection = (s: WorkbookSection, i: number) => {
    const meta = KIND_META[s.kind];
    const color = meta.color(P);
    const title = s.title ?? meta.title;
    const n = letter++;

    if (s.kind === "prayer") {
      return (
        <div key={i} style={avoidBreak} className={`bg-ld-primary-soft border-l-4 border-ld-primary rounded-r-xl p-4 ${sheet ? "mt-2" : ""}`}>
          <p className="text-[11px] font-extrabold text-ld-primary uppercase tracking-[.08em] mb-2">{title}</p>
          <SectionBody s={s} lesson={lesson} P={P} sheet={sheet} tile={false} />
        </div>
      );
    }
    return (
      <div key={i} style={avoidBreak}>
        {badges ? (
          <div className="flex items-center gap-2 mb-3">
            <div className={`${n === 0 ? P.bg : color} text-white ${sheet ? "rounded-full w-8 h-8 text-sm" : "rounded-2xl w-9 h-9 text-base shadow-sm"} flex items-center justify-center font-black flex-shrink-0`}>
              {String.fromCharCode(65 + (n % 26))}
            </div>
            <span className={`${sheet ? "text-sm md:text-base text-gray-700" : `text-sm ${n === 0 ? P.text : "text-gray-700"}`} font-black uppercase tracking-wide`}>{title}</span>
          </div>
        ) : (
          <div className={`${n === 0 ? P.bg : color} text-white ${sheet ? "rounded-xl px-4 py-2 inline-flex" : "rounded-2xl px-4 py-2.5 flex"} items-center gap-2 mb-3`}>
            <span className="text-lg">{meta.icon}</span>
            <span className="text-sm font-black uppercase tracking-wide">{title}</span>
          </div>
        )}
        <SectionBody s={s} lesson={lesson} P={P} sheet={sheet} tile={false} />
      </div>
    );
  };

  const colCls = sheet
    ? "p-6 md:p-8 space-y-6"
    : "bg-white rounded-[14px] border border-ld-text/[.08] p-4 md:p-5 space-y-5";

  return (
    <div className={sheet
      ? "grid grid-cols-1 md:grid-cols-2 divide-x-0 md:divide-x divide-gray-200"
      : "grid grid-cols-1 min-[900px]:grid-cols-2 gap-3.5 items-start"}>
      <div className={`${colCls} ${sheet ? "border-b md:border-b-0 border-gray-100" : ""}`}>{left.map(renderSection)}</div>
      {right.length > 0 && <div className={colCls}>{right.map(renderSection)}</div>}
    </div>
  );
}
