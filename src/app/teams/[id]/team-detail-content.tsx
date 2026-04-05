"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Jersey } from "@/components/jersey";
import { PlayerAvatar } from "@/components/player-avatar";
import { IPL_TEAM_COLORS, getJerseyColor } from "@/lib/constants";

interface TeamDetailContentProps {
  team: any;
  allMatches: any[];
}

export default function TeamDetailContent({
  team,
  allMatches,
}: TeamDetailContentProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"roster" | "matchlog">("roster");
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);

  const players = team.players || [];
  const totalSpent = players.reduce(
    (sum: number, p: any) => sum + (p.boughtAt || 0),
    0
  );
  const lastMatchPoints = team.lastMatchPoints || 0;
  const lmpColor =
    lastMatchPoints > 0
      ? "text-green-400"
      : lastMatchPoints < 0
        ? "text-red-400"
        : "text-muted-foreground";

  const allMatchIds = new Set<string>();
  players.forEach((p: any) => {
    (p.perMatchPoints || []).forEach((m: any) =>
      allMatchIds.add(m.espnMatchId)
    );
  });
  const matchesPlayed = allMatchIds.size;
  const avgPerMatch =
    matchesPlayed > 0 ? Math.round(team.seasonTotal / matchesPlayed) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Back nav */}
        <button
          onClick={() => router.push("/teams")}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          All Teams
        </button>

        {/* Hero */}
        <div className="flex items-center gap-4 mb-6">
          <Jersey color={getJerseyColor(team.teamName)} size="lg" />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">{team.teamName}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {team.ownerName} &middot; Total spent: &#8377;{totalSpent.toFixed(1)}Cr
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl sm:text-3xl font-bold text-primary">
              {team.seasonTotal.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">season pts</p>
          </div>
        </div>

        {/* Stat row */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
          <div className="bg-card border border-border rounded-xl px-4 py-3">
            <p className={`font-bold text-lg ${lmpColor}`}>
              {lastMatchPoints > 0 ? "+" : ""}{lastMatchPoints}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">last match</p>
          </div>
          <div className="bg-card border border-border rounded-xl px-4 py-3">
            <p className="font-bold text-lg text-foreground">{avgPerMatch}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">avg per match</p>
          </div>
          <div className="bg-card border border-border rounded-xl px-4 py-3">
            <p className="font-bold text-lg text-foreground">{players.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">players</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border mb-4">
          <button
            onClick={() => setActiveTab("roster")}
            className={`flex-1 py-2.5 text-sm font-medium text-center border-b-2 transition-colors ${
              activeTab === "roster"
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            Roster
          </button>
          <button
            onClick={() => setActiveTab("matchlog")}
            className={`flex-1 py-2.5 text-sm font-medium text-center border-b-2 transition-colors ${
              activeTab === "matchlog"
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            Match Log
          </button>
        </div>

        {/* Roster tab */}
        {activeTab === "roster" && (
          <div className="space-y-2 pb-8">
            {players.map((player: any) => {
              const isExpanded = expandedPlayer === player.playerId;
              const teamColor = IPL_TEAM_COLORS[player.teamCode] || "#666";

              return (
                <div
                  key={player.playerId}
                  className="bg-card border border-border rounded-xl overflow-hidden"
                >
                  {/* Card header */}
                  <button
                    className="w-full flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors"
                    onClick={() =>
                      setExpandedPlayer((prev) =>
                        prev === player.playerId ? null : player.playerId
                      )
                    }
                  >
                    <PlayerAvatar
                      player={{ _id: player.playerId, name: player.name }}
                      size="md"
                    />
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-semibold text-foreground">{player.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-xs text-muted-foreground">{player.role}</span>
                        <span
                          className="text-[10px] font-bold text-white px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: teamColor + "99" }}
                        >
                          {player.teamCode}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-primary font-bold text-lg">
                        {player.seasonTotal > 0 ? "+" : ""}{player.seasonTotal}
                      </p>
                      <p className="text-[10px] text-muted-foreground">total pts</p>
                      <p className="text-[10px] text-muted-foreground">
                        Bought &#8377;{player.boughtAt}Cr
                      </p>
                    </div>
                    <svg
                      className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${isExpanded ? "rotate-180" : ""}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Expanded breakdown */}
                  {isExpanded && (
                    <div className="border-t border-border px-3 pb-3 pt-2">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                        Per Match Breakdown
                      </p>
                      {!player.perMatchPoints || player.perMatchPoints.length === 0 ? (
                        <p className="text-muted-foreground text-xs text-center py-3">
                          No matches played yet
                        </p>
                      ) : (
                        <>
                          {player.perMatchPoints.map((m: any) => {
                            const ptsColor =
                              m.points > 0 ? "text-green-400" : m.points < 0 ? "text-red-400" : "text-muted-foreground";
                            return (
                              <div
                                key={m.espnMatchId}
                                className="flex items-center justify-between py-1.5 border-b border-border last:border-0"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-muted-foreground text-xs w-7">M{m.matchNumber}</span>
                                  <span className="text-foreground text-xs font-medium">
                                    {m.team1?.split(" ").pop()} vs {m.team2?.split(" ").pop()}
                                  </span>
                                </div>
                                <span className={`text-xs font-semibold ${ptsColor}`}>
                                  {m.points > 0 ? "+" : ""}{m.points}
                                </span>
                              </div>
                            );
                          })}
                          <div className="flex justify-between mt-2 pt-2 border-t border-border">
                            <span className="text-foreground text-xs font-semibold">Season Total</span>
                            <span className="text-primary font-bold text-sm">+{player.seasonTotal}</span>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Match Log tab */}
        {activeTab === "matchlog" && (
          <div className="space-y-1 pb-8">
            {allMatches.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No matches played yet</p>
            ) : (
              [...allMatches]
                .sort((a: any, b: any) => (a.matchNumber || 0) - (b.matchNumber || 0))
                .map((m: any) => {
                  const isExpanded = expandedMatch === m.espnMatchId;
                  const matchPlayers = players
                    .filter((p: any) =>
                      (p.perMatchPoints || []).some((mp: any) => mp.espnMatchId === m.espnMatchId)
                    )
                    .map((p: any) => {
                      const mp = p.perMatchPoints.find((mp: any) => mp.espnMatchId === m.espnMatchId);
                      return { ...p, matchPts: mp?.points || 0 };
                    })
                    .sort((a: any, b: any) => b.matchPts - a.matchPts);
                  const teamMatchPts = matchPlayers.reduce((sum: number, p: any) => sum + p.matchPts, 0);
                  const ptsColor =
                    teamMatchPts > 0 ? "text-green-400" : teamMatchPts < 0 ? "text-red-400" : "text-muted-foreground";

                  return (
                    <div key={m.espnMatchId}>
                      <button
                        className="w-full flex items-center justify-between py-3 px-3 border-b border-border hover:bg-muted/30 transition-colors rounded-lg"
                        onClick={() =>
                          setExpandedMatch((prev) => (prev === m.espnMatchId ? null : m.espnMatchId))
                        }
                      >
                        <div className="text-left">
                          <p className="text-muted-foreground text-xs">Match {m.matchNumber}</p>
                          <p className="text-foreground text-sm font-medium">{m.team1} vs {m.team2}</p>
                          <p className="text-muted-foreground text-xs">
                            {m.matchDate
                              ? new Date(m.matchDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className={`font-bold text-lg ${ptsColor}`}>
                              {teamMatchPts > 0 ? "+" : ""}{teamMatchPts}
                            </p>
                            <p className="text-[10px] text-muted-foreground">team pts</p>
                          </div>
                          <svg
                            className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`}
                            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </button>
                      {isExpanded && (
                        <div className="bg-card border border-border border-t-0 rounded-b-xl px-3 pb-3 pt-2 mb-1">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
                            Player Contributions
                          </p>
                          {matchPlayers.length === 0 ? (
                            <p className="text-muted-foreground text-xs text-center py-3">
                              No players contributed in this match
                            </p>
                          ) : (
                            <>
                              {matchPlayers.map((p: any) => {
                                const mpColor =
                                  p.matchPts > 0 ? "text-green-400" : p.matchPts < 0 ? "text-red-400" : "text-muted-foreground";
                                return (
                                  <div
                                    key={p.playerId}
                                    className="flex items-center justify-between py-1.5 border-b border-border last:border-0"
                                  >
                                    <div className="flex items-center gap-2">
                                      <PlayerAvatar player={{ _id: p.playerId, name: p.name }} size="sm" />
                                      <div>
                                        <p className="text-foreground text-xs font-medium">{p.name}</p>
                                        <p className="text-muted-foreground text-[10px]">{p.role} &middot; {p.teamCode}</p>
                                      </div>
                                    </div>
                                    <span className={`text-xs font-semibold ${mpColor}`}>
                                      {p.matchPts > 0 ? "+" : ""}{p.matchPts}
                                    </span>
                                  </div>
                                );
                              })}
                              <div className="flex justify-between mt-2 pt-2 border-t border-border">
                                <span className="text-muted-foreground text-xs">Team total</span>
                                <span className="text-primary font-bold text-sm">
                                  {teamMatchPts > 0 ? "+" : ""}{teamMatchPts}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
