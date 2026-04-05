const mongoose = require('mongoose');

const PlayerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  role: { type: String, required: true, enum: ['Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'] },
  currentTeam: { type: String, trim: true },
  teamCode: { type: String, trim: true },
  imageUrl: { type: String },
  basePrice: { type: Number, default: 1 }
}, { timestamps: true });

module.exports = mongoose.model('Player', PlayerSchema);
