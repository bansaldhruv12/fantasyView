"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { TeamStandings } from "@/components/team-standings";
import { getJerseyColor, cleanResult, formatDate } from "@/lib/constants";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface HomeContentProps {
  leaderboard: any[];
  matches: any[];
}

export function HomeContent({ leaderboard, matches }: HomeContentProps) {
  const router = useRouter();

  /* ---- Recent matches carousel state ---- */
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const totalMatches = matches.length;
  const recentMatches = [...matches].reverse(); // newest first

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 12 // gap
      : 1;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveIdx(idx);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  /* ---- Map leaderboard to TeamStandings shape ---- */
  const teams = leaderboard.map((entry: any) => ({
    _id: entry.teamId?.toString?.() ?? entry.teamId,
    teamId: entry.teamId?.toString?.() ?? entry.teamId,
    name: entry.teamName,
    owner: entry.ownerName,
    iplTeam: "",
    totalPoints: entry.seasonTotal,
    lastMatchPoints: entry.lastMatchPoints,
    rank: entry.rank,
    jerseyColor: entry.jerseyColor,
  }));

  const handleTeamClick = (team: any) => {
    const id = team.teamId || team._id;
    if (id) router.push(`/teams/${id}`);
  };

  const matchesLeft = 74 - totalMatches;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5 sm:space-y-8">
        {/* ---- Header + stat pills ---- */}
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-foreground">
            Season Leaderboard
          </h1>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="font-bold text-foreground">
                {leaderboard.length}
              </span>{" "}
              Teams
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="font-bold text-foreground">{totalMatches}</span>{" "}
              Matches
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="font-bold text-foreground">{matchesLeft}</span>{" "}
              Left
            </span>
          </div>
        </div>

        {/* ---- Recent matches horizontal scroll ---- */}
        {recentMatches.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              Recent Matches
            </h2>

            <div
              ref={scrollRef}
              className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 -mx-4 px-4"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {recentMatches.map((m: any) => (
                <div
                  key={m.espnMatchId}
                  className="snap-start shrink-0 w-[75vw] sm:w-72 rounded-xl bg-card border border-border p-4 cursor-pointer hover:border-primary/40 transition-colors"
                  onClick={() => router.push(`/matches/${m.espnMatchId}`)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">
                      Match {m.matchNumber}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(m.matchDate)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <div className="text-center flex-1">
                      <p className="text-sm font-bold text-foreground truncate">
                        {m.team1Code || m.team1}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-secondary mx-2">
                      vs
                    </span>
                    <div className="text-center flex-1">
                      <p className="text-sm font-bold text-foreground truncate">
                        {m.team2Code || m.team2}
                      </p>
                    </div>
                  </div>

                  {m.result && (
                    <p className="text-xs text-primary font-medium truncate">
                      {cleanResult(m.result)}
                    </p>
                  )}

                  {m.motmPlayerName && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      MOTM: {m.motmPlayerName}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Dot indicators */}
            {recentMatches.length > 1 && (
              <div className="flex justify-center gap-1.5">
                {recentMatches.slice(0, 10).map((_, i) => (
                  <span
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      i === activeIdx ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  />
                ))}
                {recentMatches.length > 10 && (
                  <span className="text-xs text-muted-foreground ml-1">
                    +{recentMatches.length - 10}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* ---- Team Standings ---- */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            Team Rankings
          </h2>

          <TeamStandings
            teams={teams.map((t: any) => ({
              ...t,
              iplTeam: t.iplTeam, // keep shape
            }))}
            onTeamClick={handleTeamClick}
            context="leaderboard"
            jerseyColorMap={Object.fromEntries(
              teams.map((t: any) => [
                t._id,
                t.jerseyColor || getJerseyColor(t.name),
              ])
            )}
          />
        </div>
      </div>
    </div>
  );
}
