import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");

// Load env
const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const [key, ...rest] = line.split("=");
    if (key && rest.length) process.env[key.trim()] = rest.join("=").trim();
  }
}

const MONGO_URI = process.env.MONGO_URI!;

// Inline schemas to avoid model caching issues in scripts
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
}, { timestamps: true });

const PlayerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  role: { type: String, required: true, enum: ["Batsman", "Bowler", "All-Rounder", "Wicket-Keeper"] },
  currentTeam: { type: String, trim: true },
  teamCode: { type: String, trim: true },
  imageUrl: { type: String },
  basePrice: { type: Number, default: 1 },
}, { timestamps: true });

const FantasyTeamSchema = new mongoose.Schema({
  leagueId: { type: mongoose.Schema.Types.ObjectId, ref: "League" },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  jerseyColor: { type: String, default: "#1a9fe0" },
  walletBalance: { type: Number, default: 0 },
  players: [{ player: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true }, boughtAt: { type: Number, default: 1 } }],
}, { timestamps: true });

const PlayerMappingSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },
  canonicalName: { type: String, required: true, trim: true },
  espnName: { type: String, trim: true },
  cricApiName: { type: String, trim: true },
  espnPlayerId: { type: String },
  cricApiPlayerId: { type: String },
  autoResolved: { type: Boolean, default: false },
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model("User", UserSchema);
const Player = mongoose.models.Player || mongoose.model("Player", PlayerSchema);
const FantasyTeam = mongoose.models.FantasyTeam || mongoose.model("FantasyTeam", FantasyTeamSchema);
const PlayerMapping = mongoose.models.PlayerMapping || mongoose.model("PlayerMapping", PlayerMappingSchema);

async function seedUsers() {
  console.log("\n--- Seeding Users ---");
  const users = JSON.parse(fs.readFileSync(path.join(dataDir, "users.json"), "utf-8"));
  let created = 0, skipped = 0;
  for (const userData of users) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) { skipped++; continue; }
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    await User.create({ name: userData.name, email: userData.email, password: hashedPassword, isAdmin: userData.isAdmin || false });
    console.log(`  Created: ${userData.name} (${userData.email})`);
    created++;
  }
  console.log(`Users done: ${created} created, ${skipped} skipped.`);
}

async function seedPlayers() {
  console.log("\n--- Seeding Players ---");
  const players = JSON.parse(fs.readFileSync(path.join(dataDir, "players.json"), "utf-8"));
  let count = 0;
  for (const player of players) {
    await Player.findOneAndUpdate(
      { name: player.name },
      { name: player.name, role: player.role, currentTeam: player.currentTeam, teamCode: player.teamCode, imageUrl: player.imageUrl, basePrice: player.basePrice },
      { upsert: true, returnDocument: "after" },
    );
    count++;
  }
  console.log(`Players done: ${count} seeded.`);
}

async function seedTeams() {
  console.log("\n--- Seeding Teams ---");
  const teams = JSON.parse(fs.readFileSync(path.join(dataDir, "teams.json"), "utf-8"));
  let count = 0;
  for (const team of teams) {
    const owner = await User.findOne({ name: team.ownerName });
    if (!owner) { console.log(`  WARNING: Owner not found for team "${team.name}"`); continue; }
    const players = [];
    for (const p of team.players) {
      const player = await Player.findOne({ name: p.playerName });
      if (!player) { console.log(`  WARNING: Player not found: ${p.playerName}`); continue; }
      players.push({ player: player._id, boughtAt: p.boughtAt });
    }
    await FantasyTeam.findOneAndUpdate(
      { name: team.name },
      { name: team.name, jerseyColor: team.jerseyColor, walletBalance: team.walletBalance, ownerId: owner._id, players },
      { upsert: true, returnDocument: "after" },
    );
    console.log(`  Seeded team: ${team.name}`);
    count++;
  }
  console.log(`Teams done: ${count} seeded.`);
}

async function seedMappings() {
  console.log("\n--- Seeding Player Mappings ---");
  const mappings = JSON.parse(fs.readFileSync(path.join(dataDir, "playerMapping.json"), "utf-8"));
  let seeded = 0, skipped = 0;
  for (const mapping of mappings) {
    const player = await Player.findOne({ name: mapping.canonicalName });
    if (!player) { skipped++; continue; }
    await PlayerMapping.findOneAndUpdate(
      { canonicalName: mapping.canonicalName },
      { playerId: player._id, canonicalName: mapping.canonicalName, espnName: mapping.espnName, cricApiName: mapping.cricApiName },
      { upsert: true, returnDocument: "after" },
    );
    seeded++;
  }
  console.log(`Mappings done: ${seeded} seeded, ${skipped} skipped.`);
}

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");
    await seedUsers();
    await seedPlayers();
    await seedTeams();
    await seedMappings();
    console.log("\nAll seeding complete!");
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

seed();
