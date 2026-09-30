"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";
import { setToken } from "@/lib/auth";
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
      router.push("/dashboard");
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
    <div className="min-h-screen bg-purple-900 flex items-center justify-center">
      <div className="animate-spin w-12 h-12 border-4 border-white border-t-transparent rounded-full" />
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 to-purple-950 flex items-center justify-center p-4">
      <Card className="max-w-md text-center">
        <div className="text-5xl mb-3">🤔</div>
        <h2 className="text-xl font-black text-gray-900">Church not found</h2>
        <p className="text-sm text-gray-500 mt-2">This church sign-in page doesn't exist.</p>
        <a href={rootUrl()} className="inline-block mt-4 text-purple-700 font-black hover:underline">← Go to main site</a>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-purple-800 to-purple-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative sparkles */}
      <div className="absolute top-10 left-10 text-yellow-300 text-4xl animate-pulse">★</div>
      <div className="absolute top-1/3 right-16 text-orange-300 text-3xl animate-pulse" style={{ animationDelay: "0.5s" }}>✦</div>
      <div className="absolute bottom-20 left-1/4 text-pink-300 text-2xl animate-pulse" style={{ animationDelay: "1s" }}>✧</div>

      <div className="w-full max-w-md relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-3 mb-3">
            <img src="/logo.png?v=5" alt="The Growing Disciples" className="h-20 w-auto object-contain drop-shadow-2xl" />
          </div>
          <div className="bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5 inline-block mb-3">
            <p className="text-purple-200 text-xs font-black uppercase tracking-widest">⛪ {church?.name}</p>
          </div>
          <h1 className="text-white text-2xl md:text-3xl font-black">Sunday School Portal</h1>
          <p className="text-purple-200 text-sm mt-1">Sign in to your class</p>
        </div>

        {/* Card */}
        <Card className="shadow-2xl">
          {mode === "forgot" ? (
            forgotSent ? (
              <div className="text-center py-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-3xl">✉️</span>
                </div>
                <h3 className="font-black text-gray-900 text-lg">Check your email</h3>
                <p className="text-sm text-gray-500 mt-1">If that address is registered at {church?.name}, we've sent you a reset link. It expires in 1 hour.</p>
                <Button variant="secondary" onClick={() => { setMode("login"); setForgotSent(false); setEmail(""); }} className="mt-4 w-full">Back to sign in</Button>
              </div>
            ) : (
              <form onSubmit={forgot} className="space-y-3">
                <button type="button" onClick={() => setMode("login")} className="text-sm text-gray-400 hover:text-gray-700 font-semibold">← Back</button>
                <h3 className="font-black text-gray-900 text-lg">Reset your password</h3>
                <Input label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
                {err && <p className="text-red-600 text-sm font-semibold">{err}</p>}
                <Button type="submit" loading={submitting} className="w-full">Send reset link</Button>
              </form>
            )
          ) : (
            <form onSubmit={signIn} className="space-y-3">
              <h3 className="font-black text-gray-900 text-lg">Sign in</h3>
              <Input label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" />
              <Input label="Password" type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
              {err && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  <p className="text-red-700 text-sm font-semibold">⚠ {err}</p>
                </div>
              )}
              <Button type="submit" loading={submitting} className="w-full" size="lg">Sign in →</Button>
              <div className="flex justify-between items-center pt-1">
                <button type="button" onClick={() => { setMode("forgot"); setErr(""); }} className="text-sm text-purple-700 hover:underline font-bold">Forgot password?</button>
                <a href={rootUrl()} className="text-xs text-gray-400 hover:text-gray-700">Not your church? →</a>
              </div>
            </form>
          )}
        </Card>

        <p className="text-center text-purple-300 text-xs mt-6 font-semibold">Powered by <a href={rootUrl()} className="underline hover:text-white">The Growing Disciples</a></p>
      </div>
    </div>
  );
}
