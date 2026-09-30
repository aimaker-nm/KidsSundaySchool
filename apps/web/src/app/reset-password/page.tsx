import { Suspense } from "react";
import ResetPasswordClient from "./ResetPasswordClient";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="text-gray-400 animate-pulse font-bold">Loading…</span>
      </div>
    }>
      <ResetPasswordClient />
    </Suspense>
  );
}
