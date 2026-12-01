"use client";

import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md rounded-md border border-hairline bg-surface p-8 text-center space-y-4">
        <p className="text-xs uppercase tracking-[0.18em] text-red-700">
          Unexpected Error
        </p>
        <h2 className="font-editorial text-2xl text-ink">
          Something went wrong
        </h2>
        <p className="text-xs text-ink-secondary leading-relaxed">
          {error.message || "We encountered an issue loading this view."}
        </p>
        <Button onClick={reset}>Try Again</Button>
      </div>
    </div>
  );
}

