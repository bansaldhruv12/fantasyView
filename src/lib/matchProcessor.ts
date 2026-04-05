/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchCompletedMatchIds, scrapeScorecard } from "./scraper";
import { calculateMatchPoints } from "./calculator";
import { dbConnect } from "./db";
import Player from "./models/Player";
import PlayerMapping from "./models/PlayerMapping";
import PlayerPoints from "./models/PlayerPoints";
import MatchResult from "./models/MatchResult";
import UnresolvedPlayer from "./models/UnresolvedPlayer";

async function resolvePlayer(espnName: string, espnBattingName: string, matchId: any) {
  const direct = await Player.findOne({ name: espnName });
  if (direct) return direct;

  if (espnBattingName) {
    const mapping = await PlayerMapping.findOne({ espnName: espnBattingName });
    if (mapping) {
      const player = await Player.findById(mapping.playerId);
      if (player) return player;
    }
  }

  const mapping2 = await PlayerMapping.findOne({ espnName: espnName });
  if (mapping2) {
    const player = await Player.findById(mapping2.playerId);
    if (player) return player;
  }

  console.warn(`  UNRESOLVED: ${espnName} (batting: ${espnBattingName})`);
  await UnresolvedPlayer.findOneAndUpdate(
    { espnName, matchId },
    { espnName, matchId, resolved: false },
    { upsert: true }
  );
  return null;
}

async function processMatch(matchId: string) {
  console.log(`\nProcessing match ${matchId}...`);

  const existing = await MatchResult.findOne({ espnMatchId: matchId });
  if (existing && existing.status === "completed") {
    console.log(`  Match ${matchId} already completed, skipping.`);
    return { status: "skipped", matchId };
  }

  const matchResult: any = await MatchResult.findOneAndUpdate(
    { espnMatchId: matchId },
    { espnMatchId: matchId, status: "processing" },
    { upsert: true, returnDocument: "after" }
  );

  try {
    const scorecardData = await scrapeScorecard(matchId);
    if (!scorecardData.playerStats || scorecardData.playerStats.length === 0) {
      console.error(`  No player stats found for match ${matchId}`);
      matchResult.status = "failed";
      await matchResult.save();
      return { status: "failed", matchId, reason: "no player stats" };
    }

    const playerResults = calculateMatchPoints(scorecardData);

    let motmPlayerId = null;
    if (scorecardData.motm?.playerName) {
      const motmPlayer = await resolvePlayer(scorecardData.motm.playerName, "", matchResult._id);
      if (motmPlayer) motmPlayerId = motmPlayer._id;
    }

    matchResult.matchNumber = scorecardData.matchNumber;
    matchResult.team1 = scorecardData.team1;
    matchResult.team2 = scorecardData.team2;
    matchResult.team1Code = scorecardData.team1Code;
    matchResult.team2Code = scorecardData.team2Code;
    matchResult.venue = scorecardData.venue;
    matchResult.result = scorecardData.result;
    matchResult.motmPlayerName = scorecardData.motm?.playerName || "";
    matchResult.motmPlayerId = motmPlayerId;

    if (scorecardData.matchDate) {
      const dateStr = scorecardData.matchDate.replace(/ - .+$/, "");
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        matchResult.matchDate = parsed;
      }
    }

    matchResult.rawData = {
      impactPlayerSubs: scorecardData.impactPlayerSubs,
      team1Score: scorecardData.team1Score,
      team2Score: scorecardData.team2Score,
    };

    let saved = 0;
    let unresolved = 0;

    for (const result of playerResults) {
      const player = await resolvePlayer(result.espnName, result.espnBattingName, matchResult._id);
      if (!player) { unresolved++; continue; }

      await PlayerPoints.findOneAndUpdate(
        { matchId: matchResult._id, playerId: player._id },
        {
          matchId: matchResult._id,
          playerId: player._id,
          espnMatchId: matchId,
          batting: {
            runs: result.batting?.runs || 0,
            ballsFaced: result.batting?.ballsFaced || 0,
            fours: result.batting?.fours || 0,
            sixes: result.batting?.sixes || 0,
            strikeRate: result.batting?.strikeRate || 0,
            dismissed: result.batting?.dismissed || false,
            dnb: result.batting?.dnb || false,
          },
          bowling: {
            wickets: result.bowling?.wickets || 0,
            overs: result.bowling?.overs || 0,
            runsConceded: result.bowling?.runsConceded || 0,
            maidens: result.bowling?.maidens || 0,
            dotBalls: result.bowling?.dotBalls || 0,
            ballsBowled: result.bowling?.ballsBowled || 0,
          },
          fielding: {
            catches: result.fielding?.catches || 0,
            runOuts: result.fielding?.runOuts || 0,
            stumpings: result.fielding?.stumpings || 0,
            isSubFielder: result.fielding?.isSubFielder || false,
          },
          bonus: { motm: result.breakdown.motmPts > 0 },
          breakdown: result.breakdown,
        },
        { upsert: true, returnDocument: "after" }
      );
      saved++;
    }

    matchResult.status = "completed";
    await matchResult.save();

    console.log(`  Match ${matchId} completed: ${saved} players saved, ${unresolved} unresolved`);
    return { status: "completed", matchId, saved, unresolved };
  } catch (err: any) {
    console.error(`  Error processing match ${matchId}:`, err.message);
    matchResult.status = "failed";
    await matchResult.save();
    return { status: "failed", matchId, reason: err.message };
  }
}

export async function processAllMatches() {
  console.log("=== Starting match processing ===");
  const startTime = Date.now();

  try {
    await dbConnect();
    const matches = await fetchCompletedMatchIds();
    console.log(`Found ${matches.length} completed matches on ESPN`);

    const results = { processed: 0, skipped: 0, failed: 0 };

    for (const match of matches) {
      const result = await processMatch(match.matchId);
      if (result.status === "completed") results.processed++;
      else if (result.status === "skipped") results.skipped++;
      else results.failed++;
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n=== Match processing complete in ${elapsed}s ===`);
    console.log(`  Processed: ${results.processed}, Skipped: ${results.skipped}, Failed: ${results.failed}`);

    return results;
  } catch (err: any) {
    console.error("Error in processAllMatches:", err.message);
    return { processed: 0, skipped: 0, failed: 0, error: err.message };
  }
}

export { processMatch, resolvePlayer };
