const express = require('express');
const router = express.Router();
const FantasyTeam = require('../../models/FantasyTeam');
const User = require('../../models/User');
const Player = require('../../models/Player');
const PlayerPoints = require('../../models/PlayerPoints');
const MatchResult = require('../../models/MatchResult');

// GET /api/teams — all fantasy teams with season totals
router.get('/', async (req, res) => {
  try {
    const teams = await FantasyTeam.find({})
      .populate('ownerId', 'name')
      .lean();

    // Collect all player IDs across all teams
    const allPlayerIds = [];
    for (const t of teams) {
      for (const p of t.players) {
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

    // Find most recent completed match
    const lastMatch = await MatchResult.findOne({ status: 'completed' })
      .sort({ matchNumber: -1 })
      .select('_id')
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

    const data = teams.map(t => {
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
        ownerName: t.ownerId?.name || '',
        seasonTotal,
        lastMatchPoints,
        playerCount: t.players.length
      };
    });

    data.sort((a, b) => b.seasonTotal - a.seasonTotal);

    res.json({ success: true, data });
  } catch (err) {
    console.error('Error fetching teams:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/teams/:id — single fantasy team with full detail
router.get('/:id', async (req, res) => {
  try {
    const team = await FantasyTeam.findById(req.params.id)
      .populate('ownerId', 'name')
      .lean();

    if (!team) {
      return res.status(404).json({ success: false, error: 'Team not found' });
    }

    const playerIds = team.players.map(p => p.player).filter(Boolean);

    // Get all player details
    const playerDocs = await Player.find({ _id: { $in: playerIds } })
      .select('name role currentTeam teamCode imageUrl')
      .lean();
    const playerDocMap = {};
    for (const pd of playerDocs) {
      playerDocMap[pd._id.toString()] = pd;
    }

    // Get all PlayerPoints for these players
    const allPoints = await PlayerPoints.find({ playerId: { $in: playerIds } })
      .populate('matchId', 'espnMatchId matchNumber team1 team2 matchDate')
      .lean();

    // Group points by playerId
    const pointsByPlayer = {};
    for (const pp of allPoints) {
      const pid = pp.playerId.toString();
      if (!pointsByPlayer[pid]) pointsByPlayer[pid] = [];
      pointsByPlayer[pid].push(pp);
    }

    // Find most recent completed match
    const lastMatch = await MatchResult.findOne({ status: 'completed' })
      .sort({ matchNumber: -1 })
      .select('_id')
      .lean();

    // Build players array
    let seasonTotal = 0;
    let lastMatchPoints = 0;

    const players = team.players.map(tp => {
      const pid = tp.player?.toString();
      const playerDoc = pid ? playerDocMap[pid] : null;
      const playerPoints = pid ? (pointsByPlayer[pid] || []) : [];

      const perMatchPoints = playerPoints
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

      const playerSeasonTotal = perMatchPoints.reduce((sum, p) => sum + p.points, 0);
      seasonTotal += playerSeasonTotal;

      // Last match points for this player
      const lastMatchPp = lastMatch
        ? playerPoints.find(pp => pp.matchId?._id?.toString() === lastMatch._id.toString())
        : null;
      const playerLastMatch = lastMatchPp?.breakdown?.total || 0;
      lastMatchPoints += playerLastMatch;

      return {
        playerId: tp.player,
        name: playerDoc?.name || '',
        role: playerDoc?.role || '',
        currentTeam: playerDoc?.currentTeam || '',
        teamCode: playerDoc?.teamCode || '',
        imageUrl: playerDoc?.imageUrl || '',
        boughtAt: tp.boughtAt,
        seasonTotal: playerSeasonTotal,
        perMatchPoints
      };
    });

    players.sort((a, b) => b.seasonTotal - a.seasonTotal);

    res.json({
      success: true,
      data: {
        teamId: team._id,
        teamName: team.name,
        jerseyColor: team.jerseyColor,
        ownerName: team.ownerId?.name || '',
        walletBalance: team.walletBalance,
        players,
        seasonTotal,
        lastMatchPoints
      }
    });
  } catch (err) {
    console.error('Error fetching team detail:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
