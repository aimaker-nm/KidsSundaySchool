import { Suspense } from "react";
import SuperAdminClient from "./SuperAdminClient";

export default function SuperAdminPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-ld-bg flex items-center justify-center" role="status" aria-label="Loading">
        <span className="font-display font-semibold text-ld-primary text-lg animate-pulse">Loading…</span>
      </div>
    }>
      <SuperAdminClient />
    </Suspense>
  );
}
