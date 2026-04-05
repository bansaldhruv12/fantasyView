import mongoose from "mongoose";

const PlayerPointsSchema = new mongoose.Schema(
  {
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: "MatchResult", required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },
    espnMatchId: { type: String },
    batting: {
      runs: { type: Number, default: 0 },
      ballsFaced: { type: Number, default: 0 },
      fours: { type: Number, default: 0 },
      sixes: { type: Number, default: 0 },
      strikeRate: { type: Number, default: 0 },
      dismissed: { type: Boolean, default: false },
      dnb: { type: Boolean, default: false },
    },
    bowling: {
      wickets: { type: Number, default: 0 },
      overs: { type: Number, default: 0 },
      runsConceded: { type: Number, default: 0 },
      maidens: { type: Number, default: 0 },
      dotBalls: { type: Number, default: 0 },
      ballsBowled: { type: Number, default: 0 },
    },
    fielding: {
      catches: { type: Number, default: 0 },
      runOuts: { type: Number, default: 0 },
      stumpings: { type: Number, default: 0 },
      isSubFielder: { type: Boolean, default: false },
    },
    bonus: {
      motm: { type: Boolean, default: false },
    },
    breakdown: {
      runPts: { type: Number, default: 0 },
      boundaryPts: { type: Number, default: 0 },
      sixPts: { type: Number, default: 0 },
      milestonePts: { type: Number, default: 0 },
      srBonus: { type: Number, default: 0 },
      duckPenalty: { type: Number, default: 0 },
      battingTotal: { type: Number, default: 0 },
      wicketPts: { type: Number, default: 0 },
      maidenPts: { type: Number, default: 0 },
      economyBonus: { type: Number, default: 0 },
      dotBallPts: { type: Number, default: 0 },
      wicketHaulBonus: { type: Number, default: 0 },
      bowlingTotal: { type: Number, default: 0 },
      catchPts: { type: Number, default: 0 },
      runOutPts: { type: Number, default: 0 },
      stumpingPts: { type: Number, default: 0 },
      fieldingTotal: { type: Number, default: 0 },
      motmPts: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

PlayerPointsSchema.index({ matchId: 1, playerId: 1 }, { unique: true });

export default mongoose.models.PlayerPoints || mongoose.model("PlayerPoints", PlayerPointsSchema);
