"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { Mascot } from "@/components/brand/Mascot";
import { Sunburst, MascotHill, AgeBadgeRow, ValuesStrip } from "@/components/marketing/Sunburst";
import { IconChurch, IconMail } from "@/components/icons";
import { api } from "@/lib/api";
import { setToken, takeReturnTo } from "@/lib/auth";
import { rootUrl } from "@/lib/subdomain";

export function ChurchLoginClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [church, setChurch]   = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    api.get(`/auth/church/${slug}`)
      .then(setChurch)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setSubmitting(true);
    try {
      const d = await api.post("/auth/login", { email, password, churchSlug: slug });
      setToken(d.token);
      router.push(takeReturnTo() ?? "/dashboard");
    } catch (e: any) { setErr(e.message); setSubmitting(false); }
  }

  async function forgot(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setForgotSent(true);
    } catch (e: any) { setErr(e.message); }
    finally { setSubmitting(false); }
  }

  if (loading) return (
    <div className="min-h-screen bg-ld-bg flex items-center justify-center">
      <div className="animate-spin w-12 h-12 border-4 border-ld-primary border-t-transparent rounded-full" role="status" aria-label="Loading" />
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-ld-bg text-ld-text font-body flex items-center justify-center p-4">
      <div className="bg-ld-surface rounded-ld shadow-ld p-6 max-w-md w-full text-center">
        <Mascot age="10-12" className="w-24 mx-auto mb-3" decorative />
        <h2 className="font-display font-bold text-xl">Church not found</h2>
        <p className="text-sm text-[#6B5E85] font-semibold mt-2">This church sign-in page doesn't exist.</p>
        <a href={rootUrl()} className="inline-block mt-4 text-ld-primary font-extrabold hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">← Go to main site</a>
      </div>
    </div>
  );

  const churchName: string = church?.name ?? "your church";

  return (
    <main className="min-h-screen bg-ld-bg text-ld-text font-body overflow-x-hidden flex flex-col">
      {/* ── Top nav ── */}
      <header className="bg-ld-surface border-b border-ld-text/[.06]">
        <div className="max-w-[1180px] mx-auto px-4 md:px-10 py-2.5 flex items-center gap-2.5">
          <LogoMark className="w-8 h-8 md:w-9 md:h-9" />
          <Wordmark className="text-base md:text-lg" />
          <a href={rootUrl()} className="ml-auto text-xs sm:text-sm font-bold text-[#6B5E85] hover:text-ld-primary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Not your church? →</a>
        </div>
      </header>

      {/* ── Sunrise hero with the church name ── */}
      <Sunburst className="flex-1">
        <div className="max-w-[1180px] mx-auto px-4 md:px-10 pt-6 md:pt-10">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-9 items-start">
            <div className="min-w-0">
              <Badge color="gray" className="!bg-white/75 !text-ld-text"><IconChurch className="w-3.5 h-3.5" />{churchName}</Badge>
              <h1 className="font-display font-bold text-[32px] leading-[1.08] sm:text-[42px] lg:text-[50px] mt-3 max-w-[560px]">
                Sunday school at {churchName}.
              </h1>
              <p className="font-semibold text-[15px] sm:text-[17px] mt-3 max-w-[520px]">
                Admins and teachers, sign in to open this week's lessons, your class list and attendance.
              </p>
              <AgeBadgeRow className="mt-4" />
              <p className="hidden lg:block text-sm font-bold mt-5">“Train up a child in the way he should go…” · Proverbs 22:6</p>
              <MascotHill className="mt-5 lg:mt-6 -mx-4 md:-mx-10 lg:mx-0" />
            </div>

            <div className="pb-6 lg:pb-10 -mt-2 lg:mt-0">
              <div className="bg-ld-surface rounded-ld shadow-ld p-4 sm:p-5">
                {mode === "forgot" ? (
                  forgotSent ? (
                    <div className="text-center py-2 space-y-3">
                      <div className="w-14 h-14 bg-ld-age-5-9-soft text-ld-age-5-9 rounded-full grid place-items-center mx-auto"><IconMail className="w-7 h-7" /></div>
                      <h2 className="font-display font-semibold text-lg">Check your email</h2>
                      <p className="text-sm text-[#6B5E85] font-semibold">If that address is registered at {churchName}, we've sent you a reset link. It expires in 1 hour.</p>
                      <Button variant="secondary" onClick={() => { setMode("login"); setForgotSent(false); setEmail(""); }} className="w-full">Back to sign in</Button>
                    </div>
                  ) : (
                    <form onSubmit={forgot} className="space-y-3">
                      <button type="button" onClick={() => setMode("login")} className="text-sm text-[#6B5E85] hover:text-ld-primary font-bold rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">← Back</button>
                      <h2 className="font-display font-bold text-[22px]">Reset your password</h2>
                      <Input label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
                      {err && <Notice kind="err">{err}</Notice>}
                      <Button type="submit" loading={submitting} className="w-full" size="lg">Send reset link</Button>
                    </form>
                  )
                ) : (
                  <form onSubmit={signIn} className="space-y-2.5">
                    <div>
                      <h2 className="font-display font-bold text-[22px]">Sign in</h2>
                      <p className="text-[13px] text-[#6B5E85] font-semibold mt-0.5">{churchName} · admins and teachers</p>
                    </div>
                    <Input label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" autoComplete="email" />
                    <Input label="Password" type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
                    {err && <Notice kind="err">{err}</Notice>}
                    <Button type="submit" loading={submitting} className="w-full mt-1" size="lg">Sign in</Button>
                    <div className="flex justify-between items-center pt-1 text-xs font-semibold">
                      <button type="button" onClick={() => { setMode("forgot"); setErr(""); }} className="text-ld-primary font-extrabold hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Forgot password?</button>
                      <a href={rootUrl()} className="text-[#6B5E85] hover:text-ld-primary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">Not your church? →</a>
                    </div>
                  </form>
                )}
              </div>
              <p className="text-center text-xs font-bold mt-4 text-ld-text/80">
                Powered by <a href={rootUrl()} className="underline hover:text-ld-primary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50">The Growing Disciples</a>
              </p>
            </div>
          </div>
        </div>
      </Sunburst>

      <ValuesStrip compact />
    </main>
  );
}
