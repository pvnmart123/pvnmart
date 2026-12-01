"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, Trash2 } from "lucide-react";

export function ProductListActions({
  productId,
  isArchived,
}: {
  productId: string;
  isArchived: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const handleAction = async (mode: "archive" | "hard") => {
    const confirmMsg =
      mode === "hard"
        ? "Permanently delete this product? If it has existing orders, deletion will be blocked."
        : "Archive this product and hide it from the storefront?";

    if (!window.confirm(confirmMsg)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}?mode=${mode}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        window.alert(json.error ?? "Action failed.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-2">
      {!isArchived && (
        <button
          type="button"
          disabled={busy}
          onClick={() => handleAction("archive")}
          className="p-1 text-ink-muted hover:text-amber-800 cursor-pointer"
          title="Archive product"
        >
          <Archive className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => handleAction("hard")}
        className="p-1 text-ink-muted hover:text-red-700 cursor-pointer"
        title="Delete product"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

