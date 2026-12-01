import Link from "next/link";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="border border-hairline bg-surface rounded-md py-16 px-6 text-center max-w-lg mx-auto">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-subtle text-ink-secondary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-medium text-ink">{title}</h3>
      <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
        {description}
      </p>
      {actionLabel && actionHref && (
        <div className="mt-6">
          <Link
            href={actionHref}
            className="inline-flex items-center justify-center h-10 px-5 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors"
          >
            {actionLabel}
          </Link>
        </div>
      )}
    </div>
  );
}

