const express = require('express');
const router = express.Router();
const MatchResult = require('../../models/MatchResult');
const PlayerPoints = require('../../models/PlayerPoints');
const Player = require('../../models/Player');
const FantasyTeam = require('../../models/FantasyTeam');
const User = require('../../models/User');

// GET /api/matches — list all completed matches
router.get('/', async (req, res) => {
  try {
    const matches = await MatchResult.find({ status: 'completed' })
      .sort({ matchNumber: 1 })
      .select('espnMatchId matchNumber team1 team2 team1Code team2Code venue matchDate result motmPlayerName status')
      .lean();

    // Attach playerPointsCount per match
    const matchIds = matches.map(m => m._id);
    const counts = await PlayerPoints.aggregate([
      { $match: { matchId: { $in: matchIds } } },
      { $group: { _id: '$matchId', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    for (const c of counts) {
      countMap[c._id.toString()] = c.count;
    }

    const data = matches.map(m => ({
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
      playerPointsCount: countMap[m._id.toString()] || 0
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error('Error fetching matches:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/matches/:espnMatchId — full match detail
router.get('/:espnMatchId', async (req, res) => {
  try {
    const match = await MatchResult.findOne({ espnMatchId: req.params.espnMatchId }).lean();
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' });
    }

    // Get all PlayerPoints for this match
    const allPoints = await PlayerPoints.find({ matchId: match._id })
      .populate('playerId', 'name role currentTeam teamCode imageUrl')
      .lean();

    // Build scorecardData: group by IPL team
    const teamMap = {};
    for (const pp of allPoints) {
      if (!pp.playerId) continue;
      const teamCode = pp.playerId.teamCode || 'UNK';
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
        bonus: pp.bonus
      });
    }
    // Sort players within each team by total descending
    for (const code of Object.keys(teamMap)) {
      teamMap[code].sort((a, b) => (b.breakdown?.total || 0) - (a.breakdown?.total || 0));
    }
    const scorecardData = Object.entries(teamMap).map(([teamCode, players]) => ({
      teamCode,
      players
    }));

    // Build fantasyTeamsData
    const fantasyTeams = await FantasyTeam.find({})
      .populate('ownerId', 'name')
      .lean();

    // Map playerId to breakdown.total for this match
    const pointsMap = {};
    for (const pp of allPoints) {
      if (pp.playerId?._id) {
        pointsMap[pp.playerId._id.toString()] = pp.breakdown?.total || 0;
      }
    }

    // Calculate season totals per fantasy team
    const allTeamPlayerIds = [];
    for (const ft of fantasyTeams) {
      for (const p of ft.players) {
        if (p.player) allTeamPlayerIds.push(p.player);
      }
    }
    const seasonTotals = await PlayerPoints.aggregate([
      { $match: { playerId: { $in: allTeamPlayerIds } } },
      { $group: { _id: '$playerId', total: { $sum: '$breakdown.total' } } }
    ]);
    const seasonMap = {};
    for (const s of seasonTotals) {
      seasonMap[s._id.toString()] = s.total;
    }

    const fantasyTeamsData = fantasyTeams.map(ft => {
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
        ownerName: ft.ownerId?.name || '',
        matchPoints,
        seasonTotal
      };
    });
    fantasyTeamsData.sort((a, b) => b.matchPoints - a.matchPoints);

    // Parse scores from rawData (format: "204/8 (20 ov, target 211)" or "210/6")
    function parseScore(scoreStr) {
      if (!scoreStr) return { score: '', overs: '' };
      const scoreMatch = scoreStr.match(/^(\d+(?:\/\d+)?)/);
      const oversMatch = scoreStr.match(/(\d+(?:\.\d+)?)\s*ov/);
      return {
        score: scoreMatch ? scoreMatch[1] : scoreStr,
        overs: oversMatch ? oversMatch[1] : (scoreMatch ? '20' : '')
      };
    }
    const t1 = parseScore(match.rawData?.team1Score);
    const t2 = parseScore(match.rawData?.team2Score);
    match.team1Score = t1.score;
    match.team2Score = t2.score;
    match.team1Overs = t1.overs;
    match.team2Overs = t2.overs;

    res.json({
      success: true,
      data: {
        match,
        scorecardData,
        fantasyTeamsData
      }
    });
  } catch (err) {
    console.error('Error fetching match detail:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
