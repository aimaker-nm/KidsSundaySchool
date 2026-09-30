/**
 * Copies the shared brand SVGs (BRAND_DIR = ../web/public/brand) into public/brand so Remotion can
 * serve them via staticFile(). Missing files are reported, not fatal: components fall back to inline SVGs.
 *
 * Run automatically by `npm run studio`, `npm run render`, `npm run stills`; or `npx tsx scripts/sync-brand.ts`.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { BRAND_DIR } from "../src/brand";

export const VIDEO_ROOT = path.resolve(import.meta.dirname ?? __dirname, "..");
export const PUBLIC_DIR = path.join(VIDEO_ROOT, "public");

const WANTED = ["logo-mark.svg", "logo-lockup.svg", "logo-lockup-white.svg", "logo-lockup-mono.svg", "pip.svg", "zuri.svg", "theo.svg", "nia.svg"];

export function syncBrand(): { copied: string[]; missing: string[] } {
  const src = path.resolve(VIDEO_ROOT, BRAND_DIR);
  const dest = path.join(PUBLIC_DIR, "brand");
  mkdirSync(dest, { recursive: true });
  const copied: string[] = [];
  const missing: string[] = [];
  const available = existsSync(src) ? new Set(readdirSync(src)) : new Set<string>();
  for (const f of WANTED) {
    if (available.has(f)) {
      copyFileSync(path.join(src, f), path.join(dest, f));
      copied.push(f);
    } else {
      missing.push(f);
    }
  }
  // Copy any other svg/png the brand folder holds too, so future assets are available.
  for (const f of available) {
    if (!WANTED.includes(f) && /\.(svg|png)$/i.test(f)) {
      copyFileSync(path.join(src, f), path.join(dest, f));
    }
  }
  return { copied, missing };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? __filename);
if (isMain) {
  const { copied, missing } = syncBrand();
  console.log(`[sync-brand] copied ${copied.length} file(s) from ${BRAND_DIR}: ${copied.join(", ") || "(none)"}`);
  if (missing.length) console.log(`[sync-brand] missing (inline fallback will be used): ${missing.join(", ")}`);
}
