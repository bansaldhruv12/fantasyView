"use client";

import { useRouter } from "next/navigation";
import { PlayerAvatar } from "@/components/player-avatar";
import { formatDate, getJerseyColor } from "@/lib/constants";
import { Jersey } from "@/components/jersey";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface OwnerInfo {
  teamId: string;
  teamName: string;
  ownerName: string;
  jerseyColor: string;
}

interface PlayerDetailContentProps {
  player: any;
  ownerInfo: OwnerInfo | null;
}

export function PlayerDetailContent({
  player,
  ownerInfo,
}: PlayerDetailContentProps) {
  const router = useRouter();

  const matchesPlayed = player.perMatchPoints?.length || 0;
  const seasonTotal = player.seasonTotal || 0;
  const avgPerMatch = matchesPlayed > 0 ? (seasonTotal / matchesPlayed).toFixed(1) : "0";
  const bestMatch =
    matchesPlayed > 0
      ? Math.max(...player.perMatchPoints.map((m: any) => m.points))
      : 0;

  // Position is rank among all (we don't have global list, so we show season total)
  const roleBadgeColor = getRoleBadgeColor(player.role);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="shrink-0"
          >
            <path
              d="M10 12L6 8L10 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Back
        </button>

        {/* ---- Hero section ---- */}
        <div className="rounded-xl bg-card border border-border p-6">
          <div className="flex items-start gap-4">
            <PlayerAvatar
              player={{
                _id: player._id?.toString?.() ?? "",
                name: player.name,
              }}
              size="lg"
            />

            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-foreground truncate">
                {player.name}
              </h1>

              {player.role && (
                <span
                  className={`inline-block mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadgeColor}`}
                >
                  {player.role}
                </span>
              )}

              {player.currentTeam && (
                <p className="text-sm text-muted-foreground mt-1 truncate">
                  {player.currentTeam}
                  {player.teamCode ? ` (${player.teamCode})` : ""}
                </p>
              )}
            </div>
          </div>

          {/* Owner info */}
          {ownerInfo && (
            <div
              className="mt-4 flex items-center gap-3 rounded-lg bg-muted border border-border p-3 cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => router.push(`/teams/${ownerInfo.teamId}`)}
            >
              <Jersey
                color={
                  ownerInfo.jerseyColor ||
                  getJerseyColor(ownerInfo.teamName)
                }
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {ownerInfo.teamName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  Owner: {ownerInfo.ownerName}
                </p>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                className="shrink-0 text-muted-foreground"
              >
                <path
                  d="M6 4L10 8L6 12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>

        {/* ---- Stat boxes ---- */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
          <StatBox label="Matches" value={String(matchesPlayed)} />
          <StatBox label="Best Match" value={String(bestMatch)} highlight />
          <StatBox label="Avg / Match" value={String(avgPerMatch)} />
          <StatBox label="Season Total" value={String(seasonTotal)} highlight />
        </div>

        {/* ---- Per-match breakdown ---- */}
        {matchesPlayed > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              Match-by-Match
            </h2>

            <div className="flex flex-col gap-2">
              {[...player.perMatchPoints].reverse().map((m: any, i: number) => (
                <div
                  key={m.espnMatchId || i}
                  className="rounded-lg bg-card border border-border p-4 cursor-pointer hover:border-primary/40 transition-colors"
                  onClick={() => router.push(`/matches/${m.espnMatchId}`)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          M{m.matchNumber}
                        </span>
                        <span className="text-sm font-medium text-foreground truncate">
                          {m.team1} vs {m.team2}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(m.matchDate)}
                      </p>
                    </div>

                    <span
                      className={`text-lg font-bold ${
                        m.points > 0
                          ? "text-primary"
                          : m.points < 0
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {m.points > 0 ? `+${m.points}` : m.points}
                    </span>
                  </div>

                  {/* Breakdown pills */}
                  {m.breakdown && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {m.breakdown.batting != null && m.breakdown.batting !== 0 && (
                        <BreakdownPill
                          label="Bat"
                          value={m.breakdown.batting}
                          variant="bat"
                        />
                      )}
                      {m.breakdown.bowling != null && m.breakdown.bowling !== 0 && (
                        <BreakdownPill
                          label="Bowl"
                          value={m.breakdown.bowling}
                          variant="bowl"
                        />
                      )}
                      {m.breakdown.fielding != null && m.breakdown.fielding !== 0 && (
                        <BreakdownPill
                          label="Field"
                          value={m.breakdown.fielding}
                          variant="field"
                        />
                      )}
                      {m.breakdown.motm != null && m.breakdown.motm !== 0 && (
                        <BreakdownPill
                          label="MOTM"
                          value={m.breakdown.motm}
                          variant="motm"
                        />
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---- Helper components ---- */

function StatBox({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl bg-muted border border-border p-4 text-center">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">
        {label}
      </p>
      <p
        className={`text-2xl font-bold mt-1 ${
          highlight ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function BreakdownPill({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant: "bat" | "bowl" | "field" | "motm";
}) {
  const colors: Record<string, string> = {
    bat: value > 0 ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400",
    bowl: "bg-blue-500/20 text-blue-400",
    field: "bg-purple-500/20 text-purple-400",
    motm: "bg-primary/20 text-primary",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${colors[variant]}`}
    >
      {label}
      <span className="font-bold">
        {value > 0 ? `+${value}` : value}
      </span>
    </span>
  );
}

function getRoleBadgeColor(role?: string): string {
  switch (role?.toLowerCase()) {
    case "batsman":
    case "batter":
      return "bg-green-500/20 text-green-400";
    case "bowler":
      return "bg-blue-500/20 text-blue-400";
    case "all-rounder":
    case "allrounder":
      return "bg-purple-500/20 text-purple-400";
    case "wicketkeeper":
    case "wk-batter":
      return "bg-orange-500/20 text-orange-400";
    default:
      return "bg-muted text-muted-foreground";
  }
}
