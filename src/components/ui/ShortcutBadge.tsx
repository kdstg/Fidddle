import React from "react";

export interface ShortcutBadgeProps {
  label: string;
  className?: string;
}

export const ShortcutBadge: React.FC<ShortcutBadgeProps> = ({
  label,
  className = "",
}) => {
  return (
    <span
      className={`
        hidden sm:inline-flex items-center justify-center
        px-2 py-0.5
        text-[11px] font-mono font-medium tracking-tight
        rounded-md border border-white/20 bg-white/15 text-white/90
        select-none
        ${className}
      `}
    >
      {label}
    </span>
  );
};
