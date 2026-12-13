import React from "react";
import { Check } from "lucide-react";

export interface ConfirmCheckButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
}

export const ConfirmCheckButton: React.FC<ConfirmCheckButtonProps> = ({
  onClick,
  className = "",
  disabled = false,
  label = "Confirm",
  ...props
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      aria-label={label}
      className={`
        relative min-h-[44px] px-5 rounded-full shrink-0
        inline-flex items-center justify-center gap-2 font-sans font-medium text-[14px]
        transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] select-none
        ${
          disabled
            ? "bg-[#EAEBF3] text-[#111318]/35 cursor-not-allowed"
            : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white active:scale-[0.98] cursor-pointer shadow-[0_1px_2px_rgba(29,78,216,0.18),0_8px_20px_-6px_rgba(29,78,216,0.32)]"
        }
        ${className}
      `}
      {...props}
    >
      <Check size={16} strokeWidth={2} />
      <span>{label}</span>
    </button>
  );
};
