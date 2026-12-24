"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ChildHome } from "@kss/types";
import { childApi } from "@/lib/api";
import { ageUi } from "@/components/lesson/ageUi";
import { Icon, type IconName } from "@/components/lesson/Icon";

const MUTED = "text-[#6B5E85]";

/**
 * Parent and child home, opened from the magic link (design/layouts.html, screen 4):
 * greeting card with the age-group mascot, this week's lesson, three big buttons, the
 * memory verse and a progress grid with one tile per available week.
 */
export default function ChildPage() {
  const router = useRouter();
  const [data, setData] = useState<ChildHome | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  /** "notFound": bad / missing link (4xx). "failed": network error or 5xx, worth retrying. */
  const [loadError, setLoadError] = useState<"notFound" | "failed" | null>(null);

  function load(t: string) {
    setLoading(true); setLoadError(null);
    childApi.home(t)
      .then((res) => {
        if (res.ok) setData(res.data);
        else { setData(null); setLoadError(res.status >= 500 ? "failed" : "notFound"); }
      })
      .catch(() => { setData(null); setLoadError("failed"); })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token");
    if (!t) { setLoadError("notFound"); setLoading(false); return; }
    setToken(t);
    load(t);
  }, []);

  /** Every in-app link carries the magic token so the lesson pages can load without a teacher JWT. */
  const lessonHref = (weekId: number, ageGroup: string, sub: "" | "teaching" | "workbook" | "video") =>
    `/lesson/${weekId}/${encodeURIComponent(ageGroup)}${sub ? `/${sub}` : ""}?token=${encodeURIComponent(token ?? "")}`;

  if (loading) return (
    <main className="min-h-screen bg-ld-bg flex items-center justify-center font-body">
      <div className="text-center">
        <img src="/brand/logo-mark.svg" alt="" className="w-14 h-14 mx-auto animate-bounce" />
        <p className="font-display font-semibold text-ld-primary text-lg animate-pulse mt-2">Loading your class…</p>
      </div>
    </main>
  );

  if (!data) return (
    <main className="min-h-screen bg-ld-bg flex items-center justify-center p-4 font-body">
      <div className="bg-white rounded-ld shadow-ld p-8 max-w-md w-full text-center">
        <img src="/brand/logo-mark.svg" alt="" className="w-12 h-12 mx-auto" />
        {loadError === "failed" ? (
          <>
            <h1 className="font-display font-bold text-ld-text text-2xl mt-3">Couldn&rsquo;t load, try again</h1>
            <p className={`${MUTED} mt-1`}>Check your internet connection and try again.</p>
            {token && (
              <button type="button" onClick={() => load(token)}
                className="mt-5 inline-flex items-center justify-center bg-ld-primary text-white font-display font-semibold text-sm px-4 py-2 rounded-ld-sm shadow-ld-btn hover:bg-ld-primary-dark active:translate-y-px active:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2">
                Try again
              </button>
            )}
          </>
        ) : (
          <>
            <h1 className="font-display font-bold text-ld-text text-2xl mt-3">Link not found</h1>
            <p className={`${MUTED} mt-1`}>Ask your teacher for a new link.</p>
          </>
        )}
      </div>
    </main>
  );

  const { student, completions, currentLesson, currentWeek } = data;
  const A = ageUi(student.ageGroup);
  const firstName = student.name.split(" ")[0];

  // One tile per available week: the home endpoint returns the current week and the completed
  // weeks, so tiles run 1..currentWeek (or further if a later week was already completed).
  const doneByWeek = new Map(completions.map((c) => [c.weekId, c]));
  const totalWeeks = Math.max(currentWeek?.id ?? 0, ...completions.map((c) => c.weekId));
  const tiles = Array.from({ length: totalWeeks }, (_, i) => {
    const id = i + 1;
    const c = doneByWeek.get(id);
    // done: star. current: this week's lesson (age-tint outline). past: an earlier week not marked
    // complete (neutral, not "locked"). future: only a week after the current one gets the padlock.
    const state: "done" | "current" | "past" | "future" =
      c ? "done"
      : currentWeek?.id === id ? "current"
      : currentWeek && id > currentWeek.id ? "future"
      : "past";
    return { id, done: !!c, state, title: c?.weekTitle ?? (currentWeek?.id === id ? currentWeek.title : "") };
  });
  const TILE_STATUS = { done: "done", current: "this week", past: "not done yet", future: "coming soon" } as const;
  const doneCount = tiles.filter((t) => t.done).length;

  const go = (sub: "teaching" | "video" | "workbook") => () => {
    if (currentWeek) router.push(lessonHref(currentWeek.id, student.ageGroup, sub));
  };

  return (
    <main className={`min-h-screen ${A.soft} text-ld-text font-body overflow-x-hidden`}>
      <div className="mx-auto max-w-[960px] px-4 pt-3 pb-8 md:pt-7 md:pb-10 grid grid-cols-1 min-[1000px]:grid-cols-[1.1fr_.9fr] gap-3 md:gap-4 items-start">

        {/* ── left column ── */}
        <div className="flex flex-col gap-3 md:gap-4 min-w-0">

          {/* Greeting card with the mascot */}
          <section aria-label="Welcome"
            className={`${A.deep} text-white rounded-[24px] shadow-ld px-[18px] pt-[18px] md:p-6 flex items-end md:items-center gap-3 md:gap-[18px] overflow-hidden`}>
            <div className="flex-1 min-w-0 pb-4 md:pb-0">
              <div className="flex items-center gap-2">
                <img src="/brand/logo-mark.svg" alt="" className="w-6 h-6 md:w-7 md:h-7 flex-shrink-0" />
                <span className="text-[10px] md:text-[11px] font-extrabold tracking-[.1em] uppercase opacity-90">The Growing Disciples</span>
              </div>
              <h1 className="font-display font-bold text-[34px] md:text-[40px] leading-[1.1] mt-1 md:mt-2">Hi, {firstName}!</h1>
              <p className="font-bold text-[12.5px] md:text-base mt-0.5 md:mt-1 opacity-95">
                Ages {A.label}{student.className ? ` · ${student.className}` : ""}{currentWeek ? ` · Week ${currentWeek.id}` : ""}
              </p>
            </div>
            <img src={A.mascot.src} alt={A.mascot.name} className="w-[104px] md:w-[140px] flex-shrink-0 -mb-2.5 md:mb-0" />
          </section>

          {/* This week */}
          {currentWeek && (
            <section aria-labelledby="this-week" className="bg-white rounded-[22px] md:rounded-[24px] shadow-ld px-4 py-3.5 md:p-5">
              <div className="flex items-center gap-2.5">
                <span className={`${A.deep} text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full`}>This week</span>
                <span className={`${MUTED} text-xs font-bold`}>Week {currentWeek.id}</span>
              </div>
              <h2 id="this-week" className="font-display font-bold text-[22px] md:text-[26px] leading-tight mt-1.5 md:mt-2">{currentWeek.title}</h2>
              {currentWeek.bigTruth && (
                <div className={`mt-2 md:mt-2.5 ${A.soft} ${A.border} border-l-4 rounded-r-[14px] px-3 py-2 md:px-3.5 md:py-2.5`}>
                  <p className="text-[11px] font-extrabold uppercase tracking-[.08em]" style={{ color: A.ink }}>Big Truth</p>
                  <p className="font-bold text-sm md:text-[15px]">{currentWeek.bigTruth}</p>
                </div>
              )}
            </section>
          )}

          {/* Three big buttons */}
          {currentWeek && (
            <nav aria-label="This week's lesson" className="flex flex-col gap-2.5">
              <BigButton primary icon="book" sq="bg-ld-primary" title="Lesson" sub="Learn the story of the week" onClick={go("teaching")} />
              {(currentLesson?.videoPath || currentLesson?.youtubeUrl) && (
                <BigButton icon="play" sq="bg-ld-secondary" title="Watch video" sub="Story and song" onClick={go("video")} />
              )}
              <BigButton icon="pen" sq={A.deep} title="Workbook" sub="Fun activity and prayer" onClick={go("workbook")} />
            </nav>
          )}
        </div>

        {/* ── right column ── */}
        <div className="flex flex-col gap-3 md:gap-4 min-w-0">

          {/* Memory verse */}
          {currentLesson?.memoryVerse && (
            <section aria-labelledby="memory-verse" className="bg-white rounded-[22px] md:rounded-[24px] shadow-ld border-t-[6px] border-ld-accent px-4 py-3.5 md:p-5">
              <div className="flex items-center gap-2.5">
                <Icon name="book" className="w-[18px] h-[18px] text-ld-secondary flex-shrink-0" />
                <h3 id="memory-verse" className="font-display font-semibold text-[17px] md:text-[19px]">Memory verse</h3>
              </div>
              <blockquote className="mt-2 md:mt-2.5 rounded-[16px] md:rounded-[18px] border-2 border-[#FFE08A] p-3.5 md:p-[18px]"
                style={{ background: "linear-gradient(135deg, #FFF6D6, #FFEBDD)" }}>
                <p className="font-display font-medium text-[20px] md:text-[24px] leading-[1.3]">&ldquo;{currentLesson.memoryVerse}&rdquo;</p>
                {currentLesson.memoryVerseRef && (
                  <p className="text-xs md:text-[13px] font-extrabold text-[#9A4B00] mt-1.5">{currentLesson.memoryVerseRef}</p>
                )}
              </blockquote>
            </section>
          )}

          {/* My progress */}
          <section aria-labelledby="my-progress" className="bg-white rounded-[22px] md:rounded-[24px] shadow-ld px-4 py-3.5 md:p-5">
            <div className="flex items-center gap-2.5">
              <Icon name="star" className="w-[18px] h-[18px] text-ld-secondary flex-shrink-0" />
              <h3 id="my-progress" className="font-display font-semibold text-[17px] md:text-[19px] flex-1 min-w-0">My progress</h3>
              <span className="bg-ld-accent text-ld-text text-[11px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                {doneCount} of {tiles.length} done
              </span>
            </div>
            {tiles.length === 0 ? (
              <p className={`${MUTED} text-sm font-semibold text-center py-5`}>Your first lesson is on its way. Check back soon!</p>
            ) : (
              <ul className="mt-2.5 md:mt-3 grid grid-cols-3 gap-2 list-none p-0 m-0">
                {tiles.map((t) => {
                  const label = `Week ${t.id}${t.title ? `, ${t.title}` : ""}: ${TILE_STATUS[t.state]}`;
                  const cls = `aspect-square rounded-2xl flex flex-col items-center justify-center text-center p-1.5 gap-0.5 ${
                      t.state === "done"
                        ? "bg-gradient-to-br from-ld-accent to-ld-secondary text-ld-text shadow-[0_4px_0_#D9A900]"
                        : t.state === "current"
                        ? `${A.soft} border-2 ${A.border} text-ld-text`
                        : t.state === "past"
                        ? "bg-white border-2 border-[#DED6EA] text-[#6B5E85]"
                        : "bg-white border-2 border-dashed border-[#DED6EA] text-[#9C92B0]"
                    }`;
                  const inner = (
                    <>
                    {t.state === "done" && <Icon name="star" className="w-[22px] h-[22px]" />}
                    {t.state === "future" && <Icon name="lock" className="w-[22px] h-[22px]" />}
                    {t.state === "current" && (
                      <span className={`${A.deep} text-white text-[9.5px] font-extrabold px-2 py-0.5 rounded-full`}>This week</span>
                    )}
                    <span className="font-display font-semibold text-xs">Week {t.id}</span>
                    {t.state === "past"
                      ? <span className="text-[9.5px] leading-[1.15] font-bold">Not done yet</span>
                      : t.title && <span className="text-[9.5px] leading-[1.15] font-bold line-clamp-2">{t.title}</span>}
                    </>
                  );
                  // Done, current and past weeks open that week's lesson; future weeks stay locked.
                  return (
                    <li key={t.id} title={t.title || `Week ${t.id}`}>
                      {t.state === "future" ? (
                        <div role="img" aria-label={label} className={cls}>{inner}</div>
                      ) : (
                        <a href={lessonHref(t.id, student.ageGroup, "")} aria-label={label}
                          className={`${cls} transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2`}>
                          {inner}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className={`${MUTED} text-xs mt-2.5`}>Stars appear when your teacher marks the lesson complete.</p>
          </section>

          {/* Footer verse */}
          <p className={`${MUTED} text-center text-[11.5px] md:text-xs font-bold italic pt-1`}>
            &ldquo;Let the little children come to me&hellip;&rdquo; Matthew 19:14
          </p>
        </div>
      </div>
    </main>
  );
}

function BigButton({ icon, sq, title, sub, primary, onClick }: {
  icon: IconName; sq: string; title: string; sub: string; primary?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className={`w-full text-left flex items-center gap-3.5 bg-white rounded-[20px] shadow-ld p-3.5 border-2 transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[.99] ${
        primary ? "border-ld-primary" : "border-transparent"
      }`}>
      <span className={`w-[54px] h-[54px] rounded-2xl grid place-items-center text-white flex-shrink-0 ${sq}`}>
        <Icon name={icon} className="w-[26px] h-[26px]" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-display font-bold text-lg leading-tight text-ld-text">{title}</span>
        <span className={`block text-xs font-bold ${MUTED}`}>{sub}</span>
      </span>
      <Icon name="arrow" className="w-[18px] h-[18px] text-[#C9C0D8] flex-shrink-0" />
    </button>
  );
}
