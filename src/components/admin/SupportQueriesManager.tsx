"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mail, MessageSquareText, Phone, CheckCircle2 } from "lucide-react";
import type { SupportQuery, SupportQueryStatus } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/format";

const STATUS_BADGE: Record<
  SupportQueryStatus,
  { label: string; tone: "warning" | "info" | "success" }
> = {
  open: { label: "Open", tone: "warning" },
  in_progress: { label: "In Progress", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
};

export function SupportQueriesManager({
  initialQueries,
}: {
  initialQueries: SupportQuery[];
}) {
  const router = useRouter();
  const [queries, setQueries] = React.useState(initialQueries);
  const [filter, setFilter] = React.useState<"all" | SupportQueryStatus>("all");
  const [notes, setNotes] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      initialQueries.map((q) => [q.id, q.admin_note ?? ""])
    )
  );
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const filtered =
    filter === "all" ? queries : queries.filter((q) => q.status === filter);

  const handleUpdate = async (
    id: string,
    nextStatus: SupportQueryStatus
  ) => {
    setSavingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/support/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          adminNote: notes[id]?.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update query.");
        return;
      }
      setQueries((prev) =>
        prev.map((q) => (q.id === id ? (json.query as SupportQuery) : q))
      );
      router.refresh();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All (${queries.length})` },
            {
              key: "open",
              label: `Open (${queries.filter((q) => q.status === "open").length})`,
            },
            {
              key: "in_progress",
              label: `In Progress (${
                queries.filter((q) => q.status === "in_progress").length
              })`,
            },
            {
              key: "resolved",
              label: `Resolved (${
                queries.filter((q) => q.status === "resolved").length
              })`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`h-9 px-3.5 rounded-sm border text-xs font-medium transition-colors cursor-pointer ${
              filter === tab.key
                ? "bg-accent text-white border-accent"
                : "bg-surface text-ink-secondary border-hairline hover:border-ink/40"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="No help queries in this view"
          description="Customer questions submitted from the bottom-right Help widget on the storefront will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const badge = STATUS_BADGE[q.status];
            return (
              <div
                key={q.id}
                className="rounded-md border border-hairline bg-surface p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-ink">
                        {q.subject}
                      </h2>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      From <strong className="text-ink">{q.name}</strong> &middot;{" "}
                      {formatDate(q.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                    {q.email && (
                      <a
                        href={`mailto:${q.email}`}
                        className="inline-flex items-center gap-1 hover:text-accent"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {q.email}
                      </a>
                    )}
                    {q.phone && (
                      <a
                        href={`tel:${q.phone}`}
                        className="inline-flex items-center gap-1 hover:text-accent"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {q.phone}
                      </a>
                    )}
                  </div>
                </div>

                <p className="rounded-sm bg-canvas border border-hairline p-3.5 text-sm text-ink leading-relaxed whitespace-pre-wrap">
                  {q.message}
                </p>

                <div className="grid gap-3 md:grid-cols-12 md:items-end">
                  <div className="md:col-span-7">
                    <label className="block text-[11px] font-medium text-ink-muted mb-1">
                      Internal Resolution Note
                    </label>
                    <input
                      type="text"
                      value={notes[q.id] ?? ""}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder="Add internal note (e.g. Called customer, shared tracking link)"
                      className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-5 flex flex-wrap justify-start md:justify-end gap-2">
                    {q.status !== "in_progress" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        loading={savingId === q.id}
                        onClick={() => handleUpdate(q.id, "in_progress")}
                      >
                        Mark In Progress
                      </Button>
                    )}
                    {q.status !== "resolved" ? (
                      <Button
                        type="button"
                        size="sm"
                        loading={savingId === q.id}
                        onClick={() => handleUpdate(q.id, "resolved")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Resolved
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        loading={savingId === q.id}
                        onClick={() => handleUpdate(q.id, "open")}
                      >
                        Reopen
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

