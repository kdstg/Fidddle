import React from "react";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  size?: "md" | "lg";
  variant?: "paper" | "glass" | "stone" | "solid";
  label?: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = "md",
  variant = "paper",
  label,
  className = "",
  ...props
}) => {
  const sizeClasses =
    size === "lg" ? "w-12 h-12 min-w-[48px] min-h-[48px]" : "w-11 h-11 min-w-[44px] min-h-[44px]";

  const variantClasses: Record<NonNullable<IconButtonProps["variant"]>, string> = {
    paper:
      "bg-[#FFFFFF] text-[#111318] border border-[rgba(17,19,24,0.08)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(17,19,24,0.04),0_6px_16px_-6px_rgba(17,19,24,0.06)] hover:bg-[#EEF0F7]",
    glass:
      "bg-white/85 text-[#111318] border border-[rgba(17,19,24,0.08)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_2px_rgba(17,19,24,0.04)] hover:bg-white",
    stone:
      "bg-[#F4F5FA] text-[#111318] border border-[rgba(17,19,24,0.06)] hover:bg-[#EAEBF3]",
    solid:
      "bg-[#FFFFFF] text-[#111318] border border-[rgba(17,19,24,0.08)] shadow-[0_1px_2px_rgba(17,19,24,0.04)] hover:bg-[#EEF0F7]",
  };

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`
        ${sizeClasses}
        ${variantClasses[variant]}
        shrink-0 rounded-full
        inline-flex items-center justify-center
        transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]
        active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none
        cursor-pointer select-none
        ${className}
      `}
      {...props}
    >
      {icon}
    </button>
  );
};
