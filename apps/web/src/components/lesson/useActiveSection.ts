"use client";
import { useEffect, useState } from "react";

/**
 * Which of the given section ids is "current" while scrolling, for the jump chips in the
 * lesson header. A section is current when it crosses a band just under the sticky header
 * (top 45% of the viewport); the first such section in document order wins. When `endId`
 * (the page footer) is on screen the last section is current, so a short final section
 * still highlights at the bottom of the page.
 */
export function useActiveSection(ids: readonly string[], ready: boolean, endId?: string): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    if (!ready || typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;

    const visible = new Map<string, boolean>();
    let endVisible = false;
    const update = () => {
      if (endVisible) { setActive(ids[ids.length - 1]); return; }
      const first = ids.find((id) => visible.get(id));
      if (first) setActive(first);
    };

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) visible.set(e.target.id, e.isIntersecting);
      update();
    }, { rootMargin: "-96px 0px -55% 0px", threshold: 0 });
    els.forEach((el) => io.observe(el));

    let endIo: IntersectionObserver | null = null;
    const endEl = endId ? document.getElementById(endId) : null;
    if (endEl) {
      endIo = new IntersectionObserver((entries) => {
        endVisible = entries.some((e) => e.isIntersecting);
        update();
      }, { threshold: 0 });
      endIo.observe(endEl);
    }

    setActive((a) => a ?? ids[0]);
    return () => { io.disconnect(); endIo?.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key, endId]);

  return active;
}
