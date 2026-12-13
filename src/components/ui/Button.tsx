import React from "react";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: "primary" | "accent" | "paper" | "stone" | "danger-text" | "glass" | "cancel";
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  shortcut?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "paper",
      size = "md",
      icon,
      shortcut,
      className = "",
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-sans font-medium tracking-[-0.01em] transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none select-none rounded-full cursor-pointer";

    const sizeStyles = {
      sm: "min-h-[36px] px-3.5 py-1.5 text-[13px] gap-1.5",
      md: "min-h-[44px] px-5 py-2.5 text-[14px] gap-2",
      lg: "min-h-[52px] px-7 py-3 text-[15px] gap-2.5",
    };

    const variantStyles: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#111318] text-white hover:bg-[#1E222B] shadow-[0_1px_2px_rgba(17,19,24,0.08),0_8px_20px_-6px_rgba(17,19,24,0.22)]",
      accent:
        "bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-[0_1px_2px_rgba(29,78,216,0.18),0_8px_20px_-6px_rgba(29,78,216,0.32)]",
      paper:
        "bg-[#FFFFFF] text-[#111318] border border-[rgba(17,19,24,0.08)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(17,19,24,0.04),0_6px_16px_-6px_rgba(17,19,24,0.06)] hover:bg-[#EEF0F7]",
      glass:
        "bg-white/90 text-[#111318] border border-[rgba(17,19,24,0.08)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(17,19,24,0.04)] hover:bg-white",
      stone:
        "bg-[#F4F5FA] text-[#111318] border border-[rgba(17,19,24,0.06)] hover:bg-[#EAEBF3]",
      "danger-text":
        "bg-transparent text-[#DC2626] hover:bg-[#DC2626]/10",
      cancel:
        "bg-[#FFFFFF] text-[#DC2626] border border-[rgba(220,38,38,0.16)] hover:bg-[#DC2626]/5",
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {icon && <span className="shrink-0 flex items-center">{icon}</span>}
        <span>{children}</span>
        {shortcut && (
          <span className="hidden sm:inline-flex items-center ml-1 px-1.5 py-0.5 rounded-md bg-white/15 text-[11px] font-mono opacity-80">
            {shortcut}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
