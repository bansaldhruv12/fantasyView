import Link from "next/link";
import { GoBackButton } from "@/components/go-back-button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <p className="text-[8rem] font-extrabold leading-none text-border select-none">
        404
      </p>

      <h1 className="mt-4 text-2xl font-bold text-foreground">
        Page not found
      </h1>

      <p className="mt-2 text-muted-foreground text-center max-w-sm">
        The page you are looking for does not exist or has been moved.
      </p>

      <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/80"
        >
          Go Home
        </Link>

        <GoBackButton />
      </div>
    </div>
  );
}
