"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, HelpCircle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";

const QUERY_TOPICS = [
  "Order Status",
  "Delivery & Shipping",
  "Product Question",
  "UPI Payment Help",
  "Returns & Support",
  "Other",
];

export function HelpWidget({ defaultEmail }: { defaultEmail?: string | null }) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState(defaultEmail ?? "");
  const [phone, setPhone] = React.useState("");
  const [subject, setSubject] = React.useState("Order Status");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { toast } = useToast();

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? "Unable to send your query.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setSubmitted(true);
      setMessage("");
      toast.success("Your message was sent to PVN Mart support!");
    } catch {
      const msg = "Network error. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setError(null);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Customer Help Desk"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 14, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.96 }
            }
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-[calc(100vw-2rem)] sm:w-[370px] max-h-[82vh] overflow-y-auto rounded-lg border border-[#E8E4DA] bg-white shadow-[0_22px_50px_-14px_rgba(9,41,29,0.28)]"
          >
            {/* Header */}
            <div className="bg-[#09291D] text-white px-5 py-4 flex items-start justify-between gap-3">
              <div>
                <p className="font-editorial text-xl leading-tight">
                  PVN Mart Help
                </p>
                <p className="text-xs text-white/80 mt-0.5">
                  Edaina doubt unda? Ask in English, తెలుగు, or Tenglish.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close help dialog"
                className="p-1 text-white/75 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitted ? (
              <div className="p-6 text-center space-y-3">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#E8F0E9] text-[#123D2B]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="font-editorial text-xl text-[#202720]">
                  Query Received
                </h3>
                <p className="text-xs text-[#515850] leading-relaxed">
                  Thank you, {name || "customer"}. Our team has received your
                  message and will reach out using your email or phone number.
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={resetForm}
                  >
                    Send Another Query
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setOpen(false)}
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
                <div>
                  <label
                    htmlFor="help-name"
                    className="block text-xs font-medium text-[#202720] mb-1"
                  >
                    Your Name *
                  </label>
                  <input
                    id="help-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Rao"
                    className="h-9 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-xs sm:text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="help-email"
                      className="block text-xs font-medium text-[#202720] mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="help-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-9 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-xs text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="help-phone"
                      className="block text-xs font-medium text-[#202720] mb-1"
                    >
                      Phone
                    </label>
                    <input
                      id="help-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="h-9 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-xs text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="help-subject"
                    className="block text-xs font-medium text-[#202720] mb-1"
                  >
                    Topic
                  </label>
                  <select
                    id="help-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-9 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-2.5 text-xs text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
                  >
                    {QUERY_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="help-message"
                    className="block text-xs font-medium text-[#202720] mb-1"
                  >
                    Your Question *
                  </label>
                  <textarea
                    id="help-message"
                    required
                    minLength={5}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. Naa order eppudu vastundi? / 532458 delivery unda?"
                    className="w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] p-2.5 text-xs sm:text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
                  />
                </div>

                {error && (
                  <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  size="md"
                  loading={submitting}
                  className="w-full"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Query
                </Button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Bottom-Right Trigger Button */}
      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close help desk" : "Need help? Ask a question"}
        className="inline-flex items-center gap-2 rounded-full bg-[#123D2B] px-4 py-2.5 text-xs sm:text-sm font-medium text-white shadow-[0_10px_28px_-6px_rgba(9,41,29,0.5)] hover:bg-[#09291D] border border-white/15 transition-colors cursor-pointer"
      >
        {open ? (
          <>
            <X className="h-4 w-4" />
            <span>Close</span>
          </>
        ) : (
          <>
            <HelpCircle className="h-4 w-4 text-emerald-300" />
            <span>Help</span>
          </>
        )}
      </motion.button>
    </div>
  );
}

