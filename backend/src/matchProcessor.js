const { fetchCompletedMatchIds, scrapeScorecard } = require('./scraper');
const { calculateMatchPoints } = require('./calculator');
const Player = require('../models/Player');
const PlayerMapping = require('../models/PlayerMapping');
const PlayerPoints = require('../models/PlayerPoints');
const MatchResult = require('../models/MatchResult');
const UnresolvedPlayer = require('../models/UnresolvedPlayer');

/**
 * Resolve an ESPN player to a DB Player document.
 *
 * Resolution flow (3 layers):
 *   1. Direct match: Player.findOne({ name: displayName })
 *   2. Mapping by battingName: PlayerMapping.findOne({ espnName: battingName })
 *   3. Mapping by displayName: PlayerMapping.findOne({ espnName: displayName })
 *   4. Log to UnresolvedPlayer, return null
 */
async function resolvePlayer(espnName, espnBattingName, matchId) {
  // Layer 1: direct match on displayName
  const direct = await Player.findOne({ name: espnName });
  if (direct) return direct;

  // Layer 2: mapping by battingName
  if (espnBattingName) {
    const mapping = await PlayerMapping.findOne({ espnName: espnBattingName });
    if (mapping) {
      const player = await Player.findById(mapping.playerId);
      if (player) return player;
    }
  }

  // Layer 3: mapping by displayName
  const mapping2 = await PlayerMapping.findOne({ espnName: espnName });
  if (mapping2) {
    const player = await Player.findById(mapping2.playerId);
    if (player) return player;
  }

  // Unresolved — log it and return null
  console.warn(`  UNRESOLVED: ${espnName} (batting: ${espnBattingName})`);
  await UnresolvedPlayer.findOneAndUpdate(
    { espnName, matchId },
    { espnName, matchId, resolved: false },
    { upsert: true }
  );
  return null;
}

/**
 * Process a single match: scrape, calculate points, save to DB.
 */
async function processMatch(matchId) {
  console.log(`\nProcessing match ${matchId}...`);

  // Check if already processed
  const existing = await MatchResult.findOne({ espnMatchId: matchId });
  if (existing && existing.status === 'completed') {
    console.log(`  Match ${matchId} already completed, skipping.`);
    return { status: 'skipped', matchId };
  }

  // Create or update MatchResult as 'processing'
  const matchResult = await MatchResult.findOneAndUpdate(
    { espnMatchId: matchId },
    { espnMatchId: matchId, status: 'processing' },
    { upsert: true, new: true }
  );

  try {
    // Scrape scorecard
    const scorecardData = await scrapeScorecard(matchId);
    if (!scorecardData.playerStats || scorecardData.playerStats.length === 0) {
      console.error(`  No player stats found for match ${matchId}`);
      matchResult.status = 'failed';
      await matchResult.save();
      return { status: 'failed', matchId, reason: 'no player stats' };
    }

    // Calculate points
    const playerResults = calculateMatchPoints(scorecardData);

    // Resolve MOTM player
    let motmPlayerId = null;
    if (scorecardData.motm?.playerName) {
      const motmPlayer = await resolvePlayer(
        scorecardData.motm.playerName,
        '', // MOTM name is already a displayName
        matchResult._id
      );
      if (motmPlayer) motmPlayerId = motmPlayer._id;
    }

    // Update MatchResult with match info
    matchResult.matchNumber = scorecardData.matchNumber;
    matchResult.team1 = scorecardData.team1;
    matchResult.team2 = scorecardData.team2;
    matchResult.team1Code = scorecardData.team1Code;
    matchResult.team2Code = scorecardData.team2Code;
    matchResult.venue = scorecardData.venue;
    matchResult.result = scorecardData.result;
    matchResult.motmPlayerName = scorecardData.motm?.playerName || '';
    matchResult.motmPlayerId = motmPlayerId;

    // Parse match date
    if (scorecardData.matchDate) {
      const dateStr = scorecardData.matchDate.replace(/ - .+$/, '');
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        matchResult.matchDate = parsed;
      }
    }

    matchResult.rawData = {
      impactPlayerSubs: scorecardData.impactPlayerSubs,
      team1Score: scorecardData.team1Score,
      team2Score: scorecardData.team2Score
    };

    // Save PlayerPoints for each player
    let saved = 0;
    let unresolved = 0;

    for (const result of playerResults) {
      const player = await resolvePlayer(
        result.espnName,
        result.espnBattingName,
        matchResult._id
      );

      if (!player) {
        unresolved++;
        continue;
      }

      await PlayerPoints.findOneAndUpdate(
        { matchId: matchResult._id, playerId: player._id },
        {
          matchId: matchResult._id,
          playerId: player._id,
          espnMatchId: matchId,
          batting: {
            r: result.batting?.runs || 0,
            ballsFaced: result.batting?.ballsFaced || 0,
            fours: result.batting?.fours || 0,
            sixes: result.batting?.sixes || 0,
            strikeRate: result.batting?.strikeRate || 0,
            dismissed: result.batting?.dismissed || false,
            dnb: result.batting?.dnb || false
          },
          bowling: {
            wickets: result.bowling?.wickets || 0,
            overs: result.bowling?.overs || 0,
            runsConceded: result.bowling?.runsConceded || 0,
            maidens: result.bowling?.maidens || 0,
            dotBalls: result.bowling?.dotBalls || 0,
            ballsBowled: result.bowling?.ballsBowled || 0
          },
          fielding: {
            catches: result.fielding?.catches || 0,
            runOuts: result.fielding?.runOuts || 0,
            stumpings: result.fielding?.stumpings || 0,
            isSubFielder: result.fielding?.isSubFielder || false
          },
          bonus: {
            motm: result.breakdown.motmPts > 0
          },
          breakdown: result.breakdown
        },
        { upsert: true, new: true }
      );
      saved++;
    }

    // Mark as completed
    matchResult.status = 'completed';
    await matchResult.save();

    console.log(`  Match ${matchId} completed: ${saved} players saved, ${unresolved} unresolved`);
    return { status: 'completed', matchId, saved, unresolved };
  } catch (err) {
    console.error(`  Error processing match ${matchId}:`, err.message);
    matchResult.status = 'failed';
    await matchResult.save();
    return { status: 'failed', matchId, reason: err.message };
  }
}

/**
 * Process all new completed matches.
 */
async function processAllMatches() {
  console.log('=== Starting match processing ===');
  const startTime = Date.now();

  try {
    const matches = await fetchCompletedMatchIds();
    console.log(`Found ${matches.length} completed matches on ESPN`);

    const results = { processed: 0, skipped: 0, failed: 0 };

    for (const match of matches) {
      const result = await processMatch(match.matchId);
      results[result.status === 'completed' ? 'processed' : result.status]++;
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n=== Match processing complete in ${elapsed}s ===`);
    console.log(`  Processed: ${results.processed}, Skipped: ${results.skipped}, Failed: ${results.failed}`);

    return results;
  } catch (err) {
    console.error('Error in processAllMatches:', err.message);
    return { processed: 0, skipped: 0, failed: 0, error: err.message };
  }
}

module.exports = { processMatch, processAllMatches, resolvePlayer };
