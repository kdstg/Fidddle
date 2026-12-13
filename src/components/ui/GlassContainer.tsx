import React from "react";

export interface GlassContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "modal" | "floating" | "popover" | "tile";
  className?: string;
}

export const GlassContainer: React.FC<GlassContainerProps> = ({
  children,
  variant = "modal",
  className = "",
  ...props
}) => {
  const styles: Record<NonNullable<GlassContainerProps["variant"]>, string> = {
    modal: "rounded-[24px] fid-paper-card",
    floating: "rounded-full fid-glass-overlay",
    popover: "rounded-[20px] fid-glass-overlay",
    tile: "rounded-[18px] fid-recessed-tile",
  };

  return (
    <div className={`${styles[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
};
