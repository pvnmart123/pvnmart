import { Suspense } from "react";
import { getStoreSettings } from "@/lib/data/store";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Skeleton } from "@/components/ui/Skeleton";

async function SettingsContent() {
  const settings = await getStoreSettings();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Configuration
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">
          Business Settings
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          Configure store branding, UPI details, shipping rules, COD options,
          and store policies.
        </p>
      </div>
      <SettingsForm initial={settings} />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SettingsContent />
    </Suspense>
  );
}

