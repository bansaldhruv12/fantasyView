"use client";

import { useState, useMemo } from "react";

interface Player {
  _id?: string;
  playerId?: string;
  name?: string;
}

interface PlayerAvatarProps {
  player: Player;
  size?: "sm" | "md" | "lg";
}

const SIZES = { sm: 32, md: 48, lg: 64 } as const;

const BG_COLORS = [
  "#e74c3c", "#3498db", "#2ecc71", "#9b59b6",
  "#f39c12", "#1abc9c", "#e67e22", "#e91e63",
  "#00bcd4", "#8bc34a",
];

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function PlayerAvatar({ player, size = "md" }: PlayerAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const px = SIZES[size];
  const playerId = player.playerId || player._id || "";
  const initials = getInitials(player.name);

  const bgColor = useMemo(() => {
    const idx = hashCode(player.name || playerId) % BG_COLORS.length;
    return BG_COLORS[idx];
  }, [player.name, playerId]);

  const fontSize = size === "sm" ? 12 : size === "md" ? 16 : 22;

  if (!playerId || imgError) {
    return (
      <div
        className="flex items-center justify-center rounded-full shrink-0 font-bold text-white select-none"
        style={{
          width: px,
          height: px,
          backgroundColor: bgColor,
          fontSize,
        }}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={`/images/players/${playerId}-sm.webp`}
      srcSet={`/images/players/${playerId}-sm.webp 1x, /images/players/${playerId}-sm.webp 2x`}
      alt={player.name || "Player"}
      width={px}
      height={px}
      className="rounded-full object-cover shrink-0"
      onError={() => setImgError(true)}
    />
  );
}
