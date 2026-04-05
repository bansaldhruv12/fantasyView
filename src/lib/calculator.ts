/* eslint-disable @typescript-eslint/no-explicit-any */

export function oversToBalls(overs: number): number {
  const full = Math.floor(overs);
  const partial = Math.round((overs % 1) * 10);
  return full * 6 + partial;
}

function calculateBatting(batting: any) {
  if (!batting || batting.dnb) {
    return { runPts: 0, boundaryPts: 0, sixPts: 0, milestonePts: 0, srBonus: 0, duckPenalty: 0, battingTotal: 0 };
  }
  const runPts = batting.runs * 1;
  const boundaryPts = batting.fours * 2;
  const sixPts = batting.sixes * 3;
  const milestonePts = Math.floor(batting.runs / 25) * 10;
  const srBonus = batting.runs - batting.ballsFaced;
  const duckPenalty = batting.runs === 0 && batting.dismissed ? -10 : 0;
  const battingTotal = runPts + boundaryPts + sixPts + milestonePts + srBonus + duckPenalty;
  return { runPts, boundaryPts, sixPts, milestonePts, srBonus, duckPenalty, battingTotal };
}

function calculateBowling(bowling: any) {
  if (!bowling) {
    return { wicketPts: 0, maidenPts: 0, economyBonus: 0, dotBallPts: 0, wicketHaulBonus: 0, bowlingTotal: 0 };
  }
  const wicketPts = bowling.wickets * 25;
  const maidenPts = bowling.maidens * 15;
  const ballsBowled = bowling.ballsBowled || oversToBalls(bowling.overs);
  const economyBonus = ballsBowled * 2 - bowling.runsConceded;
  const dotBallPts = bowling.dotBalls * 1;
  let wicketHaulBonus = 0;
  if (bowling.wickets >= 7) wicketHaulBonus = 100;
  else if (bowling.wickets >= 5) wicketHaulBonus = 50;
  else if (bowling.wickets >= 3) wicketHaulBonus = 25;
  const bowlingTotal = wicketPts + maidenPts + economyBonus + dotBallPts + wicketHaulBonus;
  return { wicketPts, maidenPts, economyBonus, dotBallPts, wicketHaulBonus, bowlingTotal };
}

function calculateFielding(fielding: any) {
  if (!fielding) {
    return { catchPts: 0, runOutPts: 0, stumpingPts: 0, fieldingTotal: 0 };
  }
  const catchPts = fielding.catches * 15;
  const runOutPts = fielding.runOuts * 10;
  const stumpingPts = fielding.stumpings * 10;
  const fieldingTotal = catchPts + runOutPts + stumpingPts;
  return { catchPts, runOutPts, stumpingPts, fieldingTotal };
}

export function calculatePlayerPoints(playerStat: any, isMotm = false) {
  const batting = calculateBatting(playerStat.batting);
  const bowling = calculateBowling(playerStat.bowling);
  const fielding = calculateFielding(playerStat.fielding);
  const motmPts = isMotm ? 25 : 0;
  const total = batting.battingTotal + bowling.bowlingTotal + fielding.fieldingTotal + motmPts;
  return { ...batting, ...bowling, ...fielding, motmPts, total };
}

export function calculateMatchPoints(scorecardData: any) {
  const motmEspnId = scorecardData.motm?.espnId || "";
  return scorecardData.playerStats.map((playerStat: any) => {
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
      breakdown,
    };
  });
}
