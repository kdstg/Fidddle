"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { RecipientWorkspaceProps } from "./RecipientWorkspace";

const DynamicRecipientWorkspace = dynamic(
  () => import("./RecipientWorkspace").then((mod) => mod.RecipientWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-dvh w-full bg-[#F8F9FC] text-[#111318] flex items-center justify-center p-6">
        <div className="fid-paper-card rounded-[24px] px-6 py-5 flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8] animate-pulse" />
          <span className="text-[14px] font-medium text-[#111318]">
            Loading document workspace…
          </span>
        </div>
      </div>
    ),
  }
);

export const RecipientSigningClient: React.FC<RecipientWorkspaceProps> = (
  props
) => {
  return <DynamicRecipientWorkspace {...props} />;
};
