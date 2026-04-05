const mongoose = require('mongoose');

const UnresolvedPlayerSchema = new mongoose.Schema({
  espnName: { type: String, required: true },
  cricApiName: { type: String },
  matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'MatchResult' },
  resolved: { type: Boolean, default: false },
  resolvedPlayerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' }
}, { timestamps: true });

module.exports = mongoose.model('UnresolvedPlayer', UnresolvedPlayerSchema);
