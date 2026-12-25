"use client";

import React, { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { Check, Download, Share2 } from "lucide-react";
import { Sheet } from "./Sheet";
import type { ActivityLog, Squad, SquadMemberView } from "@/lib/types";
import { formatMinutesLabel, getWeekStartISO } from "@/lib/utils";

interface SquadRecapSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  squad: Squad;
  members: SquadMemberView[];
  squadFeed?: ActivityLog[];
  weeklyCheckins: number;
  weeklyMinutes: number;
}

const RECAP_BG_SRC = "/images/recap-blue-nature.jpg";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function buildRecapCanvas({
  squadName,
  weekLabel,
  weeklyCheckins,
  weeklyGoal,
  weeklyMinutes,
  members,
  inviteCode,
}: {
  squadName: string;
  weekLabel: string;
  weeklyCheckins: number;
  weeklyGoal: number;
  weeklyMinutes: number;
  members: SquadMemberView[];
  inviteCode: string;
}): Promise<HTMLCanvasElement> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const fontStack = "Manrope, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const pct = Math.min(1, weeklyGoal > 0 ? weeklyCheckins / weeklyGoal : 0);
  const cx = width / 2;

  // Base fallback behind photo
  ctx.fillStyle = "#08111F";
  ctx.fillRect(0, 0, width, height);

  // Full-bleed blurred blue-hour nature photo
  const bgImage = await loadImage(RECAP_BG_SRC);
  if (bgImage) {
    drawImageCover(ctx, bgImage, 0, 0, width, height);
  }

  // Uniform subtle dark tint for crisp text legibility (no harsh gradient band)
  ctx.fillStyle = "rgba(4, 9, 16, 0.34)";
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = "center";

  // Top quiet lockup
  ctx.fillStyle = "#F4F7F2";
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText("SHOWUP", cx, 148);

  ctx.fillStyle = "rgba(244, 247, 242, 0.72)";
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillText(`Week of ${weekLabel}`, cx, 192);

  // Squad title (centered)
  ctx.fillStyle = "#F4F7F2";
  ctx.font = `700 66px ${fontStack}`;
  const displayName =
    squadName.length > 20 ? `${squadName.slice(0, 20)}…` : squadName;
  ctx.fillText(displayName, cx, 410);

  ctx.fillStyle = "rgba(244, 247, 242, 0.72)";
  ctx.font = `500 30px ${fontStack}`;
  ctx.fillText("Weekly recap", cx, 462);

  // Hero stat (centered)
  ctx.fillStyle = "#B7FF00";
  ctx.font = `800 220px ${fontStack}`;
  ctx.fillText(String(weeklyCheckins), cx, 718);

  ctx.fillStyle = "#F4F7F2";
  ctx.font = `600 40px ${fontStack}`;
  ctx.fillText("check-ins", cx, 782);

  ctx.fillStyle = "rgba(244, 247, 242, 0.8)";
  ctx.font = `500 28px ${fontStack}`;
  ctx.fillText(
    `${formatMinutesLabel(weeklyMinutes)} moved  ·  Goal ${weeklyGoal}`,
    cx,
    840
  );

  // Centered minimal progress bar
  const barW = 540;
  const barX = cx - barW / 2;
  drawRoundedRect(ctx, barX, 898, barW, 12, 6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fill();
  if (pct > 0) {
    drawRoundedRect(ctx, barX, 898, Math.max(16, barW * pct), 12, 6);
    ctx.fillStyle = "#B7FF00";
    ctx.fill();
  }

  // Centered avatar stack
  const shown = members.slice(0, 5);
  const avR = 26;
  const overlap = 40;
  const stackWidth = shown.length > 0 ? avR * 2 + (shown.length - 1) * overlap : 0;
  const startAvX = cx - stackWidth / 2 + avR;
  const avY = 1004;

  shown.forEach((m, idx) => {
    const mx = startAvX + idx * overlap;
    ctx.beginPath();
    ctx.arc(mx, avY, avR, 0, Math.PI * 2);
    ctx.fillStyle = m.avatar_color || "#CBD6CE";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#08111F";
    ctx.stroke();

    ctx.fillStyle = "#0C100C";
    ctx.font = `700 18px ${fontStack}`;
    ctx.textBaseline = "middle";
    ctx.fillText(m.avatar_initials.slice(0, 2).toUpperCase(), mx, avY + 1);
  });
  ctx.textBaseline = "alphabetic";

  const namesStr = members
    .slice(0, 4)
    .map((m) => (m.is_current_user ? "You" : m.display_name))
    .join(" · ");
  const extra = members.length > 4 ? ` +${members.length - 4}` : "";
  ctx.fillStyle = "rgba(244, 247, 242, 0.85)";
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillText(`${namesStr}${extra}`, cx, 1072);

  // Centered footer motto + invite code pill
  ctx.fillStyle = "rgba(244, 247, 242, 0.8)";
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillText("No pressure, just progress.", cx, 1172);

  const pillW = 240;
  const pillH = 56;
  drawRoundedRect(ctx, cx - pillW / 2, 1208, pillW, pillH, 28);
  ctx.fillStyle = "#B7FF00";
  ctx.fill();

  ctx.fillStyle = "#101800";
  ctx.font = `700 24px ${fontStack}`;
  ctx.textBaseline = "middle";
  ctx.fillText(`CODE: ${inviteCode}`, cx, 1208 + pillH / 2 + 1);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  return canvas;
}

export function SquadRecapSheet({
  open,
  onOpenChange,
  squad,
  members,
  weeklyCheckins,
  weeklyMinutes,
}: SquadRecapSheetProps) {
  const [status, setStatus] = useState<"idle" | "saved" | "shared">("idle");
  const [busy, setBusy] = useState(false);

  const cleanSquadName = useMemo(
    () => squad.name.replace(/\s*\(Demo\)\s*/i, ""),
    [squad.name]
  );

  const weekLabel = useMemo(() => {
    const start = new Date(`${getWeekStartISO()}T00:00:00`);
    return start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }, []);

  const pct = Math.min(
    100,
    Math.round((weeklyCheckins / Math.max(1, squad.weekly_goal_sessions)) * 100)
  );

  const exportCanvasBlob = useCallback(async (): Promise<Blob | null> => {
    const canvas = await buildRecapCanvas({
      squadName: cleanSquadName,
      weekLabel,
      weeklyCheckins,
      weeklyGoal: squad.weekly_goal_sessions,
      weeklyMinutes,
      members,
      inviteCode: squad.invite_code,
    });
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }, [
    cleanSquadName,
    members,
    squad.invite_code,
    squad.weekly_goal_sessions,
    weekLabel,
    weeklyCheckins,
    weeklyMinutes,
  ]);

  async function handleDownload() {
    setBusy(true);
    try {
      const blob = await exportCanvasBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `showup-recap-${squad.invite_code.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatus("saved");
      window.setTimeout(() => setStatus("idle"), 2400);
    } finally {
      setBusy(false);
    }
  }

  async function handleShare() {
    setBusy(true);
    try {
      const blob = await exportCanvasBlob();
      if (!blob) return;
      const file = new File(
        [blob],
        `showup-recap-${squad.invite_code.toLowerCase()}.png`,
        { type: "image/png" }
      );

      if (
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        navigator.share
      ) {
        await navigator.share({
          files: [file],
          title: `${cleanSquadName} — Weekly Recap`,
          text: `We showed up ${weeklyCheckins} times this week on ShowUp. Code: ${squad.invite_code}`,
        });
        setStatus("shared");
        window.setTimeout(() => setStatus("idle"), 2400);
        return;
      }

      await handleDownload();
    } catch {
      // User dismissed share sheet
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Weekly recap"
      description="Clean shareable card for WhatsApp or Stories."
    >
      <div className="space-y-5">
        {/* Centered borderless recap layered over serene blue-hour nature photo */}
        <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-[22px] bg-[#08111F] px-6 py-8 text-center aspect-[4/5]">
          <Image
            src={RECAP_BG_SRC}
            alt=""
            fill
            priority
            sizes="(max-width: 430px) 100vw, 430px"
            aria-hidden="true"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-[#040910]/35"
            aria-hidden="true"
          />

          <div className="relative z-10 space-y-1">
            <p className="text-[11px] font-bold tracking-[0.12em] text-[#F4F7F2]">
              SHOWUP
            </p>
            <p className="text-[11px] font-medium text-[#F4F7F2]/75">
              Week of {weekLabel}
            </p>
          </div>

          <div className="relative z-10 flex w-full flex-col items-center space-y-5">
            <div>
              <h3 className="text-[24px] font-bold tracking-[-0.03em] leading-tight text-[#F4F7F2]">
                {cleanSquadName}
              </h3>
              <p className="mt-0.5 text-[12px] text-[#F4F7F2]/75">
                Weekly recap
              </p>
            </div>

            <div>
              <p className="text-[76px] font-extrabold leading-[0.9] tracking-[-0.04em] text-[#B7FF00] tabular-nums">
                {weeklyCheckins}
              </p>
              <p className="mt-1.5 text-[15px] font-semibold text-[#F4F7F2]">
                check-ins
              </p>
              <p className="mt-1 text-[12px] text-[#F4F7F2]/80 tabular-nums">
                {formatMinutesLabel(weeklyMinutes)} moved · Goal {squad.weekly_goal_sessions}
              </p>
            </div>

            <div className="h-1 w-44 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-[#B7FF00]"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="flex -space-x-1.5">
                {members.slice(0, 5).map((m) => (
                  <span
                    key={m.user_id}
                    className="inline-flex size-7 items-center justify-center rounded-full text-[9px] font-bold ring-2 ring-[#08111F]"
                    style={{
                      backgroundColor: m.avatar_color,
                      color: "#0C100C",
                    }}
                  >
                    {m.avatar_initials.slice(0, 2).toUpperCase()}
                  </span>
                ))}
              </div>
              <p className="text-[11px] font-medium text-[#F4F7F2]/85">
                {members
                  .slice(0, 4)
                  .map((m) => (m.is_current_user ? "You" : m.display_name))
                  .join(" · ")}
                {members.length > 4 ? ` +${members.length - 4}` : ""}
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-2.5">
            <p className="text-[11px] text-[#F4F7F2]/80">
              No pressure, just progress.
            </p>
            <span className="rounded-full bg-[#B7FF00] px-3.5 py-1 text-[10px] font-bold tracking-wide text-[#101800]">
              {squad.invite_code}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleShare()}
            className="showup-btn-primary flex w-full items-center justify-center gap-2 text-sm disabled:opacity-60"
          >
            {status === "shared" ? (
              <>
                <Check className="size-4" aria-hidden="true" />
                <span>Shared</span>
              </>
            ) : (
              <>
                <Share2 className="size-4" aria-hidden="true" />
                <span>{busy ? "Preparing..." : "Share recap"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDownload()}
            className="showup-btn-secondary flex w-full items-center justify-center gap-2 text-sm disabled:opacity-60"
          >
            {status === "saved" ? (
              <>
                <Check className="size-4 text-[#B7FF00]" aria-hidden="true" />
                <span>Saved PNG</span>
              </>
            ) : (
              <>
                <Download className="size-4" aria-hidden="true" />
                <span>Download PNG</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
