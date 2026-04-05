/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { IPL_TEAM_COLORS, IPL_TEAMS, cleanResult, formatDate } from "@/lib/constants";

/* ─── Types ──────────────────────────────────────────────────────────────── */

interface Match {
  espnMatchId: string;
  matchNumber: number;
  team1: string;
  team2: string;
  team1Code: string;
  team2Code: string;
  venue: string;
  matchDate: string;
  result: string;
  motmPlayerName: string;
  status: string;
  playerPointsCount: number;
}

interface MatchesContentProps {
  matches: Match[];
}

/* ─── Team logo URL helper ───────────────────────────────────────────────── */

function teamLogoUrl(code: string) {
  return `https://scores.iplt20.com/ipl/teamlogos/${code}.png`;
}

/* ─── Sub-components ─────────────────────────────────────────────────────── */

function TeamFilterBtn({
  code,
  name,
  isActive,
  onClick,
}: {
  code: string;
  name: string;
  isActive: boolean;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_TEAM_COLORS[code] || "#666";

  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1 group"
      title={name}
    >
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all overflow-hidden"
        style={{
          borderColor: isActive ? color : "var(--border)",
          backgroundColor: isActive ? `${color}22` : "transparent",
          boxShadow: isActive ? `0 0 8px ${color}66` : "none",
        }}
      >
        {code === "ALL" ? (
          <span className="text-xs font-bold text-foreground">ALL</span>
        ) : imgError ? (
          <span
            className="text-xs font-bold"
            style={{ color }}
          >
            {code}
          </span>
        ) : (
          <Image
            src={teamLogoUrl(code)}
            alt={code}
            width={28}
            height={28}
            className="object-contain"
            onError={() => setImgError(true)}
            unoptimized
          />
        )}
      </div>
      <span
        className="text-[10px] font-medium transition-colors"
        style={{ color: isActive ? color : "var(--muted-foreground)" }}
      >
        {code === "ALL" ? "All" : code}
      </span>
    </button>
  );
}

function TeamScore({
  teamName,
  teamCode,
}: {
  teamName: string;
  teamCode: string;
}) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_TEAM_COLORS[teamCode] || "#888";

  return (
    <div className="flex items-center gap-2 min-w-0">
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
        style={{ backgroundColor: `${color}33` }}
      >
        {imgError ? (
          <span className="text-[10px] font-bold" style={{ color }}>
            {teamCode}
          </span>
        ) : (
          <Image
            src={teamLogoUrl(teamCode)}
            alt={teamCode}
            width={22}
            height={22}
            className="object-contain"
            onError={() => setImgError(true)}
            unoptimized
          />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold text-foreground">{teamCode}</p>
        <p className="text-[10px] text-muted-foreground truncate">{teamName}</p>
      </div>
    </div>
  );
}

/* ─── Main component ─────────────────────────────────────────────────────── */

export default function MatchesContent({ matches }: MatchesContentProps) {
  const router = useRouter();
  const [filter, setFilter] = useState("ALL");

  const completedCount = matches.filter((m) => m.status === "completed").length;
  const totalMatches = 70; // IPL season total
  const remainingCount = totalMatches - completedCount;

  const filteredMatches = useMemo(() => {
    let result = [...matches];
    if (filter !== "ALL") {
      result = result.filter(
        (m) => m.team1Code === filter || m.team2Code === filter
      );
    }
    result.sort((a, b) => b.matchNumber - a.matchNumber);
    return result;
  }, [matches, filter]);

  const handleMatchClick = useCallback(
    (espnMatchId: string) => {
      router.push(`/matches/${espnMatchId}`);
    },
    [router]
  );

  const filterOptions = [
    { code: "ALL", name: "All Teams" },
    ...IPL_TEAMS.map((t) => ({ code: t.code, name: t.name })),
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Matches</h1>
          <p className="text-sm text-muted-foreground mt-1">
            <span className="text-primary font-medium">{completedCount}</span> completed
            {" / "}
            <span className="text-muted-foreground">{remainingCount}</span> remaining
          </p>
        </div>

        {/* Team Filter */}
        <div className="mb-6 overflow-x-auto pb-2">
          <div className="flex gap-3 min-w-max">
            {filterOptions.map((opt) => (
              <TeamFilterBtn
                key={opt.code}
                code={opt.code}
                name={opt.name}
                isActive={filter === opt.code}
                onClick={() => setFilter(opt.code)}
              />
            ))}
          </div>
        </div>

        {/* Match Cards Grid */}
        {filteredMatches.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No matches found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMatches.map((match) => (
              <div
                key={match.espnMatchId}
                onClick={() => handleMatchClick(match.espnMatchId)}
                className="bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-primary/40 transition-all hover:shadow-lg hover:shadow-primary/5"
              >
                {/* Match number + date */}
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-primary">
                    Match {match.matchNumber}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(match.matchDate)}
                  </span>
                </div>

                {/* Teams */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <TeamScore
                    teamName={match.team1}
                    teamCode={match.team1Code}
                  />
                  <span className="text-xs font-bold text-muted-foreground px-2">
                    vs
                  </span>
                  <TeamScore
                    teamName={match.team2}
                    teamCode={match.team2Code}
                  />
                </div>

                {/* Result */}
                {match.result && (
                  <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
                    {cleanResult(match.result)}
                  </p>
                )}

                {/* Footer: Venue + MOTM */}
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-[10px] text-muted-foreground truncate max-w-[60%]">
                    {match.venue}
                  </span>
                  {match.motmPlayerName && (
                    <span className="text-[10px] text-primary font-medium flex items-center gap-1">
                      <svg
                        className="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      {match.motmPlayerName}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
