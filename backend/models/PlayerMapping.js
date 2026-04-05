const mongoose = require('mongoose');

const PlayerMappingSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
  canonicalName: { type: String, required: true, trim: true },
  espnName: { type: String, trim: true },
  cricApiName: { type: String, trim: true },
  espnPlayerId: { type: String },
  cricApiPlayerId: { type: String },
  autoResolved: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('PlayerMapping', PlayerMappingSchema);
