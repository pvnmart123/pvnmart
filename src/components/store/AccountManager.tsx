"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Package, Plus, Trash2 } from "lucide-react";
import type { Address, Profile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

interface AccountManagerProps {
  userEmail: string;
  profile: Profile | null;
  initialAddresses: Address[];
}

export function AccountManager({
  userEmail,
  profile,
  initialAddresses,
}: AccountManagerProps) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(profile?.full_name ?? "");
  const [phone, setPhone] = React.useState(profile?.phone ?? "");
  const [profileSaving, setProfileSaving] = React.useState(false);
  const [profileMsg, setProfileMsg] = React.useState<string | null>(null);

  const [addresses, setAddresses] = React.useState<Address[]>(initialAddresses);
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [addrSaving, setAddrSaving] = React.useState(false);
  const [addrError, setAddrError] = React.useState<string | null>(null);

  const [newAddr, setNewAddr] = React.useState({
    label: "Home",
    recipientName: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    isDefault: initialAddresses.length === 0,
  });

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileMsg(json.error ?? "Unable to update profile.");
      } else {
        setProfileMsg("Profile updated.");
        router.refresh();
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrSaving(true);
    setAddrError(null);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAddr),
      });
      const json = await res.json();
      if (!res.ok) {
        setAddrError(json.error ?? "Failed to save address.");
        return;
      }
      setAddresses((prev) =>
        newAddr.isDefault
          ? [json.address, ...prev.map((a) => ({ ...a, is_default: false }))]
          : [...prev, json.address]
      );
      setShowAddForm(false);
      setNewAddr({
        label: "Home",
        recipientName: fullName,
        phone,
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        postalCode: "",
        isDefault: false,
      });
    } finally {
      setAddrSaving(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleMakeDefault = async (id: string) => {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
    });
    if (res.ok) {
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, is_default: a.id === id }))
      );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
            My Account
          </p>
          <h1 className="mt-1.5 font-editorial text-4xl text-ink">
            Profile &amp; Addresses
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">{userEmail}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-md border border-hairline bg-surface text-sm font-medium text-ink hover:bg-subtle"
          >
            <Package className="h-4 w-4 text-accent" />
            Order History
          </Link>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile Form */}
        <section className="lg:col-span-5 rounded-md border border-hairline bg-surface p-6 space-y-4 h-fit">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
            Personal Details
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            {profileMsg && (
              <p className="text-xs text-accent font-medium">{profileMsg}</p>
            )}

            <Button type="submit" loading={profileSaving} className="w-full">
              Save Profile
            </Button>
          </form>
        </section>

        {/* Delivery Addresses */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              Saved Delivery Addresses
            </h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowAddForm((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddForm ? "Cancel" : "Add Address"}
            </Button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddAddress}
              className="rounded-md border border-hairline bg-surface p-5 space-y-4"
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Label
                  </label>
                  <input
                    required
                    value={newAddr.label}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, label: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                    placeholder="Home / Studio"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Recipient Name
                  </label>
                  <input
                    required
                    value={newAddr.recipientName}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, recipientName: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Phone
                  </label>
                  <input
                    required
                    value={newAddr.phone}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, phone: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Address Line 1
                </label>
                <input
                  required
                  value={newAddr.addressLine1}
                  onChange={(e) =>
                    setNewAddr({ ...newAddr, addressLine1: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Address Line 2 (Optional)
                </label>
                <input
                  value={newAddr.addressLine2}
                  onChange={(e) =>
                    setNewAddr({ ...newAddr, addressLine2: e.target.value })
                  }
                  className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    City
                  </label>
                  <input
                    required
                    value={newAddr.city}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, city: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    State
                  </label>
                  <input
                    required
                    value={newAddr.state}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, state: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Postal Code
                  </label>
                  <input
                    required
                    value={newAddr.postalCode}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, postalCode: e.target.value })
                    }
                    className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAddr.isDefault}
                  onChange={(e) =>
                    setNewAddr({ ...newAddr, isDefault: e.target.checked })
                  }
                  className="accent-accent"
                />
                Set as default delivery address
              </label>

              {addrError && (
                <p className="text-xs text-red-700">{addrError}</p>
              )}

              <Button type="submit" loading={addrSaving}>
                Save Address
              </Button>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="rounded-md border border-hairline bg-surface p-8 text-center text-sm text-ink-secondary">
              <MapPin className="mx-auto mb-2 h-5 w-5 text-ink-muted" />
              No saved delivery addresses yet.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-md border border-hairline bg-surface p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {addr.label}
                      </span>
                      {addr.is_default && (
                        <span className="rounded-sm bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-ink">
                      {addr.recipient_name}
                    </p>
                    <p className="text-xs text-ink-secondary">{addr.phone}</p>
                    <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">
                      {addr.address_line1}
                      {addr.address_line2 ? `, ${addr.address_line2}` : ""}
                      <br />
                      {addr.city}, {addr.state} {addr.postal_code}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-hairline pt-3 text-xs">
                    {!addr.is_default ? (
                      <button
                        type="button"
                        onClick={() => handleMakeDefault(addr.id)}
                        className="text-accent hover:underline cursor-pointer"
                      >
                        Make default
                      </button>
                    ) : (
                      <span className="text-ink-muted">Primary address</span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="inline-flex items-center gap-1 text-ink-muted hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

