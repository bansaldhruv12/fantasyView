import mongoose from "mongoose";

const MatchResultSchema = new mongoose.Schema(
  {
    espnMatchId: { type: String, required: true, unique: true },
    seriesId: { type: String, default: "8048" },
    matchNumber: { type: Number },
    team1: { type: String },
    team2: { type: String },
    team1Code: { type: String },
    team2Code: { type: String },
    venue: { type: String },
    matchDate: { type: Date },
    result: { type: String },
    motmPlayerName: { type: String },
    motmPlayerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player" },
    status: { type: String, enum: ["pending", "processing", "completed", "failed"], default: "pending" },
    rawData: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

export default mongoose.models.MatchResult || mongoose.model("MatchResult", MatchResultSchema);
