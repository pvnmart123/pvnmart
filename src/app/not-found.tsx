import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md text-center space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-ink-muted">404</p>
        <h1 className="font-editorial text-4xl text-ink">Page not found</h1>
        <p className="text-sm text-ink-secondary">
          The page or product you are looking for may have been moved or is no
          longer available.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

