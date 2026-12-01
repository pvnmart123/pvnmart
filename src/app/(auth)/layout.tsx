import Link from "next/link";
import { MotionProvider } from "@/components/ui/Motion";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionProvider>
      <div className="min-h-screen bg-[#F8F6F0] flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2.5 text-[#202720] hover:opacity-90 transition-opacity"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/app-logo.jpeg"
            alt="PVN Mart"
            className="h-10 w-10 rounded-full object-cover border border-[#E8E4DA] bg-white"
          />
          <span className="leading-none">
            <span className="font-editorial text-2xl tracking-tight block text-[#123D2B]">
              PVN Mart
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#777D75] block mt-0.5">
              A to Z Mobile Mart
            </span>
          </span>
        </Link>

        <main className="w-full max-w-md">{children}</main>
      </div>
    </MotionProvider>
  );
}

