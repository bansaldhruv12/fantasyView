/**
 * Fantasy Points Calculator
 *
 * Takes raw player stats from the scraper and computes a full points breakdown.
 */

/**
 * Convert overs (e.g. 3.4) to balls (e.g. 22).
 */
function oversToBalls(overs) {
  const full = Math.floor(overs);
  const partial = Math.round((overs % 1) * 10);
  return full * 6 + partial;
}

/**
 * Calculate batting points and breakdown.
 */
function calculateBatting(batting) {
  if (!batting || batting.dnb) {
    return {
      runPts: 0, boundaryPts: 0, sixPts: 0, milestonePts: 0,
      srBonus: 0, duckPenalty: 0, battingTotal: 0
    };
  }

  const runPts = batting.runs * 1;
  const boundaryPts = batting.fours * 2;
  const sixPts = batting.sixes * 3;
  const milestonePts = Math.floor(batting.runs / 25) * 10;
  const srBonus = batting.runs - batting.ballsFaced;
  const duckPenalty = (batting.runs === 0 && batting.dismissed) ? -10 : 0;

  const battingTotal = runPts + boundaryPts + sixPts + milestonePts + srBonus + duckPenalty;

  return { runPts, boundaryPts, sixPts, milestonePts, srBonus, duckPenalty, battingTotal };
}

/**
 * Calculate bowling points and breakdown.
 */
function calculateBowling(bowling) {
  if (!bowling) {
    return {
      wicketPts: 0, maidenPts: 0, economyBonus: 0, dotBallPts: 0,
      wicketHaulBonus: 0, bowlingTotal: 0
    };
  }

  const wicketPts = bowling.wickets * 25;
  const maidenPts = bowling.maidens * 15;

  const ballsBowled = bowling.ballsBowled || oversToBalls(bowling.overs);
  const economyBonus = (ballsBowled * 2) - bowling.runsConceded;

  const dotBallPts = bowling.dotBalls * 1;

  // Non-stacking: only the highest bonus applies
  let wicketHaulBonus = 0;
  if (bowling.wickets >= 7) {
    wicketHaulBonus = 100;
  } else if (bowling.wickets >= 5) {
    wicketHaulBonus = 50;
  } else if (bowling.wickets >= 3) {
    wicketHaulBonus = 25;
  }

  const bowlingTotal = wicketPts + maidenPts + economyBonus + dotBallPts + wicketHaulBonus;

  return { wicketPts, maidenPts, economyBonus, dotBallPts, wicketHaulBonus, bowlingTotal };
}

/**
 * Calculate fielding points and breakdown.
 */
function calculateFielding(fielding) {
  if (!fielding) {
    return { catchPts: 0, runOutPts: 0, stumpingPts: 0, fieldingTotal: 0 };
  }

  const catchPts = fielding.catches * 15;
  const runOutPts = fielding.runOuts * 10;
  const stumpingPts = fielding.stumpings * 10;

  const fieldingTotal = catchPts + runOutPts + stumpingPts;

  return { catchPts, runOutPts, stumpingPts, fieldingTotal };
}

/**
 * Calculate full points breakdown for a single player.
 *
 * @param {Object} playerStat - A single entry from scrapeScorecard().playerStats
 * @param {Boolean} isMotm - Whether this player is Man of the Match
 * @returns {Object} Full breakdown with all point categories and total
 */
function calculatePlayerPoints(playerStat, isMotm = false) {
  const batting = calculateBatting(playerStat.batting);
  const bowling = calculateBowling(playerStat.bowling);
  const fielding = calculateFielding(playerStat.fielding);
  const motmPts = isMotm ? 25 : 0;

  const total = batting.battingTotal + bowling.bowlingTotal + fielding.fieldingTotal + motmPts;

  return {
    ...batting,
    ...bowling,
    ...fielding,
    motmPts,
    total
  };
}

/**
 * Calculate points for all players in a match.
 *
 * @param {Object} scorecardData - Output from scrapeScorecard()
 * @returns {Array} Array of { espnName, espnBattingName, espnId, team, teamCode, batting, bowling, fielding, breakdown }
 */
function calculateMatchPoints(scorecardData) {
  const motmEspnId = scorecardData.motm?.espnId || '';

  return scorecardData.playerStats.map(playerStat => {
    const isMotm = motmEspnId && playerStat.espnId === motmEspnId;
    const breakdown = calculatePlayerPoints(playerStat, isMotm);

    return {
      espnName: playerStat.espnName,
      espnBattingName: playerStat.espnBattingName,
      espnId: playerStat.espnId,
      team: playerStat.team,
      teamCode: playerStat.teamCode,
      batting: playerStat.batting,
      bowling: playerStat.bowling,
      fielding: playerStat.fielding,
      dismissalString: playerStat.dismissalString,
      breakdown
    };
  });
}

module.exports = { calculatePlayerPoints, calculateMatchPoints, oversToBalls };
