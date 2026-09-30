"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function ResetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirm,     setConfirm]     = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [done,        setDone]        = useState(false);

  const api = process.env.NEXT_PUBLIC_API_URL;

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirm) { setError("Passwords do not match"); return; }
    if (newPassword.length < 8)  { setError("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${api}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!token) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full text-center">
        <p className="text-4xl mb-4">⚠️</p>
        <p className="text-gray-700 font-bold mb-2">Invalid reset link</p>
        <p className="text-gray-400 text-sm mb-6">This link is missing the reset token.</p>
        <button onClick={() => router.push("/")}
          className="w-full bg-purple-800 text-white font-black py-3 rounded-xl text-sm">
          Back to Login
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-purple-800 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <span className="text-2xl">🔑</span>
          </div>
          <h1 className="text-gray-900 font-black text-xl">The Growing Disciples</h1>
          <p className="text-gray-400 text-sm mt-1">Set a new password</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
          <div className="bg-purple-800 px-6 py-3">
            <p className="text-white font-black text-sm uppercase tracking-widest">Reset Password</p>
          </div>

          <div className="p-6">
            {done ? (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-3xl">✅</span>
                </div>
                <div>
                  <p className="text-gray-900 font-black text-lg">Password updated!</p>
                  <p className="text-gray-400 text-sm mt-1">You can now log in with your new password.</p>
                </div>
                <button onClick={() => router.push("/")}
                  className="w-full bg-purple-800 hover:bg-purple-900 text-white font-black py-3 rounded-xl text-sm transition">
                  Go to Login →
                </button>
              </div>
            ) : (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    required
                    className="w-full border-2 border-gray-200 focus:border-purple-500 rounded-xl px-4 py-3 text-sm outline-none transition bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repeat new password"
                    required
                    className="w-full border-2 border-gray-200 focus:border-purple-500 rounded-xl px-4 py-3 text-sm outline-none transition bg-gray-50"
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
                    <span className="text-red-500">⚠</span>
                    <p className="text-red-600 text-sm font-semibold">{error}</p>
                  </div>
                )}

                <button type="submit" disabled={loading}
                  className="w-full bg-purple-800 hover:bg-purple-900 disabled:opacity-50 text-white font-black py-3.5 rounded-xl text-base shadow transition">
                  {loading ? "Saving…" : "Set New Password →"}
                </button>

                <button type="button" onClick={() => router.push("/")}
                  className="w-full text-sm text-gray-400 hover:text-gray-700 py-2 transition">
                  Cancel — Back to login
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
