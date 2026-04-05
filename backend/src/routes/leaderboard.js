const express = require('express');
const router = express.Router();
const MatchResult = require('../../models/MatchResult');
const PlayerPoints = require('../../models/PlayerPoints');
const FantasyTeam = require('../../models/FantasyTeam');
const User = require('../../models/User');

// GET /api/leaderboard
router.get('/', async (req, res) => {
  try {
    const fantasyTeams = await FantasyTeam.find({})
      .populate('ownerId', 'name')
      .lean();

    // Get all player IDs across all fantasy teams
    const allPlayerIds = [];
    for (const ft of fantasyTeams) {
      for (const p of ft.players) {
        if (p.player) allPlayerIds.push(p.player);
      }
    }

    // Season totals per player
    const seasonAgg = await PlayerPoints.aggregate([
      { $match: { playerId: { $in: allPlayerIds } } },
      { $group: { _id: '$playerId', total: { $sum: '$breakdown.total' } } }
    ]);
    const seasonMap = {};
    for (const s of seasonAgg) {
      seasonMap[s._id.toString()] = s.total;
    }

    // Find the most recently completed match
    const lastMatch = await MatchResult.findOne({ status: 'completed' })
      .sort({ matchDate: -1 })
      .select('_id espnMatchId')
      .lean();

    // Last match points per player
    const lastMatchMap = {};
    if (lastMatch) {
      const lastAgg = await PlayerPoints.aggregate([
        { $match: { matchId: lastMatch._id, playerId: { $in: allPlayerIds } } },
        { $group: { _id: '$playerId', total: { $sum: '$breakdown.total' } } }
      ]);
      for (const l of lastAgg) {
        lastMatchMap[l._id.toString()] = l.total;
      }
    }

    // Build leaderboard
    const leaderboard = fantasyTeams.map(ft => {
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
        ownerName: ft.ownerId?.name || '',
        seasonTotal,
        lastMatchPoints,
        playerCount: ft.players.length
      };
    });

    leaderboard.sort((a, b) => b.seasonTotal - a.seasonTotal);

    // Add rank
    const data = leaderboard.map((entry, i) => ({
      rank: i + 1,
      ...entry
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error('Error fetching leaderboard:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
