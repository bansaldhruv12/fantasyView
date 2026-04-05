/* eslint-disable @typescript-eslint/no-explicit-any */
import { dbConnect } from "@/lib/db";
import User from "@/lib/models/User";
import FantasyTeam from "@/lib/models/FantasyTeam";
import PlayerPoints from "@/lib/models/PlayerPoints";
import MatchResult from "@/lib/models/MatchResult";
import Player from "@/lib/models/Player";
import PlayerMapping from "@/lib/models/PlayerMapping";
import UnresolvedPlayer from "@/lib/models/UnresolvedPlayer";

// Ensure all models are registered for populate() calls
void User;

// ─── Leaderboard ────────────────────────────────────────────────────────────

export async function getLeaderboard() {
  await dbConnect();

  const fantasyTeams = await FantasyTeam.find({})
    .populate("ownerId", "name")
    .lean();

  // Get all player IDs across all fantasy teams
  const allPlayerIds: any[] = [];
  for (const ft of fantasyTeams) {
    for (const p of (ft as any).players) {
      if (p.player) allPlayerIds.push(p.player);
    }
  }

  // Season totals per player
  const seasonAgg = await PlayerPoints.aggregate([
    { $match: { playerId: { $in: allPlayerIds } } },
    { $group: { _id: "$playerId", total: { $sum: "$breakdown.total" } } },
  ]);
  const seasonMap: Record<string, number> = {};
  for (const s of seasonAgg) {
    seasonMap[s._id.toString()] = s.total;
  }

  // Find the most recently completed match
  const lastMatch = await MatchResult.findOne({ status: "completed" })
    .sort({ matchDate: -1 })
    .select("_id espnMatchId")
    .lean();

  // Last match points per player
  const lastMatchMap: Record<string, number> = {};
  if (lastMatch) {
    const lastAgg = await PlayerPoints.aggregate([
      { $match: { matchId: (lastMatch as any)._id, playerId: { $in: allPlayerIds } } },
      { $group: { _id: "$playerId", total: { $sum: "$breakdown.total" } } },
    ]);
    for (const l of lastAgg) {
      lastMatchMap[l._id.toString()] = l.total;
    }
  }

  // Build leaderboard
  const leaderboard = fantasyTeams.map((ft: any) => {
    let seasonTotal = 0;
    let lastMatchPoints = 0;
    for (const p of ft.players) {
      const pid = p.player?.toString();
      if (pid) {
        seasonTotal += seasonMap[pid] || 0;
        lastMatchPoints += lastMatchMap[pid] || 0;
      }
    }
    return {
      teamId: ft._id,
      teamName: ft.name,
      jerseyColor: ft.jerseyColor,
      ownerName: ft.ownerId?.name || "",
      seasonTotal,
      lastMatchPoints,
      playerCount: ft.players.length,
    };
  });

  leaderboard.sort((a: any, b: any) => b.seasonTotal - a.seasonTotal);

  // Add rank
  const data = leaderboard.map((entry: any, i: number) => ({
    rank: i + 1,
    ...entry,
  }));

  return data;
}

// ─── Matches list ───────────────────────────────────────────────────────────

export async function getMatches() {
  await dbConnect();

  const matches = await MatchResult.find({ status: "completed" })
    .sort({ matchNumber: 1 })
    .select(
      "espnMatchId matchNumber team1 team2 team1Code team2Code venue matchDate result motmPlayerName status"
    )
    .lean();

  // Attach playerPointsCount per match
  const matchIds = matches.map((m: any) => m._id);
  const counts = await PlayerPoints.aggregate([
    { $match: { matchId: { $in: matchIds } } },
    { $group: { _id: "$matchId", count: { $sum: 1 } } },
  ]);
  const countMap: Record<string, number> = {};
  for (const c of counts) {
    countMap[c._id.toString()] = c.count;
  }

  const data = matches.map((m: any) => ({
    espnMatchId: m.espnMatchId,
    matchNumber: m.matchNumber,
    team1: m.team1,
    team2: m.team2,
    team1Code: m.team1Code,
    team2Code: m.team2Code,
    venue: m.venue,
    matchDate: m.matchDate,
    result: m.result,
    motmPlayerName: m.motmPlayerName,
    status: m.status,
    playerPointsCount: countMap[m._id.toString()] || 0,
  }));

  return data;
}

// ─── Match detail ───────────────────────────────────────────────────────────

export async function getMatchDetail(espnMatchId: string) {
  await dbConnect();

  const match: any = await MatchResult.findOne({ espnMatchId }).lean();
  if (!match) return null;

  // Get all PlayerPoints for this match
  const allPoints = await PlayerPoints.find({ matchId: match._id })
    .populate("playerId", "name role currentTeam teamCode imageUrl")
    .lean();

  // Build scorecardData: group by IPL team
  const teamMap: Record<string, any[]> = {};
  for (const pp of allPoints as any[]) {
    if (!pp.playerId) continue;
    const teamCode = pp.playerId.teamCode || "UNK";
    if (!teamMap[teamCode]) teamMap[teamCode] = [];
    teamMap[teamCode].push({
      _id: pp.playerId._id.toString(),
      name: pp.playerId.name,
      role: pp.playerId.role,
      teamCode: pp.playerId.teamCode,
      imageUrl: pp.playerId.imageUrl,
      breakdown: pp.breakdown,
      batting: pp.batting,
      bowling: pp.bowling,
      fielding: pp.fielding,
      bonus: pp.bonus,
    });
  }
  // Sort players within each team by total descending
  for (const code of Object.keys(teamMap)) {
    teamMap[code].sort(
      (a: any, b: any) => (b.breakdown?.total || 0) - (a.breakdown?.total || 0)
    );
  }
  const scorecardData = Object.entries(teamMap).map(([teamCode, players]) => ({
    teamCode,
    players,
  }));

  // Build fantasyTeamsData
  const fantasyTeams = await FantasyTeam.find({})
    .populate("ownerId", "name")
    .lean();

  // Map playerId to breakdown.total for this match
  const pointsMap: Record<string, number> = {};
  for (const pp of allPoints as any[]) {
    if (pp.playerId?._id) {
      pointsMap[pp.playerId._id.toString()] = pp.breakdown?.total || 0;
    }
  }

  // Calculate season totals per fantasy team
  const allTeamPlayerIds: any[] = [];
  for (const ft of fantasyTeams as any[]) {
    for (const p of ft.players) {
      if (p.player) allTeamPlayerIds.push(p.player);
    }
  }
  const seasonTotals = await PlayerPoints.aggregate([
    { $match: { playerId: { $in: allTeamPlayerIds } } },
    { $group: { _id: "$playerId", total: { $sum: "$breakdown.total" } } },
  ]);
  const seasonMap: Record<string, number> = {};
  for (const s of seasonTotals) {
    seasonMap[s._id.toString()] = s.total;
  }

  const fantasyTeamsData = (fantasyTeams as any[]).map((ft: any) => {
    let matchPoints = 0;
    let seasonTotal = 0;
    for (const p of ft.players) {
      const pid = p.player?.toString();
      if (pid) {
        matchPoints += pointsMap[pid] || 0;
        seasonTotal += seasonMap[pid] || 0;
      }
    }
    return {
      teamId: ft._id,
      teamName: ft.name,
      jerseyColor: ft.jerseyColor,
      ownerName: ft.ownerId?.name || "",
      matchPoints,
      seasonTotal,
    };
  });
  fantasyTeamsData.sort((a: any, b: any) => b.matchPoints - a.matchPoints);

  // Parse scores from rawData
  function parseScore(scoreStr: string | undefined) {
    if (!scoreStr) return { score: "", overs: "" };
    const scoreMatch = scoreStr.match(/^(\d+(?:\/\d+)?)/);
    const oversMatch = scoreStr.match(/(\d+(?:\.\d+)?)\s*ov/);
    return {
      score: scoreMatch ? scoreMatch[1] : scoreStr,
      overs: oversMatch ? oversMatch[1] : scoreMatch ? "20" : "",
    };
  }
  const t1 = parseScore(match.rawData?.team1Score);
  const t2 = parseScore(match.rawData?.team2Score);
  match.team1Score = t1.score;
  match.team2Score = t2.score;
  match.team1Overs = t1.overs;
  match.team2Overs = t2.overs;

  return {
    match,
    scorecardData,
    fantasyTeamsData,
  };
}

// ─── Teams list ─────────────────────────────────────────────────────────────

export async function getTeams() {
  await dbConnect();

  const teams = await FantasyTeam.find({})
    .populate("ownerId", "name")
    .lean();

  // Collect all player IDs across all teams
  const allPlayerIds: any[] = [];
  for (const t of teams as any[]) {
    for (const p of t.players) {
      if (p.player) allPlayerIds.push(p.player);
    }
  }

  // Season totals per player
  const seasonAgg = await PlayerPoints.aggregate([
    { $match: { playerId: { $in: allPlayerIds } } },
    { $group: { _id: "$playerId", total: { $sum: "$breakdown.total" } } },
  ]);
  const seasonMap: Record<string, number> = {};
  for (const s of seasonAgg) {
    seasonMap[s._id.toString()] = s.total;
  }

  // Find most recent completed match
  const lastMatch = await MatchResult.findOne({ status: "completed" })
    .sort({ matchNumber: -1 })
    .select("_id")
    .lean();

  // Last match points per player
  const lastMatchMap: Record<string, number> = {};
  if (lastMatch) {
    const lastAgg = await PlayerPoints.aggregate([
      { $match: { matchId: (lastMatch as any)._id, playerId: { $in: allPlayerIds } } },
      { $group: { _id: "$playerId", total: { $sum: "$breakdown.total" } } },
    ]);
    for (const l of lastAgg) {
      lastMatchMap[l._id.toString()] = l.total;
    }
  }

  const data = (teams as any[]).map((t: any) => {
    let seasonTotal = 0;
    let lastMatchPoints = 0;
    for (const p of t.players) {
      const pid = p.player?.toString();
      if (pid) {
        seasonTotal += seasonMap[pid] || 0;
        lastMatchPoints += lastMatchMap[pid] || 0;
      }
    }
    return {
      teamId: t._id,
      teamName: t.name,
      jerseyColor: t.jerseyColor,
      ownerName: t.ownerId?.name || "",
      seasonTotal,
      lastMatchPoints,
      playerCount: t.players.length,
    };
  });

  data.sort((a: any, b: any) => b.seasonTotal - a.seasonTotal);

  return data;
}

// ─── Team detail ────────────────────────────────────────────────────────────

export async function getTeamDetail(id: string) {
  await dbConnect();

  const team: any = await FantasyTeam.findById(id)
    .populate("ownerId", "name")
    .lean();

  if (!team) return null;

  const playerIds = team.players.map((p: any) => p.player).filter(Boolean);

  // Get all player details
  const playerDocs = await Player.find({ _id: { $in: playerIds } })
    .select("name role currentTeam teamCode imageUrl")
    .lean();
  const playerDocMap: Record<string, any> = {};
  for (const pd of playerDocs) {
    playerDocMap[(pd as any)._id.toString()] = pd;
  }

  // Get all PlayerPoints for these players
  const allPoints = await PlayerPoints.find({ playerId: { $in: playerIds } })
    .populate("matchId", "espnMatchId matchNumber team1 team2 matchDate")
    .lean();

  // Group points by playerId
  const pointsByPlayer: Record<string, any[]> = {};
  for (const pp of allPoints as any[]) {
    const pid = pp.playerId.toString();
    if (!pointsByPlayer[pid]) pointsByPlayer[pid] = [];
    pointsByPlayer[pid].push(pp);
  }

  // Find most recent completed match
  const lastMatch = await MatchResult.findOne({ status: "completed" })
    .sort({ matchNumber: -1 })
    .select("_id")
    .lean();

  // Build players array
  let seasonTotal = 0;
  let lastMatchPoints = 0;

  const players = team.players.map((tp: any) => {
    const pid = tp.player?.toString();
    const playerDoc = pid ? playerDocMap[pid] : null;
    const playerPoints = pid ? pointsByPlayer[pid] || [] : [];

    const perMatchPoints = playerPoints
      .filter((pp: any) => pp.matchId)
      .map((pp: any) => ({
        espnMatchId: pp.matchId.espnMatchId,
        matchNumber: pp.matchId.matchNumber,
        team1: pp.matchId.team1,
        team2: pp.matchId.team2,
        matchDate: pp.matchId.matchDate,
        points: pp.breakdown?.total || 0,
        breakdown: pp.breakdown,
      }))
      .sort((a: any, b: any) => (a.matchNumber || 0) - (b.matchNumber || 0));

    const playerSeasonTotal = perMatchPoints.reduce(
      (sum: number, p: any) => sum + p.points,
      0
    );
    seasonTotal += playerSeasonTotal;

    // Last match points for this player
    const lastMatchPp = lastMatch
      ? playerPoints.find(
          (pp: any) =>
            pp.matchId?._id?.toString() === (lastMatch as any)._id.toString()
        )
      : null;
    const playerLastMatch = lastMatchPp?.breakdown?.total || 0;
    lastMatchPoints += playerLastMatch;

    return {
      playerId: tp.player,
      name: playerDoc?.name || "",
      role: playerDoc?.role || "",
      currentTeam: playerDoc?.currentTeam || "",
      teamCode: playerDoc?.teamCode || "",
      imageUrl: playerDoc?.imageUrl || "",
      boughtAt: tp.boughtAt,
      seasonTotal: playerSeasonTotal,
      perMatchPoints,
    };
  });

  players.sort((a: any, b: any) => b.seasonTotal - a.seasonTotal);

  return {
    teamId: team._id,
    teamName: team.name,
    jerseyColor: team.jerseyColor,
    ownerName: team.ownerId?.name || "",
    walletBalance: team.walletBalance,
    players,
    seasonTotal,
    lastMatchPoints,
  };
}

// ─── Players list ───────────────────────────────────────────────────────────

export async function getPlayers(filters?: {
  teamCode?: string;
  role?: string;
}) {
  await dbConnect();

  const filter: Record<string, string> = {};
  if (filters?.teamCode) filter.teamCode = filters.teamCode;
  if (filters?.role) filter.role = filters.role;

  const players = await Player.find(filter)
    .select("name role currentTeam teamCode imageUrl")
    .lean();

  // Get season totals for all players in one query
  const playerIds = players.map((p: any) => p._id);
  const totals = await PlayerPoints.aggregate([
    { $match: { playerId: { $in: playerIds } } },
    { $group: { _id: "$playerId", seasonTotal: { $sum: "$breakdown.total" } } },
  ]);
  const totalMap: Record<string, number> = {};
  for (const t of totals) {
    totalMap[t._id.toString()] = t.seasonTotal;
  }

  const data = players.map((p: any) => ({
    _id: p._id,
    name: p.name,
    role: p.role,
    currentTeam: p.currentTeam,
    teamCode: p.teamCode,
    imageUrl: p.imageUrl,
    seasonTotal: totalMap[p._id.toString()] || 0,
  }));

  data.sort((a: any, b: any) => b.seasonTotal - a.seasonTotal);

  return data;
}

// ─── Player detail ──────────────────────────────────────────────────────────

export async function getPlayerDetail(id: string) {
  await dbConnect();

  const player: any = await Player.findById(id).lean();
  if (!player) return null;

  // Get all PlayerPoints for this player
  const points = await PlayerPoints.find({ playerId: player._id })
    .populate("matchId", "espnMatchId matchNumber team1 team2 matchDate")
    .lean();

  const perMatchPoints = (points as any[])
    .filter((pp: any) => pp.matchId)
    .map((pp: any) => ({
      espnMatchId: pp.matchId.espnMatchId,
      matchNumber: pp.matchId.matchNumber,
      team1: pp.matchId.team1,
      team2: pp.matchId.team2,
      matchDate: pp.matchId.matchDate,
      points: pp.breakdown?.total || 0,
      breakdown: pp.breakdown,
    }))
    .sort((a: any, b: any) => (a.matchNumber || 0) - (b.matchNumber || 0));

  const seasonTotal = perMatchPoints.reduce(
    (sum: number, p: any) => sum + p.points,
    0
  );

  return {
    ...player,
    perMatchPoints,
    seasonTotal,
  };
}

// ─── Admin: Unresolved players ──────────────────────────────────────────────

export async function getUnresolvedPlayers() {
  await dbConnect();

  const unresolved = await UnresolvedPlayer.find({ resolved: false })
    .populate("matchId", "team1Code team2Code matchNumber")
    .sort({ createdAt: -1 })
    .lean();

  const data = unresolved.map((u: any) => ({
    _id: u._id,
    espnName: u.espnName,
    cricApiName: u.cricApiName,
    matchId: u.matchId,
    createdAt: u.createdAt,
  }));

  return data;
}

// ─── Admin: Resolve a player ────────────────────────────────────────────────

export async function resolvePlayerMapping(
  unresolvedId: string,
  playerId: string
) {
  await dbConnect();

  const unresolvedPlayer = await UnresolvedPlayer.findById(unresolvedId);
  if (!unresolvedPlayer) return { error: "Unresolved player not found", status: 404 };

  const player = await Player.findById(playerId);
  if (!player) return { error: "Player not found", status: 404 };

  await PlayerMapping.findOneAndUpdate(
    { canonicalName: player.name },
    {
      playerId: player._id,
      canonicalName: player.name,
      espnName: unresolvedPlayer.espnName,
      autoResolved: false,
    },
    { upsert: true }
  );

  unresolvedPlayer.resolved = true;
  unresolvedPlayer.resolvedPlayerId = playerId;
  await unresolvedPlayer.save();

  return { success: true, message: "Resolved" };
}

// ─── Admin: Recalculate match ───────────────────────────────────────────────

export async function recalculateMatch(espnMatchId: string) {
  await dbConnect();

  const matchResult = await MatchResult.findOne({ espnMatchId });
  if (!matchResult) return { error: "Match not found", status: 404 };

  // Delete existing PlayerPoints for this match
  await PlayerPoints.deleteMany({ espnMatchId });

  // Reset match status
  matchResult.status = "pending";
  await matchResult.save();

  return { matchResult, espnMatchId };
}

// ─── Admin: Get mappings ────────────────────────────────────────────────────

export async function getMappings() {
  await dbConnect();

  const mappings = await PlayerMapping.find({})
    .populate("playerId", "name teamCode")
    .sort({ canonicalName: 1 })
    .lean();

  return mappings;
}
