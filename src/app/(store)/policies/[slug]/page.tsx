import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getStoreSettings } from "@/lib/data/store";

const POLICY_MAP = {
  shipping: {
    title: "Shipping Policy",
    description:
      "Read PVN Mart's shipping charges, free delivery thresholds, and dispatch timelines from Turakapeta, L.N. Peta Mandal.",
    field: "policies_shipping" as const,
  },
  returns: {
    title: "Returns & Exchanges",
    description:
      "Learn about PVN Mart's replacement, return, and freshness guarantee policy for groceries and produce.",
    field: "policies_returns" as const,
  },
  privacy: {
    title: "Privacy Policy",
    description:
      "Understand how PVN Mart collects and protects your order, address, and payment proof information.",
    field: "policies_privacy" as const,
  },
  terms: {
    title: "Terms of Service",
    description:
      "Review PVN Mart's terms of service, pricing in INR, and UPI / Cash on Delivery order verification terms.",
    field: "policies_terms" as const,
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = POLICY_MAP[slug as keyof typeof POLICY_MAP];
  if (!meta) {
    return {
      title: "Policy Not Found",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `/policies/${slug}`,
    },
  };
}

async function PolicyBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = POLICY_MAP[slug as keyof typeof POLICY_MAP];
  if (!meta) notFound();

  const settings = await getStoreSettings();
  const body = settings[meta.field];

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14 space-y-6">
      <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
        {settings.store_name} Policies
      </p>
      <h1 className="font-editorial text-4xl text-ink">{meta.title}</h1>
      <div className="border-t border-hairline pt-6 text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
        {body}
      </div>
      <div className="pt-6 border-t border-hairline text-xs text-ink-muted">
        Questions? Reach us at{" "}
        <a
          href={`mailto:${settings.contact_email}`}
          className="underline text-accent"
        >
          {settings.contact_email}
        </a>{" "}
        or return to{" "}
        <Link href="/products" className="underline text-ink">
          the catalog
        </Link>
        .
      </div>
    </div>
  );
}

export default function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-14 text-sm text-ink-muted">
          Loading policy...
        </div>
      }
    >
      <PolicyBody params={params} />
    </Suspense>
  );
}

