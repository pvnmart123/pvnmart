"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Check, Copy } from "lucide-react";
import { formatINR } from "@/lib/format";

interface UpiQrDisplayProps {
  upiId: string;
  payeeName: string;
  upiQrUrl: string | null;
  payableAmount: number;
}

export function UpiQrDisplay({
  upiId,
  payeeName,
  upiQrUrl,
  payableAmount,
}: UpiQrDisplayProps) {
  const [generatedQrDataUrl, setGeneratedQrDataUrl] = React.useState<
    string | null
  >(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (upiQrUrl) return;
    const upiUri = `upi://pay?pa=${encodeURIComponent(
      upiId
    )}&pn=${encodeURIComponent(payeeName)}&am=${payableAmount.toFixed(
      2
    )}&cu=INR`;

    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 1,
      color: { dark: "#151513", light: "#ffffff" },
    })
      .then((url) => setGeneratedQrDataUrl(url))
      .catch(() => setGeneratedQrDataUrl(null));
  }, [upiId, payeeName, payableAmount, upiQrUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="rounded-md border border-hairline bg-canvas p-4 sm:p-5 space-y-5 overflow-hidden">
      <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
        {upiQrUrl ? (
          <div className="w-52 sm:w-56 max-w-full shrink-0 rounded-md border border-hairline bg-surface overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={upiQrUrl}
              alt={`UPI QR code for ${payeeName}`}
              className="h-auto w-full max-h-80 object-contain"
            />
          </div>
        ) : (
          <div className="h-44 w-44 shrink-0 rounded-sm border border-hairline bg-surface p-2 flex items-center justify-center">
            {generatedQrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={generatedQrDataUrl}
                alt={`UPI payment QR for ${upiId}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-ink-muted">Generating QR...</span>
            )}
          </div>
        )}

        <div className="w-full sm:flex-1 min-w-0 space-y-3 text-center sm:text-left">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              Payable Amount
            </p>
            <p className="mt-0.5 text-2xl font-semibold text-ink tabular-nums">
              {formatINR(payableAmount)}
            </p>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              Merchant UPI ID ({payeeName})
            </p>
            <div className="mt-1 inline-flex max-w-full items-center gap-2 rounded-sm border border-hairline bg-surface px-3 py-1.5">
              <code className="text-xs font-mono text-ink break-all">{upiId}</code>
              <button
                type="button"
                onClick={handleCopy}
                className="text-xs text-accent hover:text-accent-hover inline-flex items-center gap-1 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="text-xs text-ink-secondary space-y-1 pt-1 text-left break-words">
            <p className="font-semibold text-ink">
              How to pay with Google Pay, PhonePe, Paytm or any UPI app:
            </p>
            <ol className="list-decimal list-inside space-y-1">
              <li>
                Open Google Pay, PhonePe, Paytm, BHIM, or your banking UPI app.
              </li>
              <li>
                Scan the QR code above or send{" "}
                <strong className="text-ink">{formatINR(payableAmount)}</strong>{" "}
                to <strong className="font-mono text-ink">{upiId}</strong>.
              </li>
              <li>
                Payment complete ayyaka screenshot teesukondi (Take a screenshot
                of the completed payment screen).
              </li>
              <li>
                Aa screenshot kindha upload chesi Submit cheyandi (Upload the
                screenshot below to place your order).
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

