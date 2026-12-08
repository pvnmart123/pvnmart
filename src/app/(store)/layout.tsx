import { Suspense } from "react";
import { CartProvider } from "@/components/store/CartProvider";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { HelpWidget } from "@/components/store/HelpWidget";
import { MotionProvider, ScrollProgressBar } from "@/components/ui/Motion";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  DEFAULT_STORE_SETTINGS,
  getActiveCategories,
  getStoreSettings,
} from "@/lib/data/store";

async function DynamicHeader() {
  const [settings, categories, user] = await Promise.all([
    getStoreSettings(),
    getActiveCategories(),
    getCurrentUser(),
  ]);

  return (
    <StoreHeader
      settings={settings}
      categories={categories}
      isAuthenticated={Boolean(user)}
    />
  );
}

async function DynamicFooter() {
  const [settings, categories, user] = await Promise.all([
    getStoreSettings(),
    getActiveCategories(),
    getCurrentUser(),
  ]);

  return (
    <>
      <StoreFooter settings={settings} categories={categories} />
      <HelpWidget defaultEmail={user?.email ?? null} />
    </>
  );
}

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionProvider>
      <CartProvider>
        <ScrollProgressBar />
        <Suspense
          fallback={
            <StoreHeader
              settings={DEFAULT_STORE_SETTINGS}
              categories={[]}
              isAuthenticated={false}
            />
          }
        >
          <DynamicHeader />
        </Suspense>
        <main className="flex-1 min-w-0 overflow-x-clip">{children}</main>
        <Suspense
          fallback={
            <StoreFooter settings={DEFAULT_STORE_SETTINGS} categories={[]} />
          }
        >
          <DynamicFooter />
        </Suspense>
      </CartProvider>
    </MotionProvider>
  );
}
