const express = require('express');
const router = express.Router();
const Player = require('../../models/Player');
const PlayerPoints = require('../../models/PlayerPoints');
const MatchResult = require('../../models/MatchResult');

// GET /api/players — all players with season totals
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.teamCode) filter.teamCode = req.query.teamCode;
    if (req.query.role) filter.role = req.query.role;

    const players = await Player.find(filter)
      .select('name role currentTeam teamCode imageUrl')
      .lean();

    // Get season totals for all players in one query
    const playerIds = players.map(p => p._id);
    const totals = await PlayerPoints.aggregate([
      { $match: { playerId: { $in: playerIds } } },
      { $group: { _id: '$playerId', seasonTotal: { $sum: '$breakdown.total' } } }
    ]);
    const totalMap = {};
    for (const t of totals) {
      totalMap[t._id.toString()] = t.seasonTotal;
    }

    const data = players.map(p => ({
      _id: p._id,
      name: p.name,
      role: p.role,
      currentTeam: p.currentTeam,
      teamCode: p.teamCode,
      imageUrl: p.imageUrl,
      seasonTotal: totalMap[p._id.toString()] || 0
    }));

    data.sort((a, b) => b.seasonTotal - a.seasonTotal);

    res.json({ success: true, data });
  } catch (err) {
    console.error('Error fetching players:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/players/:id — single player with per-match breakdown
router.get('/:id', async (req, res) => {
  try {
    const player = await Player.findById(req.params.id).lean();
    if (!player) {
      return res.status(404).json({ success: false, error: 'Player not found' });
    }

    // Get all PlayerPoints for this player
    const points = await PlayerPoints.find({ playerId: player._id })
      .populate('matchId', 'espnMatchId matchNumber team1 team2 matchDate')
      .lean();

    const perMatchPoints = points
      .filter(pp => pp.matchId)
      .map(pp => ({
        espnMatchId: pp.matchId.espnMatchId,
        matchNumber: pp.matchId.matchNumber,
        team1: pp.matchId.team1,
        team2: pp.matchId.team2,
        matchDate: pp.matchId.matchDate,
        points: pp.breakdown?.total || 0,
        breakdown: pp.breakdown
      }))
      .sort((a, b) => (a.matchNumber || 0) - (b.matchNumber || 0));

    const seasonTotal = perMatchPoints.reduce((sum, p) => sum + p.points, 0);

    res.json({
      success: true,
      data: {
        ...player,
        perMatchPoints,
        seasonTotal
      }
    });
  } catch (err) {
    console.error('Error fetching player detail:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
