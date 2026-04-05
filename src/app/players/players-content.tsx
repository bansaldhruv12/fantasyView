"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { PlayerAvatar } from "@/components/player-avatar";
import { IPL_TEAM_COLORS, getJerseyColor } from "@/lib/constants";

const TEAM_CODES = [
  "CSK",
  "DC",
  "GT",
  "KKR",
  "LSG",
  "MI",
  "PBKS",
  "RR",
  "RCB",
  "SRH",
];
const ROLES = ["All", "Batsman", "Bowler", "All-Rounder", "Wicket-Keeper"];
const SORT_OPTIONS = [
  { value: "points", label: "Most points" },
  { value: "name", label: "Name A-Z" },
  { value: "role", label: "By role" },
];

interface PlayersContentProps {
  players: any[];
}

function TeamFilterCircle({
  code,
  active,
  onClick,
}: {
  code: string;
  active: boolean;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_TEAM_COLORS[code] || "#666";

  return (
    <button
      onClick={onClick}
      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition ${
        active
          ? "border-2 border-white"
          : "border-2 border-transparent opacity-60 hover:opacity-100"
      }`}
      style={{ backgroundColor: active ? color : undefined }}
    >
      {imgError ? (
        <span className="text-white font-bold text-xs">{code}</span>
      ) : (
        <img
          src={`/images/teams/${code}.webp`}
          alt={code}
          className="w-7 h-7 object-contain"
          onError={() => setImgError(true)}
        />
      )}
    </button>
  );
}

function FranchiseBadge({ code }: { code: string }) {
  const [imgError, setImgError] = useState(false);
  const color = IPL_TEAM_COLORS[code] || "#666";

  return (
    <div
      className="absolute bottom-0 right-1/4 translate-x-1/2 w-6 h-6 rounded-full border-2 border-card flex items-center justify-center"
      style={{ backgroundColor: color }}
    >
      {imgError ? (
        <span
          className="text-white text-xs font-bold"
          style={{ fontSize: "0.5rem" }}
        >
          {code}
        </span>
      ) : (
        <img
          src={`/images/teams/${code}.webp`}
          alt={code}
          className="w-4 h-4 object-contain"
          onError={() => setImgError(true)}
        />
      )}
    </div>
  );
}

export default function PlayersContent({ players }: PlayersContentProps) {
  const router = useRouter();
  const [filterTeam, setFilterTeam] = useState("All");
  const [filterRole, setFilterRole] = useState("All");
  const [sortBy, setSortBy] = useState("points");
  const [visibleCount, setVisibleCount] = useState(24);
  const [ownerMap, setOwnerMap] = useState<Record<string, any>>({});

  // Fetch ownership data client-side
  useEffect(() => {
    const fetchOwnership = async () => {
      try {
        const teamsRes = await fetch("/api/teams");
        const teamsJson = await teamsRes.json();
        const teams = teamsJson.data || [];
        const map: Record<string, any> = {};

        await Promise.all(
          (teams || []).map(async (ft: any) => {
            try {
              const teamRes = await fetch(`/api/teams/${ft.teamId}`);
              const teamJson = await teamRes.json();
              const teamData = teamJson.data || teamJson;
              (teamData.players || []).forEach((p: any) => {
                if (p.playerId) {
                  map[p.playerId] = {
                    teamName: ft.teamName,
                    ownerName: ft.ownerName || "",
                    jerseyColor: getJerseyColor(ft.teamName),
                  };
                }
              });
            } catch {
              /* ignore individual team fetch errors */
            }
          })
        );

        setOwnerMap(map);
      } catch {
        /* ignore */
      }
    };
    fetchOwnership();
  }, []);

  // Reset visible count when filters change
  useEffect(() => {
    setVisibleCount(24);
  }, [filterTeam, filterRole, sortBy]);

  const filtered = useMemo(() => {
    let list = players || [];
    if (filterTeam !== "All")
      list = list.filter((p: any) => p.teamCode === filterTeam);
    if (filterRole !== "All")
      list = list.filter((p: any) => p.role === filterRole);
    if (sortBy === "points")
      list = [...list].sort((a: any, b: any) => b.seasonTotal - a.seasonTotal);
    if (sortBy === "name")
      list = [...list].sort((a: any, b: any) =>
        a.name.localeCompare(b.name)
      );
    if (sortBy === "role")
      list = [...list].sort((a: any, b: any) =>
        a.role.localeCompare(b.role)
      );
    return list;
  }, [players, filterTeam, filterRole, sortBy]);

  const visible = filtered.slice(0, visibleCount);
  const sortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label || "";

  return (
    <div className="min-h-screen bg-background pt-4 px-4 md:px-8 max-w-6xl mx-auto">
      {/* Header */}
      <h1 className="text-2xl sm:text-3xl font-bold text-white">Players</h1>
      <p className="text-sm text-gray-400 mt-1">
        IPL 2026 &middot; {players?.length || 0} players across 10 teams
      </p>

      {/* Filters */}
      <div className="mt-6 space-y-4">
        {/* Team filter */}
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
            Team
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => setFilterTeam("All")}
              className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition ${
                filterTeam === "All"
                  ? "bg-primary text-black"
                  : "bg-muted text-gray-400"
              }`}
            >
              All
            </button>
            {TEAM_CODES.map((code) => (
              <TeamFilterCircle
                key={code}
                code={code}
                active={filterTeam === code}
                onClick={() =>
                  setFilterTeam(filterTeam === code ? "All" : code)
                }
              />
            ))}
          </div>
        </div>

        {/* Role filter */}
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
            Role
          </p>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((role) => (
              <button
                key={role}
                onClick={() => setFilterRole(role)}
                className={`px-4 py-1.5 rounded-full text-sm transition ${
                  filterRole === role
                    ? "bg-primary text-black font-semibold"
                    : "bg-muted text-gray-400 border border-border hover:border-gray-500"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Sort */}
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
            Sort
          </p>
          <div className="relative w-full md:w-64">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-card border border-border text-white rounded-xl px-4 py-3 w-full appearance-none cursor-pointer focus:outline-none focus:border-primary"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              &#9660;
            </span>
          </div>
        </div>
      </div>

      {/* Results count */}
      <p className="mt-6 mb-4 text-sm text-gray-400">
        Showing{" "}
        <span className="text-primary font-semibold">{filtered.length}</span>{" "}
        players &middot; sorted by {sortLabel}
      </p>

      {/* Player grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
        {visible.map((player: any) => {
          const owner = ownerMap[player._id];
          return (
            <div
              key={player._id}
              className="bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-muted transition"
              onClick={() => router.push(`/players/${player._id}`)}
            >
              <div className="relative flex justify-center mb-3">
                <PlayerAvatar
                  player={{
                    _id: player._id,
                    name: player.name,
                  }}
                  size="lg"
                />
                <FranchiseBadge code={player.teamCode} />
              </div>
              <p className="text-white font-semibold text-sm text-center truncate">
                {player.name}
              </p>
              <p className="text-gray-400 text-xs text-center mt-0.5">
                {player.role}
              </p>
              <div className="mt-2 text-center">
                {player.seasonTotal > 0 ? (
                  <>
                    <p className="text-primary font-bold text-xl">
                      +{player.seasonTotal}
                    </p>
                    <p className="text-gray-400 text-xs">season pts</p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-600 text-lg">&mdash;</p>
                    <p className="text-gray-600 text-xs">no matches</p>
                  </>
                )}
              </div>
              <div className="mt-2 text-center">
                {owner ? (
                  <>
                    <p
                      className="text-xs truncate"
                      style={{ color: owner.jerseyColor }}
                    >
                      {owner.teamName}
                    </p>
                    <p className="text-gray-500 text-xs">{owner.ownerName}</p>
                  </>
                ) : (
                  <p className="text-gray-600 text-xs">Unowned</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Load more */}
      {visibleCount < filtered.length && (
        <div className="mt-6 mb-8 text-center">
          <button
            onClick={() => setVisibleCount((prev) => prev + 24)}
            className="bg-card border border-border text-white px-6 py-3 rounded-xl hover:border-primary transition"
          >
            Load more &middot; {filtered.length - visibleCount} remaining
          </button>
        </div>
      )}

      {visibleCount >= filtered.length && <div className="pb-8" />}
    </div>
  );
}
