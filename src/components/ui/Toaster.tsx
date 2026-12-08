"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastTone = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title?: string;
  message: string;
}

interface ToastOptions {
  title?: string;
  durationMs?: number;
}

interface ToastContextValue {
  toast: {
    success: (message: string, opts?: ToastOptions) => void;
    error: (message: string, opts?: ToastOptions) => void;
    info: (message: string, opts?: ToastOptions) => void;
    warning: (message: string, opts?: ToastOptions) => void;
  };
  dismiss: (id: string) => void;
}

const NOOP_TOAST: ToastContextValue = {
  toast: {
    success: () => {},
    error: () => {},
    info: () => {},
    warning: () => {},
  },
  dismiss: () => {},
};

const ToastContext = React.createContext<ToastContextValue>(NOOP_TOAST);

export function useToast() {
  return React.useContext(ToastContext);
}

const MAX_TOASTS = 4;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, number>>(new Map());

  const dismiss = React.useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = React.useCallback(
    (tone: ToastTone, message: string, opts?: ToastOptions) => {
      const id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      setItems((prev) => {
        const next = [...prev, { id, tone, title: opts?.title, message }];
        return next.slice(-MAX_TOASTS);
      });

      const defaultDuration = tone === "error" ? 5500 : 4000;
      const timeout = window.setTimeout(
        () => dismiss(id),
        opts?.durationMs ?? defaultDuration
      );
      timersRef.current.set(id, timeout);
    },
    [dismiss]
  );

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const value = React.useMemo<ToastContextValue>(
    () => ({
      toast: {
        success: (msg, opts) => push("success", msg, opts),
        error: (msg, opts) => push("error", msg, opts),
        info: (msg, opts) => push("info", msg, opts),
        warning: (msg, opts) => push("warning", msg, opts),
      },
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Global Toast Stack */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:top-5 z-[100] flex flex-col items-center sm:items-end gap-2.5"
      >
        {items.map((item) => {
          const isError = item.tone === "error";
          const isWarning = item.tone === "warning";
          const isSuccess = item.tone === "success";

          const borderClass = isError
            ? "border-[#B94B3C]/45"
            : isWarning
              ? "border-amber-400/60"
              : isSuccess
                ? "border-[#123D2B]/35"
                : "border-[#E8E4DA]";

          const barClass = isError
            ? "bg-[#B94B3C]"
            : isWarning
              ? "bg-amber-600"
              : "bg-[#123D2B]";

          return (
            <div
              key={item.id}
              role={isError ? "alert" : "status"}
              className={`pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-md border bg-white shadow-[0_14px_34px_-12px_rgba(9,41,29,0.28)] transition-all duration-200 ${borderClass}`}
            >
              <div className={`absolute inset-y-0 left-0 w-1 ${barClass}`} />
              <div className="flex items-start gap-3 pl-4 pr-3 py-3">
                <span className="mt-0.5 shrink-0">
                  {isError ? (
                    <AlertCircle className="h-4 w-4 text-[#B94B3C]" />
                  ) : isWarning ? (
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                  ) : isSuccess ? (
                    <CheckCircle2 className="h-4 w-4 text-[#123D2B]" />
                  ) : (
                    <Info className="h-4 w-4 text-[#123D2B]" />
                  )}
                </span>

                <div className="flex-1 min-w-0">
                  {item.title && (
                    <p className="text-xs font-semibold text-[#202720]">
                      {item.title}
                    </p>
                  )}
                  <p className="text-xs sm:text-[13px] text-[#202720] leading-snug break-words">
                    {item.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded p-0.5 text-[#777D75] hover:bg-[#F8F6F0] hover:text-[#202720] transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

