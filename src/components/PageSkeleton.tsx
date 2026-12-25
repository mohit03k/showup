import React from "react";

export function PageSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-[270px] w-full rounded-[22px] bg-[#0E1410] border border-white/[0.06]" />
      <div className="h-[50px] w-full rounded-[14px] bg-white/[0.07]" />
      <div className="h-32 w-full rounded-[20px] bg-[#0E1410] border border-white/[0.06]" />
      <div className="space-y-3 pt-2">
        <div className="h-14 w-full border-b border-white/[0.06]" />
        <div className="h-14 w-full border-b border-white/[0.06]" />
      </div>
    </div>
  );
}
