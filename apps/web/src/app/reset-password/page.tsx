import { Suspense } from "react";
import ResetPasswordClient from "./ResetPasswordClient";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-ld-bg flex items-center justify-center">
        <span className="text-[#6B5E85] animate-pulse font-bold">Loading…</span>
      </div>
    }>
      <ResetPasswordClient />
    </Suspense>
  );
}
