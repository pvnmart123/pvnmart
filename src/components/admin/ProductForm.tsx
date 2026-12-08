"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Star, Trash2, Upload } from "lucide-react";
import type { Category, Product } from "@/types/database";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";

const MAX_IMAGES_PER_PRODUCT = 4;

interface ImageDraft {
  imageUrl: string;
  altText: string;
  isPrimary: boolean;
}

export function ProductForm({
  categories,
  initialProduct,
}: {
  categories: Category[];
  initialProduct?: Product | null;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialProduct);
  const { toast } = useToast();

  const [name, setName] = React.useState(initialProduct?.name ?? "");
  const [slug, setSlug] = React.useState(initialProduct?.slug ?? "");
  const [teluguName, setTeluguName] = React.useState(
    initialProduct?.telugu_name ?? ""
  );
  const [searchKeywords, setSearchKeywords] = React.useState(
    initialProduct?.search_keywords ?? ""
  );
  const [slugManual, setSlugManual] = React.useState(Boolean(initialProduct));
  const [categoryId, setCategoryId] = React.useState<string>(
    initialProduct?.category_id ?? ""
  );
  const [shortDescription, setShortDescription] = React.useState(
    initialProduct?.short_description ?? ""
  );
  const [description, setDescription] = React.useState(
    initialProduct?.description ?? ""
  );
  const [price, setPrice] = React.useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [salePrice, setSalePrice] = React.useState(
    initialProduct?.sale_price !== null && initialProduct?.sale_price !== undefined
      ? String(initialProduct.sale_price)
      : ""
  );
  const [sku, setSku] = React.useState(initialProduct?.sku ?? "");
  const [stock, setStock] = React.useState(
    initialProduct ? String(initialProduct.stock) : "10"
  );
  const [lowStockThreshold, setLowStockThreshold] = React.useState(
    initialProduct ? String(initialProduct.low_stock_threshold) : "5"
  );
  const [isVisible, setIsVisible] = React.useState(
    initialProduct?.is_visible ?? true
  );
  const [isFeatured, setIsFeatured] = React.useState(
    initialProduct?.is_featured ?? false
  );
  const [isBestseller, setIsBestseller] = React.useState(
    initialProduct?.is_bestseller ?? false
  );
  const [isArchived, setIsArchived] = React.useState(
    initialProduct?.is_archived ?? false
  );

  const [images, setImages] = React.useState<ImageDraft[]>(
    (initialProduct?.images ?? []).map((img) => ({
      imageUrl: img.image_url,
      altText: img.alt_text,
      isPrimary: img.is_primary,
    }))
  );
  const [manualImageUrl, setManualImageUrl] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugManual) {
      setSlug(slugify(val));
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const remainingSlots = MAX_IMAGES_PER_PRODUCT - images.length;
    if (remainingSlots <= 0) {
      setError("Each product supports up to 4 images. Remove one to upload another.");
      e.target.value = "";
      return;
    }

    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    const files = selected.slice(0, remainingSlots);
    setUploading(true);
    setError(
      selected.length > remainingSlots
        ? `Only ${remainingSlots} more image(s) added (max 4 per product).`
        : null
    );

    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Failed to upload one or more images.");
          break;
        }
        setImages((prev) =>
          prev.length >= MAX_IMAGES_PER_PRODUCT
            ? prev
            : [
                ...prev,
                {
                  imageUrl: json.url,
                  altText: name || "Product image",
                  isPrimary: prev.length === 0,
                },
              ]
        );
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddManualUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    if (images.length >= MAX_IMAGES_PER_PRODUCT) {
      setError("Each product supports up to 4 images. Remove one to add another.");
      return;
    }
    setError(null);
    setImages((prev) => [
      ...prev,
      {
        imageUrl: trimmed,
        altText: name || "Product image",
        isPrimary: prev.length === 0,
      },
    ]);
    setManualImageUrl("");
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, idx) => ({ ...img, isPrimary: idx === index }))
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (next.length > 0 && !next.some((i) => i.isPrimary)) {
        next[0].isPrimary = true;
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        teluguName: teluguName.trim(),
        searchKeywords: searchKeywords.trim(),
        categoryId: categoryId || null,
        shortDescription,
        description,
        price: Number(price),
        salePrice: salePrice === "" ? null : Number(salePrice),
        sku: sku || null,
        stock: Number(stock),
        lowStockThreshold: Number(lowStockThreshold),
        isVisible,
        isFeatured,
        isBestseller,
        isArchived,
        images,
      };

      const url = isEditing
        ? `/api/admin/products/${initialProduct!.id}`
        : "/api/admin/products";

      const res = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Failed to save product.";
        setError(msg);
        toast.error(msg, { title: "Product not saved" });
        return;
      }

      toast.success(
        isEditing
          ? `"${name}" updated successfully.`
          : `"${name}" added to store!`
      );
      router.push("/admin/products");
      router.refresh();
    } catch {
      const msg = "Network error while saving product.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      <div className="rounded-md border border-hairline bg-surface p-6 space-y-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Basic Information
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Product Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              URL Slug *
            </label>
            <input
              required
              value={slug}
              onChange={(e) => {
                setSlugManual(true);
                setSlug(slugify(e.target.value));
              }}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm font-mono focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Telugu Name (Optional)
            </label>
            <input
              value={teluguName}
              onChange={(e) => setTeluguName(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
              placeholder="e.g. ఆవు నెయ్యి / బాస్మతి బియ్యం"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Telugu / Tenglish Search Keywords (Optional)
            </label>
            <input
              value={searchKeywords}
              onChange={(e) => setSearchKeywords(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
              placeholder="e.g. neyyi, avu neyyi, biyyam, rice"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              SKU (Optional)
            </label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Short Summary
          </label>
          <input
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            placeholder="Concise one-line overview shown on the product page"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Full Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-hairline bg-canvas p-3 text-sm"
          />
        </div>
      </div>

      {/* Pricing & Inventory */}
      <div className="rounded-md border border-hairline bg-surface p-6 space-y-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Pricing &amp; Inventory (INR)
        </h2>

        <div className="grid sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Regular Price (₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Sale Price (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="Optional"
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Available Stock *
            </label>
            <input
              type="number"
              min="0"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Low-Stock Alert
            </label>
            <input
              type="number"
              min="0"
              required
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Product Images */}
      <div className="rounded-md border border-hairline bg-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              Product Photography ({images.length}/4)
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Upload up to 4 images per product or paste URLs. They rotate
              automatically on product cards and the product detail page.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md border border-hairline bg-canvas text-xs font-medium text-ink hover:bg-subtle cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-accent" />
            {uploading ? "Uploading..." : "Upload Images"}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={manualImageUrl}
            onChange={(e) => setManualImageUrl(e.target.value)}
            placeholder="Or paste an image URL (https://...)"
            className="h-9 flex-1 rounded-md border border-hairline bg-canvas px-3 text-xs"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAddManualUrl}
          >
            <Plus className="h-3.5 w-3.5" />
            Add URL
          </Button>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {images.map((img, idx) => (
              <div
                key={`${img.imageUrl}-${idx}`}
                className={`rounded-sm border p-2 space-y-2 ${
                  img.isPrimary ? "border-accent bg-accent-soft/30" : "border-hairline bg-canvas"
                }`}
              >
                <div className="aspect-[4/5] overflow-hidden rounded-sm bg-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.imageUrl}
                    alt={img.altText || name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(idx)}
                    className={`inline-flex items-center gap-1 cursor-pointer ${
                      img.isPrimary
                        ? "font-semibold text-accent"
                        : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    <Star className="h-3 w-3" />
                    {img.isPrimary ? "Primary" : "Set primary"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="text-ink-muted hover:text-red-700 cursor-pointer"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visibility & Merchandising */}
      <div className="rounded-md border border-hairline bg-surface p-6 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Visibility &amp; Merchandising
        </h2>

        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="accent-accent"
            />
            <span>Visible on storefront</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-accent"
            />
            <span>Feature on homepage</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isBestseller}
              onChange={(e) => setIsBestseller(e.target.checked)}
              className="accent-accent"
            />
            <span>Mark as best-selling product</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isArchived}
              onChange={(e) => setIsArchived(e.target.checked)}
              className="accent-accent"
            />
            <span>Archive product (hide from storefront)</span>
          </label>
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" loading={saving || uploading}>
          {isEditing ? "Save Changes" : "Create Product"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => router.push("/admin/products")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

