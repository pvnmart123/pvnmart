"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
>;

/**
 * Accessible password field with a show/hide visibility toggle.
 */
export function PasswordInput({
  className = "h-10 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] pl-3 pr-10 text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none",
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={className}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-[#777D75] hover:text-[#202720] focus:outline-none focus-visible:text-[#123D2B] cursor-pointer"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

