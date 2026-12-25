"use client";

import React from "react";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  dismissible?: boolean;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  dismissible = true,
}: SheetProps) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      dismissible={dismissible}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[4px]" />
        <Drawer.Content
          className={cn(
            "fixed bottom-0 left-1/2 z-50 flex max-h-[92dvh] w-full max-w-[430px] -translate-x-1/2 flex-col rounded-t-[28px] border-t border-x border-white/[0.1] bg-[#0E1410]/82 backdrop-blur-2xl backdrop-saturate-150 text-[#F4F7F2] focus:outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]",
            className
          )}
        >
          <div className="flex shrink-0 flex-col items-center pt-2.5 pb-1">
            <div className="h-1 w-9 rounded-full bg-white/20" aria-hidden="true" />
          </div>
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-2 pb-3.5 border-b border-white/[0.07]">
            <div className="min-w-0">
              <Drawer.Title className="text-[19px] font-bold tracking-[-0.02em] text-[#F4F7F2] leading-tight">
                {title}
              </Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-1 text-[13px] text-[#A4AEA5] text-pretty">
                  {description}
                </Drawer.Description>
              ) : null}
            </div>
            {dismissible ? (
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close panel"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#A4AEA5] transition-transform active:scale-95 hover:text-[#F4F7F2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B7FF00]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div className="flex-1 overflow-y-auto px-5 pt-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
