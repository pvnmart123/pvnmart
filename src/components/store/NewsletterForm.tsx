"use client";

import * as React from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";

export function NewsletterForm() {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = React.useState("");
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? "Unable to subscribe right now.";
        setStatus("error");
        setMessage(msg);
        toast.error(msg);
        return;
      }
      setStatus("success");
      setMessage("Thank you for subscribing.");
      toast.success("Subscribed to PVN Mart updates!");
      setEmail("");
    } catch {
      const msg = "Network error. Please try again.";
      setStatus("error");
      setMessage(msg);
      toast.error(msg);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2 max-w-lg">
      <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-0">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          aria-label="Email address for newsletter"
          className="h-12 sm:h-11 w-full sm:flex-1 shrink-0 rounded-md sm:rounded-r-none border border-[#D3CDC0] sm:border-[#E6E2D8] bg-white px-4 text-sm text-[#202720] placeholder:text-[#8E938B] focus:border-[#123D2B] focus:outline-none shadow-xs"
        />
        <Button
          type="submit"
          loading={status === "loading"}
          className="h-12 sm:h-11 w-full sm:w-auto px-6 rounded-md sm:rounded-l-none bg-[#123D2B] hover:bg-[#09291D] border-[#123D2B] shrink-0"
        >
          Subscribe
        </Button>
      </div>
      {message && (
        <p
          className={`text-xs ${
            status === "error" ? "text-red-700" : "text-accent"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}

