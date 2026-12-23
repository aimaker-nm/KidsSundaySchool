import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { Mascot } from "@/components/brand/Mascot";

/** Static 404 page (exported as out/404.html; Cloudflare Pages serves it for unknown paths). */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-ld-bg text-ld-text font-body flex items-center justify-center p-4">
      <div className="bg-ld-surface rounded-ld shadow-ld p-6 md:p-8 max-w-md w-full text-center">
        <Mascot age="10-12" className="w-24 mx-auto" decorative />
        <p className="text-[11px] font-extrabold uppercase tracking-[.12em] text-ld-primary mt-3">Page not found</p>
        <h1 className="font-display font-bold text-[26px] leading-tight mt-1">Oops, this page wandered off</h1>
        <p className="text-sm text-[#6B5E85] font-semibold mt-2">
          The link may be old or mistyped. Let&rsquo;s get you back to familiar ground.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center justify-center gap-2 font-display font-semibold text-sm px-5 py-2.5 rounded-ld-sm bg-ld-primary text-white shadow-ld-btn hover:bg-ld-primary-dark active:translate-y-[2px] active:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50 focus-visible:ring-offset-2"
        >
          <LogoMark className="w-5 h-5" /> Go to the home page
        </Link>
      </div>
    </main>
  );
}
