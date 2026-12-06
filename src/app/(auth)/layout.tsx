import { MotionProvider } from "@/components/ui/Motion";
import { AuthBackdrop } from "@/components/ui/AuthBackdrop";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionProvider>
      <AuthBackdrop>{children}</AuthBackdrop>
    </MotionProvider>
  );
}

