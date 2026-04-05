/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  IPL_TEAM_COLORS,
  cleanResult,
  formatDate,
  getJerseyColor,
} from "@/lib/constants";
import { Jersey } from "@/components/jersey";
import { PlayerAvatar } from "@/components/player-avatar";
import { cn } from "@/lib/utils";

/* ─── Types ──────────────────────────────────────────────────────────────── */

interface MatchData {
  match: any;
  scorecardData: { teamCode: string; players: any[] }[];
  fantasyTeamsData: any[];
}

interface MatchSummary {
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

interface MatchDetailContentProps {
  data: MatchData | null;
  allMatches: MatchSummary[];
  currentId: string;
}

/* ─── Helpers ────────────────────────────────────────────────────────────── */

function teamLogoUrl(code: string) {
  return `https://scores.iplt20.com/ipl/teamlogos/${code}.png`;
}

function pointColorClass(val: number): string {
  if (val > 0) return "text-green-400";
  if (val < 0) return "text-red-400";
  return "text-gray-500";
}

function formatPoints(val: number): string {
  if (val > 0) return `+${val}`;
  return String(val);
}

/* ─── Sub-components ─────────────────────────────────────────────────────── */

function TeamLogoCircle({
  code,
  size = 36,
}: {
  code: string;
  size?: number;
}) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_TEAM_COLORS[code] || "#888";

  return (
    <div
      className="rounded-full flex items-center justify-center shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        backgroundColor: `${color}33`,
      }}
    >
      {imgError ? (
        <span
          className="font-bold"
          style={{ color, fontSize: size * 0.3 }}
        >
          {code}
        </span>
      ) : (
        <Image
          src={teamLogoUrl(code)}
          alt={code}
          width={Math.round(size * 0.65)}
          height={Math.round(size * 0.65)}
          className="object-contain"
          onError={() => setImgError(true)}
          unoptimized
        />
      )}
    </div>
  );
}

function MatchTeamRow({
  teamCode,
  teamName,
  score,
  overs,
  isWinner,
}: {
  teamCode: string;
  teamName: string;
  score: string;
  overs: string;
  isWinner: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_TEAM_COLORS[teamCode] || "#888";

  return (
    <div className="flex items-center gap-3">
      <div
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shrink-0 border"
        style={{ backgroundColor: `${color}33`, borderColor: color }}
      >
        {imgError ? (
          <span className="font-bold text-xs" style={{ color }}>{teamCode}</span>
        ) : (
          <img
            src={`/images/teams/${teamCode}.webp`}
            alt={teamCode}
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
            onError={() => setImgError(true)}
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-bold", isWinner ? "text-primary" : "text-foreground")}>
          {teamCode}
        </p>
        <p className="text-[10px] text-muted-foreground truncate">{teamName}</p>
      </div>
      <div className="text-right shrink-0">
        <p className={cn("text-lg sm:text-xl font-bold", isWinner ? "text-primary" : "text-foreground")}>
          {score || "—"}
        </p>
        {overs && (
          <p className="text-[10px] text-muted-foreground">{overs} ov</p>
        )}
      </div>
    </div>
  );
}

function BreakdownLine({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex justify-between text-xs py-0.5">
      <span className="text-gray-400">{label}</span>
      <span className={value >= 0 ? "text-green-400" : "text-red-400"}>
        {value > 0 ? "+" : ""}{value}
      </span>
    </div>
  );
}

/* ─── Scorecard Player Card ──────────────────────────────────────────────── */

function ScorecardPlayerCard({
  player,
  motmName,
}: {
  player: any;
  motmName: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const bd = player.breakdown || {};
  const bat = player.batting || {};
  const bowl = player.bowling || {};
  const field = player.fielding || {};
  const total = bd.total || 0;
  const isMotm = player.bonus?.motm;

  return (
    <div className="bg-card border border-border rounded-xl mb-2 cursor-pointer hover:border-primary transition">
      {/* Header row */}
      <div
        className="flex items-center p-3 gap-3"
        onClick={() => setExpanded(!expanded)}
      >
        <PlayerAvatar player={player} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="text-white font-semibold text-sm">{player.name}</span>
            {isMotm && <span className="text-primary">&#11088;</span>}
            {field.isSubFielder && (
              <span className="bg-purple-900 text-purple-300 text-xs px-1.5 py-0.5 rounded">sub</span>
            )}
          </div>
          <p className="text-gray-400 text-xs mt-0.5">{player.role} &middot; {player.teamCode}</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {bd.battingTotal !== 0 && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${bd.battingTotal > 0 ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                {bd.battingTotal > 0 ? '+' : ''}{bd.battingTotal} bat
              </span>
            )}
            {bd.bowlingTotal !== 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-900 text-blue-300">
                {bd.bowlingTotal > 0 ? '+' : ''}{bd.bowlingTotal} bowl
              </span>
            )}
            {bd.fieldingTotal !== 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-900 text-purple-300">
                +{bd.fieldingTotal} field
              </span>
            )}
            {bd.motmPts > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-primary text-primary-foreground">
                +25 MOTM
              </span>
            )}
            {field.isSubFielder && !bd.fieldingTotal && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-700 text-gray-300">
                sub fielder
              </span>
            )}
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className={cn("font-bold text-lg", total >= 0 ? "text-primary" : "text-red-400")}>
            {total > 0 ? '+' : ''}{total}
          </p>
          <p className="text-gray-500 text-xs mt-0.5">tap for detail</p>
        </div>
      </div>

      {/* Expanded breakdown */}
      {expanded && (
        <div className="border-t border-border px-3 pb-3 pt-2" onClick={e => e.stopPropagation()}>
          {bd.battingTotal !== 0 && (
            <div className="mb-2">
              <p className="text-xs text-gray-500 uppercase mb-1">Batting</p>
              {bat.runs > 0 && <BreakdownLine label={`${bat.runs} runs × 1`} value={bd.runPts} />}
              {bat.fours > 0 && <BreakdownLine label={`${bat.fours} fours × 2`} value={bd.boundaryPts} />}
              {bat.sixes > 0 && <BreakdownLine label={`${bat.sixes} sixes × 3`} value={bd.sixPts} />}
              {bd.milestonePts !== 0 && <BreakdownLine label="Milestone bonus" value={bd.milestonePts} />}
              {bd.srBonus !== 0 && <BreakdownLine label="SR bonus" value={bd.srBonus} />}
              {bd.duckPenalty !== 0 && <BreakdownLine label="Duck penalty" value={bd.duckPenalty} />}
              <div className="flex justify-between text-sm text-white font-medium mt-1">
                <span>Batting total</span>
                <span>{bd.battingTotal > 0 ? '+' : ''}{bd.battingTotal}</span>
              </div>
            </div>
          )}
          {bd.bowlingTotal !== 0 && (
            <div className="mb-2 mt-2">
              <p className="text-xs text-gray-500 uppercase mb-1">Bowling</p>
              {bd.wicketPts > 0 && <BreakdownLine label={`${bowl.wickets} wickets × 25`} value={bd.wicketPts} />}
              {bd.maidenPts > 0 && <BreakdownLine label={`${bowl.maidens} maidens × 15`} value={bd.maidenPts} />}
              {bd.economyBonus !== 0 && <BreakdownLine label="Economy bonus" value={bd.economyBonus} />}
              {bd.dotBallPts > 0 && <BreakdownLine label={`${bowl.dotBalls} dot balls`} value={bd.dotBallPts} />}
              {bd.wicketHaulBonus > 0 && <BreakdownLine label="Wicket haul bonus" value={bd.wicketHaulBonus} />}
              <div className="flex justify-between text-sm text-white font-medium mt-1">
                <span>Bowling total</span>
                <span>{bd.bowlingTotal > 0 ? '+' : ''}{bd.bowlingTotal}</span>
              </div>
            </div>
          )}
          {bd.fieldingTotal !== 0 && (
            <div className="mb-2 mt-2">
              <p className="text-xs text-gray-500 uppercase mb-1">Fielding</p>
              {bd.catchPts > 0 && <BreakdownLine label={`${field.catches} catches × 15`} value={bd.catchPts} />}
              {bd.runOutPts > 0 && <BreakdownLine label={`${field.runOuts} run outs × 10`} value={bd.runOutPts} />}
              {bd.stumpingPts > 0 && <BreakdownLine label={`${field.stumpings} stumpings × 10`} value={bd.stumpingPts} />}
              <div className="flex justify-between text-sm text-white font-medium mt-1">
                <span>Fielding total</span>
                <span>+{bd.fieldingTotal}</span>
              </div>
            </div>
          )}
          {bd.motmPts > 0 && (
            <div className="mb-2 mt-2">
              <p className="text-xs text-gray-500 uppercase mb-1">Bonus</p>
              <BreakdownLine label="Man of the Match" value={25} />
            </div>
          )}
          <div className="flex justify-between mt-2 pt-2 border-t border-border">
            <span className="text-white font-semibold">Total</span>
            <span className={cn("font-bold text-lg", total >= 0 ? "text-primary" : "text-red-400")}>
              {total > 0 ? '+' : ''}{total}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Fantasy Teams ──────────────────────────────────────────────────────── */

function FantasyPodiumCard({
  team,
  rank,
  matchId,
}: {
  team: any;
  rank: number;
  matchId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [teamDetail, setTeamDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const podiumBorder =
    rank === 1
      ? "border-yellow-400"
      : rank === 2
        ? "border-gray-400"
        : "border-orange-400";

  const podiumLabelBg =
    rank === 1
      ? "bg-yellow-400 text-yellow-900"
      : rank === 2
        ? "bg-gray-400 text-gray-900"
        : "bg-orange-400 text-orange-900";

  const podiumHeight =
    rank === 1 ? "h-4" : rank === 2 ? "h-3" : "h-2";

  const jerseyColor = getJerseyColor(team.teamName || "");

  const handleExpand = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !teamDetail) {
      setLoading(true);
      try {
        const res = await fetch(`/api/teams/${team.teamId}`);
        const json = await res.json();
        if (json.success) {
          setTeamDetail(json.data);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div
      className={cn(
        "relative bg-card rounded-xl border-2 overflow-hidden transition-all",
        podiumBorder
      )}
    >
      {/* Rank badge */}
      <div
        className={cn(
          "absolute -top-0 left-1/2 -translate-x-1/2 w-6 h-6 flex items-center justify-center rounded-b-lg text-xs font-bold z-10",
          podiumLabelBg
        )}
      >
        {rank}
      </div>

      <button
        onClick={handleExpand}
        className="w-full p-3 pt-5 flex flex-col items-center gap-1 hover:bg-muted/30 transition-colors"
      >
        <Jersey color={jerseyColor} size="sm" />
        <p className="text-xs font-semibold text-foreground text-center truncate w-full mt-1">
          {team.teamName}
        </p>
        <p className="text-[10px] text-muted-foreground">{team.ownerName}</p>
        <p className={cn("text-lg font-bold", pointColorClass(team.matchPoints))}>
          {formatPoints(team.matchPoints)}
        </p>
        <p className="text-[10px] text-muted-foreground">
          Season: {team.seasonTotal}
        </p>
        <div
          className={cn("w-full rounded-t-md mt-1", podiumHeight)}
          style={{
            backgroundColor: jerseyColor,
            opacity: 0.3,
          }}
        />
      </button>

      {/* Expanded: player contributions */}
      {expanded && (
        <div className="border-t border-border px-3 py-2">
          {loading ? (
            <div className="flex items-center justify-center py-4">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : teamDetail ? (
            <FantasyPlayerList
              players={teamDetail.players}
              matchId={matchId}
            />
          ) : (
            <p className="text-xs text-muted-foreground text-center py-2">
              Unable to load team details.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FantasyTeamRow({
  team,
  rank,
  matchId,
}: {
  team: any;
  rank: number;
  matchId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [teamDetail, setTeamDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const jerseyColor = getJerseyColor(team.teamName || "");

  const handleExpand = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !teamDetail) {
      setLoading(true);
      try {
        const res = await fetch(`/api/teams/${team.teamId}`);
        const json = await res.json();
        if (json.success) {
          setTeamDetail(json.data);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <button
        onClick={handleExpand}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
      >
        <span className="w-6 text-center text-xs font-bold text-muted-foreground">
          {rank}
        </span>
        <Jersey color={jerseyColor} size="sm" />
        <div className="flex-1 min-w-0 text-left">
          <p className="text-sm font-semibold text-foreground truncate">
            {team.teamName}
          </p>
          <p className="text-[10px] text-muted-foreground">{team.ownerName}</p>
        </div>
        <div className="text-right shrink-0">
          <p className={cn("text-sm font-bold", pointColorClass(team.matchPoints))}>
            {formatPoints(team.matchPoints)}
          </p>
          <p className="text-[10px] text-muted-foreground">
            Season: {team.seasonTotal}
          </p>
        </div>
        <svg
          className={cn(
            "w-4 h-4 text-muted-foreground transition-transform shrink-0",
            expanded && "rotate-180"
          )}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && (
        <div className="border-t border-border px-4 py-2">
          {loading ? (
            <div className="flex items-center justify-center py-4">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : teamDetail ? (
            <FantasyPlayerList
              players={teamDetail.players}
              matchId={matchId}
            />
          ) : (
            <p className="text-xs text-muted-foreground text-center py-2">
              Unable to load team details.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FantasyPlayerList({
  players,
  matchId,
}: {
  players: any[];
  matchId: string;
}) {
  if (!players || players.length === 0) {
    return (
      <p className="text-xs text-muted-foreground text-center py-2">
        No players found.
      </p>
    );
  }

  // Only include players who played in this match
  const playersWithMatchPts = players
    .map((p: any) => {
      const matchEntry = p.perMatchPoints?.find(
        (mp: any) => mp.espnMatchId === matchId
      );
      return { ...p, matchPts: matchEntry?.points ?? null };
    })
    .filter((p: any) => p.matchPts !== null)
    .sort((a: any, b: any) => b.matchPts - a.matchPts);

  if (playersWithMatchPts.length === 0) {
    return (
      <p className="text-xs text-muted-foreground text-center py-2">
        No players contributed in this match.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {playersWithMatchPts.map((p: any) => (
        <div
          key={p.playerId || p.name}
          className="flex items-center gap-2 py-1.5"
        >
          <PlayerAvatar player={p} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">
              {p.name}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {p.teamCode} &middot; {p.role}
            </p>
          </div>
          <span
            className={cn(
              "text-xs font-bold shrink-0",
              pointColorClass(p.matchPts)
            )}
          >
            {formatPoints(p.matchPts)}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */

export default function MatchDetailContent({
  data,
  allMatches,
  currentId,
}: MatchDetailContentProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"scorecard" | "fantasy">(
    "scorecard"
  );

  // Sort matches by matchNumber for prev/next nav
  const sortedMatches = useMemo(
    () => [...allMatches].sort((a, b) => a.matchNumber - b.matchNumber),
    [allMatches]
  );

  const currentIndex = sortedMatches.findIndex(
    (m) => m.espnMatchId === currentId
  );
  const prevMatch = currentIndex > 0 ? sortedMatches[currentIndex - 1] : null;
  const nextMatch =
    currentIndex < sortedMatches.length - 1
      ? sortedMatches[currentIndex + 1]
      : null;

  const navigateTo = useCallback(
    (id: string) => {
      router.push(`/matches/${id}`);
    },
    [router]
  );

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-muted-foreground">Match not found.</p>
          <button
            onClick={() => router.push("/matches")}
            className="mt-4 text-sm text-primary hover:underline"
          >
            Back to Matches
          </button>
        </div>
      </div>
    );
  }

  const { match, scorecardData, fantasyTeamsData } = data;
  const podiumTeams = fantasyTeamsData.slice(0, 3);
  const restTeams = fantasyTeamsData.slice(3);

  // Reorder podium: [2nd, 1st, 3rd]
  const podiumOrder = [
    podiumTeams[1],
    podiumTeams[0],
    podiumTeams[2],
  ].filter(Boolean);
  const podiumRanks = [2, 1, 3];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Back nav */}
        <button
          onClick={() => router.push("/matches")}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors mb-4"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Matches
        </button>

        {/* Prev / Next navigation */}
        <div className="flex items-center justify-between mb-4">
          {prevMatch ? (
            <button
              onClick={() => navigateTo(prevMatch.espnMatchId)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Match {prevMatch.matchNumber}
            </button>
          ) : (
            <div />
          )}
          <span className="text-xs text-muted-foreground">
            Match {match.matchNumber}
          </span>
          {nextMatch ? (
            <button
              onClick={() => navigateTo(nextMatch.espnMatchId)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              Match {nextMatch.matchNumber}
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          ) : (
            <div />
          )}
        </div>

        {/* Match Header */}
        <div className="bg-card border border-border rounded-xl p-4 sm:p-5 mb-6">
          {/* Date + Venue */}
          <div className="text-center mb-4">
            <p className="text-xs text-muted-foreground">
              {formatDate(match.matchDate)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5 truncate px-2">
              {match.venue}
            </p>
          </div>

          {/* Scores — stacked rows, works on all sizes */}
          <div className="space-y-2">
            <MatchTeamRow
              teamCode={match.team1Code}
              teamName={match.team1}
              score={match.team1Score || ""}
              overs={match.team1Overs || ""}
              isWinner={!!(match.result && (match.result.includes(match.team1Code) || match.result.toLowerCase().includes(match.team1?.toLowerCase()?.split(" ")[0])))}
            />
            <MatchTeamRow
              teamCode={match.team2Code}
              teamName={match.team2}
              score={match.team2Score || ""}
              overs={match.team2Overs || ""}
              isWinner={!!(match.result && !match.result.includes(match.team1Code) && !match.result.toLowerCase().includes(match.team1?.toLowerCase()?.split(" ")[0]))}
            />
          </div>

          {/* Result banner */}
          {match.result && (
            <div className="mt-3 bg-muted rounded-lg px-3 py-2 text-center">
              <p className="text-xs text-foreground font-medium">
                {cleanResult(match.result)}
              </p>
            </div>
          )}

          {/* MOTM */}
          {match.motmPlayerName && (
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-primary shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-xs text-primary font-medium truncate">
                MOTM: {match.motmPlayerName}
              </span>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border mb-6">
          <button
            onClick={() => setActiveTab("scorecard")}
            className={cn(
              "flex-1 py-3 text-sm font-medium text-center transition-colors border-b-2",
              activeTab === "scorecard"
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            )}
          >
            Scorecard & Points
          </button>
          <button
            onClick={() => setActiveTab("fantasy")}
            className={cn(
              "flex-1 py-3 text-sm font-medium text-center transition-colors border-b-2",
              activeTab === "fantasy"
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            )}
          >
            Fantasy Teams
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "scorecard" && (
          <div className="space-y-6">
            {scorecardData.map((teamGroup) => {
              const teamColor = IPL_TEAM_COLORS[teamGroup.teamCode] || "#888";
              return (
                <div key={teamGroup.teamCode}>
                  {/* Team header */}
                  <div className="flex items-center gap-2 mb-3">
                    <TeamLogoCircle code={teamGroup.teamCode} size={28} />
                    <h3
                      className="text-sm font-bold"
                      style={{ color: teamColor }}
                    >
                      {teamGroup.teamCode}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      ({teamGroup.players.length} players)
                    </span>
                  </div>

                  {/* Player cards */}
                  <div className="space-y-2">
                    {teamGroup.players.map((player: any) => (
                      <ScorecardPlayerCard
                        key={player._id}
                        player={player}
                        motmName={match.motmPlayerName || ""}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "fantasy" && (
          <div className="space-y-6">
            {/* Podium */}
            {podiumOrder.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end">
                {podiumOrder.map((team, i) => (
                  <FantasyPodiumCard
                    key={team.teamId}
                    team={team}
                    rank={podiumRanks[i]}
                    matchId={currentId}
                  />
                ))}
              </div>
            )}

            {/* Rest of teams */}
            {restTeams.length > 0 && (
              <div className="space-y-2">
                {restTeams.map((team, i) => (
                  <FantasyTeamRow
                    key={team.teamId}
                    team={team}
                    rank={i + 4}
                    matchId={currentId}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
