"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Jersey } from "@/components/jersey";
import { IPL_TEAM_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Team {
  _id?: string;
  teamId?: string;
  name: string;
  owner?: string;
  iplTeam?: string;
  totalPoints?: number;
  lastMatchPoints?: number;
  rank?: number;
}

interface TeamStandingsProps {
  teams: Team[];
  onTeamClick?: (team: Team) => void;
  context?: "leaderboard" | "compact";
  jerseyColorMap?: Record<string, string>;
}

/* ---- Podium styling ---- */

const PODIUM_BORDER: Record<number, string> = {
  1: "border-yellow-400",
  2: "border-gray-400",
  3: "border-orange-400",
};

const RANK_COLOR: Record<number, string> = {
  1: "text-yellow-400",
  2: "text-gray-300",
  3: "text-orange-400",
};

/* ---- Podium card for ranks 1-3 ---- */

function PodiumCard({
  team,
  rank,
  onClick,
  jerseyColorMap,
}: {
  team: Team;
  rank: number;
  onClick?: () => void;
  jerseyColorMap?: Record<string, string>;
}) {
  const id = team._id || team.teamId || "";
  const teamColor =
    jerseyColorMap?.[id] ||
    IPL_TEAM_COLORS[team.iplTeam || ""] ||
    "#666";

  const lmp = team.lastMatchPoints || 0;
  const lmpColor = lmp > 0 ? "text-green-400" : lmp < 0 ? "text-red-400" : "text-gray-500";

  return (
    <Card
      className={cn(
        "cursor-pointer transition-transform hover:scale-[1.02] border-2 bg-card",
        PODIUM_BORDER[rank] || "border-border"
      )}
      onClick={onClick}
    >
      <CardContent className="flex flex-col items-center gap-1 pt-4 pb-4 px-3">
        {/* Rank number */}
        <p className={cn("text-3xl font-bold", RANK_COLOR[rank] || "text-muted-foreground")}>
          {rank}
        </p>

        {/* Jersey */}
        <Jersey color={teamColor} size={rank === 1 ? "lg" : "md"} />

        {/* Team name */}
        <p className="text-sm font-semibold text-foreground text-center leading-tight truncate w-full mt-1">
          {team.name}
        </p>

        {/* Owner */}
        {team.owner && (
          <p className="text-xs text-muted-foreground truncate w-full text-center">
            {team.owner}
          </p>
        )}

        {/* Season points */}
        <p className={cn("font-bold text-primary mt-1", rank === 1 ? "text-3xl" : "text-2xl")}>
          {(team.totalPoints ?? 0).toLocaleString()}
        </p>
        <p className="text-[10px] text-muted-foreground">season pts</p>

        {/* Last match */}
        <p className={cn("text-sm mt-0.5", lmpColor)}>
          {lmp > 0 ? "+" : ""}{lmp} <span className="text-muted-foreground text-xs">last match</span>
        </p>
      </CardContent>
    </Card>
  );
}

/* ---- List row for rank 4+ ---- */

function TeamRow({
  team,
  onClick,
  jerseyColorMap,
}: {
  team: Team;
  onClick?: () => void;
  jerseyColorMap?: Record<string, string>;
}) {
  const id = team._id || team.teamId || "";
  const teamColor =
    jerseyColorMap?.[id] ||
    IPL_TEAM_COLORS[team.iplTeam || ""] ||
    "#666";

  const lmp = team.lastMatchPoints || 0;
  const lmpColor = lmp > 0 ? "text-green-400" : lmp < 0 ? "text-red-400" : "text-gray-500";

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-lg bg-card border border-border hover:bg-muted/50 transition-colors cursor-pointer"
      onClick={onClick}
    >
      {/* Rank */}
      <span className="w-8 text-center text-sm font-bold text-muted-foreground">
        {team.rank}
      </span>

      {/* Jersey */}
      <Jersey color={teamColor} size="sm" />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">
          {team.name}
        </p>
        {team.owner && (
          <p className="text-xs text-muted-foreground truncate">
            {team.owner}
          </p>
        )}
      </div>

      {/* Last match */}
      <div className="w-16 sm:w-24 text-right shrink-0">
        <span className={cn("text-xs sm:text-sm font-semibold", lmpColor)}>
          {lmp > 0 ? "+" : ""}{lmp}
        </span>
      </div>

      {/* Season points */}
      <div className="w-16 sm:w-24 text-right shrink-0">
        <span className="text-xs sm:text-sm font-bold text-foreground">
          {(team.totalPoints ?? 0).toLocaleString()}
        </span>
      </div>
    </div>
  );
}

/* ---- Main component ---- */

export function TeamStandings({
  teams,
  onTeamClick,
  jerseyColorMap,
}: TeamStandingsProps) {
  if (!teams || teams.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-8">
        No team standings available.
      </p>
    );
  }

  // Sort by rank (or totalPoints descending) and assign rank
  const sorted = [...teams]
    .sort((a, b) => (b.totalPoints ?? 0) - (a.totalPoints ?? 0))
    .map((t, i) => ({ ...t, rank: t.rank ?? i + 1 }));

  const podiumTeams = sorted.filter((t) => t.rank! <= 3);
  const restTeams = sorted.filter((t) => t.rank! > 3);

  // Reorder podium for display: [2nd, 1st, 3rd]
  const podiumOrder = [
    podiumTeams.find((t) => t.rank === 2),
    podiumTeams.find((t) => t.rank === 1),
    podiumTeams.find((t) => t.rank === 3),
  ].filter(Boolean) as (Team & { rank: number })[];

  return (
    <div className="space-y-4">
      {/* Podium section */}
      {podiumTeams.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end">
          {podiumOrder.map((team) => (
            <PodiumCard
              key={team._id || team.teamId || team.name}
              team={team}
              rank={team.rank}
              onClick={() => onTeamClick?.(team)}
              jerseyColorMap={jerseyColorMap}
            />
          ))}
        </div>
      )}

      {/* Column headers for list */}
      {restTeams.length > 0 && (
        <div className="flex text-[10px] text-muted-foreground uppercase tracking-wider px-4 pb-1 border-b border-border">
          <span className="flex-1">Fantasy Team</span>
          <span className="w-16 sm:w-24 text-right">Last Match</span>
          <span className="w-16 sm:w-24 text-right">Season Pts</span>
        </div>
      )}

      {/* Remaining teams list */}
      {restTeams.length > 0 && (
        <div className="flex flex-col gap-1">
          {restTeams.map((team) => (
            <TeamRow
              key={team._id || team.teamId || team.name}
              team={team}
              onClick={() => onTeamClick?.(team)}
              jerseyColorMap={jerseyColorMap}
            />
          ))}
        </div>
      )}
    </div>
  );
}
