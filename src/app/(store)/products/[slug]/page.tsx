import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getProductBySlug,
  getRelatedProducts,
  getStoreSettings,
} from "@/lib/data/store";
import { ProductDetailView } from "@/components/store/ProductDetailView";
import { Skeleton } from "@/components/ui/Skeleton";
import { getPublicProductSeo, getSiteBaseUrl } from "@/lib/seo/public";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductSeo(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      description: "The requested grocery item could not be found on PVN Mart.",
      robots: { index: false, follow: false },
    };
  }

  const title = product.telugu_name
    ? `${product.name} (${product.telugu_name})`
    : product.name;
  const description =
    product.short_description ||
    product.description?.slice(0, 155) ||
    `Buy ${product.name} online at PVN Mart with fresh delivery from Turakapeta, Srikakulam.`;
  const primaryImage =
    product.images?.find((i) => i.is_primary)?.image_url ??
    product.images?.[0]?.image_url ??
    "/images/hero-produce.jpg";

  return {
    title,
    description,
    alternates: {
      canonical: `/products/${encodeURIComponent(product.slug)}`,
    },
    openGraph: {
      type: "website",
      title,
      description,
      images: [{ url: primaryImage, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [primaryImage],
    },
  };
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const related = await getRelatedProducts(product, 4);
  const siteUrl = getSiteBaseUrl();
  const effectivePrice =
    product.sale_price !== null && product.sale_price < product.price
      ? product.sale_price
      : product.price;
  const productImages = (product.images ?? [])
    .map((img) =>
      img.image_url.startsWith("http")
        ? img.image_url
        : `${siteUrl}${img.image_url}`
    )
    .slice(0, 4);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.short_description || product.description,
    sku: product.sku || undefined,
    image: productImages.length > 0 ? productImages : undefined,
    category: product.category?.name || undefined,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${encodeURIComponent(product.slug)}`,
      priceCurrency: "INR",
      price: Number(effectivePrice).toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailView
        product={product}
        related={related}
        settings={settings}
      />
    </>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 lg:py-8 grid gap-6 lg:gap-10 lg:grid-cols-12">
          <Skeleton className="lg:col-span-6 aspect-[4/3] lg:h-[min(56vh,460px)] w-full" />
          <div className="lg:col-span-6 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
