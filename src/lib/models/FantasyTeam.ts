import mongoose from "mongoose";

const FantasyTeamSchema = new mongoose.Schema(
  {
    leagueId: { type: mongoose.Schema.Types.ObjectId, ref: "League" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    jerseyColor: { type: String, default: "#1a9fe0" },
    walletBalance: { type: Number, default: 0 },
    players: [
      {
        player: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },
        boughtAt: { type: Number, default: 1 },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.FantasyTeam || mongoose.model("FantasyTeam", FantasyTeamSchema);
