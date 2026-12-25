"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps {
  initials: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
  ringActive?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-[11px]",
  md: "size-11 text-[13px]",
  lg: "size-13 text-sm",
};

export function Avatar({
  initials,
  color,
  size = "md",
  ringActive = false,
  className,
}: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight select-none",
        SIZE_MAP[size],
        ringActive && "ring-[1.5px] ring-[#B7FF00] ring-offset-2 ring-offset-[#050706]",
        className
      )}
      style={{
        backgroundColor: color,
        color: "#0C100C",
      }}
      aria-hidden="true"
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}
