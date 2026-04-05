const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { adminAuth } = require('../../middleware/auth');
const User = require('../../models/User');
const Player = require('../../models/Player');
const PlayerMapping = require('../../models/PlayerMapping');
const PlayerPoints = require('../../models/PlayerPoints');
const MatchResult = require('../../models/MatchResult');
const UnresolvedPlayer = require('../../models/UnresolvedPlayer');
const { processMatch } = require('../matchProcessor');

// POST /api/admin/login — no auth required
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    if (!user.isAdmin) {
      return res.status(403).json({ success: false, error: 'Not an admin' });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email, isAdmin: true },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ success: true, data: { token } });
  } catch (err) {
    console.error('Error in admin login:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/unresolved — list unresolved players
router.get('/unresolved', adminAuth, async (req, res) => {
  try {
    const unresolved = await UnresolvedPlayer.find({ resolved: false })
      .populate('matchId', 'team1Code team2Code matchNumber')
      .sort({ createdAt: -1 })
      .lean();

    const data = unresolved.map(u => ({
      _id: u._id,
      espnName: u.espnName,
      cricApiName: u.cricApiName,
      matchId: u.matchId,
      createdAt: u.createdAt
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error('Error fetching unresolved players:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/resolve — resolve an unresolved player
router.post('/resolve', adminAuth, async (req, res) => {
  try {
    const { unresolvedId, playerId } = req.body;
    if (!unresolvedId || !playerId) {
      return res.status(400).json({ success: false, error: 'unresolvedId and playerId required' });
    }

    const unresolvedPlayer = await UnresolvedPlayer.findById(unresolvedId);
    if (!unresolvedPlayer) {
      return res.status(404).json({ success: false, error: 'Unresolved player not found' });
    }

    const player = await Player.findById(playerId);
    if (!player) {
      return res.status(404).json({ success: false, error: 'Player not found' });
    }

    await PlayerMapping.findOneAndUpdate(
      { canonicalName: player.name },
      {
        playerId: player._id,
        canonicalName: player.name,
        espnName: unresolvedPlayer.espnName,
        autoResolved: false
      },
      { upsert: true }
    );

    unresolvedPlayer.resolved = true;
    unresolvedPlayer.resolvedPlayerId = playerId;
    await unresolvedPlayer.save();

    res.json({ success: true, message: 'Resolved' });
  } catch (err) {
    console.error('Error resolving player:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/recalculate/:matchId — reprocess a match
router.post('/recalculate/:matchId', adminAuth, async (req, res) => {
  try {
    const espnMatchId = req.params.matchId;

    const matchResult = await MatchResult.findOne({ espnMatchId });
    if (!matchResult) {
      return res.status(404).json({ success: false, error: 'Match not found' });
    }

    // Delete existing PlayerPoints for this match
    await PlayerPoints.deleteMany({ espnMatchId });

    // Reset match status
    matchResult.status = 'pending';
    await matchResult.save();

    // Reprocess
    const result = await processMatch(espnMatchId);

    res.json({ success: true, message: 'Recalculation started', data: result });
  } catch (err) {
    console.error('Error recalculating match:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/mappings — list all player mappings
router.get('/mappings', adminAuth, async (req, res) => {
  try {
    const mappings = await PlayerMapping.find({})
      .populate('playerId', 'name teamCode')
      .sort({ canonicalName: 1 })
      .lean();

    res.json({ success: true, data: mappings });
  } catch (err) {
    console.error('Error fetching mappings:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
