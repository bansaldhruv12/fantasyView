"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TeamStandings } from "@/components/team-standings";
import { getJerseyColor } from "@/lib/constants";

/* eslint-disable @typescript-eslint/no-explicit-any */

type SortOption = "season" | "lastMatch" | "name";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "season", label: "Season points" },
  { value: "lastMatch", label: "Last match" },
  { value: "name", label: "Team name" },
];

interface TeamsContentProps {
  teams: any[];
}

export function TeamsContent({ teams }: TeamsContentProps) {
  const router = useRouter();
  const [sortBy, setSortBy] = useState<SortOption>("season");

  /* Sort teams based on selected option */
  const sorted = useMemo(() => {
    const copy = [...teams];
    switch (sortBy) {
      case "season":
        copy.sort((a, b) => b.seasonTotal - a.seasonTotal);
        break;
      case "lastMatch":
        copy.sort((a, b) => b.lastMatchPoints - a.lastMatchPoints);
        break;
      case "name":
        copy.sort((a, b) => a.teamName.localeCompare(b.teamName));
        break;
    }
    return copy;
  }, [teams, sortBy]);

  /* Build rankMap based on seasonTotal (for "rank" column) */
  const rankMap = useMemo(() => {
    const bySeasonTotal = [...teams].sort(
      (a, b) => b.seasonTotal - a.seasonTotal
    );
    const map: Record<string, number> = {};
    bySeasonTotal.forEach((t, i) => {
      map[t.teamId?.toString?.()] = i + 1;
    });
    return map;
  }, [teams]);

  /* Map to TeamStandings shape */
  const standingsTeams = sorted.map((t: any) => ({
    _id: t.teamId?.toString?.() ?? t.teamId,
    teamId: t.teamId?.toString?.() ?? t.teamId,
    name: t.teamName,
    owner: t.ownerName,
    iplTeam: "",
    totalPoints:
      sortBy === "lastMatch" ? t.lastMatchPoints : t.seasonTotal,
    rank: rankMap[t.teamId?.toString?.()] ?? 0,
    jerseyColor: t.jerseyColor,
  }));

  const jerseyColorMap = Object.fromEntries(
    standingsTeams.map((t: any) => [
      t._id,
      t.jerseyColor || getJerseyColor(t.name),
    ])
  );

  const handleTeamClick = (team: any) => {
    const id = team.teamId || team._id;
    if (id) router.push(`/teams/${id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">All Teams</h1>
          <span className="text-sm text-muted-foreground">
            {teams.length} teams
          </span>
        </div>

        {/* Sort pills */}
        <div className="flex flex-wrap gap-2">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                sortBy === opt.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Standings */}
        <TeamStandings
          teams={standingsTeams}
          onTeamClick={handleTeamClick}
          jerseyColorMap={jerseyColorMap}
        />
      </div>
    </div>
  );
}
