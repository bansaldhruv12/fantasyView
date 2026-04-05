"use client";

import { useRouter } from "next/navigation";

export function GoBackButton() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.back()}
      className="inline-flex items-center justify-center rounded-md bg-muted border border-border px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted/80"
    >
      Go Back
    </button>
  );
}
