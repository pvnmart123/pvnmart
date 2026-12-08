"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import type { Category } from "@/types/database";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { Badge } from "@/components/ui/Badge";

export function CategoryManager({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [categories, setCategories] =
    React.useState<Category[]>(initialCategories);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState("0");
  const [isActive, setIsActive] = React.useState(true);
  const [uploading, setUploading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setSortOrder("0");
    setIsActive(true);
    setError(null);
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setImageUrl(cat.image_url ?? "");
    setSortOrder(String(cat.sort_order));
    setIsActive(cat.is_active);
    setError(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "categories");
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Upload failed.");
        return;
      }
      setImageUrl(json.url);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        description,
        imageUrl: imageUrl || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };

      const url = editingId
        ? `/api/admin/categories/${editingId}`
        : "/api/admin/categories";

      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Failed to save category.";
        setError(msg);
        toast.error(msg);
        return;
      }

      if (editingId) {
        setCategories((prev) =>
          prev.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  name: payload.name,
                  slug: payload.slug,
                  description: payload.description,
                  image_url: payload.imageUrl,
                  sort_order: payload.sortOrder,
                  is_active: payload.isActive,
                }
              : c
          )
        );
        toast.success(`Category "${payload.name}" updated.`);
      } else if (json.category) {
        setCategories((prev) => [...prev, json.category]);
        toast.success(`Category "${payload.name}" created.`);
      }

      resetForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this category?")) return;
    setError(null);
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      const msg = json.error ?? "Failed to delete category.";
      setError(msg);
      toast.error(msg);
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (editingId === id) resetForm();
    toast.info("Category deleted.");
    router.refresh();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-md border border-hairline bg-surface p-6 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
            {editingId ? "Edit Category" : "New Category"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-ink-secondary hover:text-ink cursor-pointer"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Name *
          </label>
          <input
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editingId) setSlug(slugify(e.target.value));
            }}
            className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Slug *
          </label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-hairline bg-canvas p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Category Image URL
          </label>
          <div className="flex gap-2">
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="h-9 flex-1 rounded-md border border-hairline bg-canvas px-3 text-xs"
            />
            <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-hairline bg-canvas text-xs font-medium cursor-pointer hover:bg-subtle">
              <Upload className="h-3.5 w-3.5 text-accent" />
              {uploading ? "..." : "Upload"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 items-center">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Sort Order
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-accent"
            />
            Active on storefront
          </label>
        </div>

        {error && <p className="text-xs text-red-700">{error}</p>}

        <Button type="submit" loading={saving || uploading} className="w-full">
          <Plus className="h-4 w-4" />
          {editingId ? "Update Category" : "Create Category"}
        </Button>
      </form>

      {/* List */}
      <div className="lg:col-span-7 rounded-md border border-hairline bg-surface overflow-hidden h-fit">
        {categories.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-secondary">
            No categories created yet.
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 shrink-0 rounded-sm border border-hairline bg-subtle overflow-hidden">
                    {cat.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-ink truncate">
                        {cat.name}
                      </p>
                      <Badge tone={cat.is_active ? "success" : "neutral"}>
                        {cat.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-xs font-mono text-ink-muted">
                      /{cat.slug} &middot; order {cat.sort_order}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="p-1.5 text-ink-secondary hover:text-accent cursor-pointer"
                    title="Edit category"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    className="p-1.5 text-ink-muted hover:text-red-700 cursor-pointer"
                    title="Delete category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

