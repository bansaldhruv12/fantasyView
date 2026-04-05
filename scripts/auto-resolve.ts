/**
 * Auto-resolve unresolved players by fuzzy matching ESPN names to DB player names.
 * Run after seeding / on every deployment to fix name mismatches.
 *
 * Strategies:
 *  1. Reversed name: "Vijaykumar Vyshak" -> "Vyshak Vijaykumar"
 *  2. Last name match: "M Shahrukh Khan" -> "Shahrukh Khan"
 *  3. First + Last initial match: "Digvesh Rathi" -> "Digvesh Singh" (same first name)
 *  4. Substring match: ESPN name contains DB name or vice versa
 *
 * When a match is found, creates a PlayerMapping and marks the unresolved entry as resolved.
 * Then reprocesses any affected matches that had unresolved players.
 */

import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load env
const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const [key, ...rest] = line.split("=");
    if (key?.trim() && rest.length) process.env[key.trim()] = rest.join("=").trim();
  }
}

// Inline schemas (same as seed.ts — avoids model caching issues in standalone scripts)
const PlayerSchema = new mongoose.Schema({ name: String, role: String, currentTeam: String, teamCode: String }, { timestamps: true });
const PlayerMappingSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player" },
  canonicalName: String, espnName: String, cricApiName: String, autoResolved: { type: Boolean, default: false },
}, { timestamps: true });
const UnresolvedPlayerSchema = new mongoose.Schema({
  espnName: String, matchId: { type: mongoose.Schema.Types.ObjectId, ref: "MatchResult" },
  resolved: { type: Boolean, default: false }, resolvedPlayerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player" },
}, { timestamps: true });
const MatchResultSchema = new mongoose.Schema({ espnMatchId: String, status: String, matchNumber: Number }, { timestamps: true });
const PlayerPointsSchema = new mongoose.Schema({ matchId: mongoose.Schema.Types.ObjectId, playerId: mongoose.Schema.Types.ObjectId }, { timestamps: true });

const Player = mongoose.models.Player || mongoose.model("Player", PlayerSchema);
const PlayerMapping = mongoose.models.PlayerMapping || mongoose.model("PlayerMapping", PlayerMappingSchema);
const UnresolvedPlayer = mongoose.models.UnresolvedPlayer || mongoose.model("UnresolvedPlayer", UnresolvedPlayerSchema);
const MatchResult = mongoose.models.MatchResult || mongoose.model("MatchResult", MatchResultSchema);

function normalize(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, "").trim();
}

function lastName(name: string): string {
  const parts = normalize(name).split(/\s+/);
  return parts[parts.length - 1];
}

function firstName(name: string): string {
  return normalize(name).split(/\s+/)[0];
}

function reverseName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
  return name;
}

async function autoResolve() {
  await mongoose.connect(process.env.MONGO_URI!);
  console.log("Connected to MongoDB");

  const unresolved = await UnresolvedPlayer.find({ resolved: false }).lean();
  if (unresolved.length === 0) {
    console.log("No unresolved players. All good!");
    await mongoose.disconnect();
    return;
  }

  console.log(`\nFound ${unresolved.length} unresolved players. Attempting auto-resolve...\n`);

  const allPlayers = await Player.find({}).lean() as any[];
  const playersByLastName = new Map<string, any[]>();
  const playersByFirstName = new Map<string, any[]>();

  for (const p of allPlayers) {
    const ln = lastName(p.name);
    const fn = firstName(p.name);
    if (!playersByLastName.has(ln)) playersByLastName.set(ln, []);
    playersByLastName.get(ln)!.push(p);
    if (!playersByFirstName.has(fn)) playersByFirstName.set(fn, []);
    playersByFirstName.get(fn)!.push(p);
  }

  let resolved = 0;
  let failed = 0;
  const affectedMatchIds = new Set<string>();

  for (const u of unresolved as any[]) {
    const espnName = u.espnName;
    let match: any = null;
    let strategy = "";

    // Strategy 1: Reversed name
    const reversed = reverseName(espnName);
    match = allPlayers.find((p) => normalize(p.name) === normalize(reversed));
    if (match) strategy = "reversed";

    // Strategy 2: Last name exact match (if unique)
    if (!match) {
      const ln = lastName(espnName);
      const candidates = playersByLastName.get(ln) || [];
      if (candidates.length === 1) {
        match = candidates[0];
        strategy = "unique-last-name";
      }
    }

    // Strategy 3: First name match with similar last name
    if (!match) {
      const fn = firstName(espnName);
      const candidates = playersByFirstName.get(fn) || [];
      if (candidates.length === 1) {
        match = candidates[0];
        strategy = "unique-first-name";
      }
    }

    // Strategy 4: ESPN name ends with DB name or DB name ends with ESPN name
    if (!match) {
      const espnNorm = normalize(espnName);
      match = allPlayers.find((p) => {
        const dbNorm = normalize(p.name);
        return espnNorm.endsWith(dbNorm) || dbNorm.endsWith(espnNorm) || espnNorm.includes(dbNorm) || dbNorm.includes(espnNorm);
      });
      if (match) strategy = "substring";
    }

    if (match) {
      // Create mapping
      await PlayerMapping.findOneAndUpdate(
        { espnName },
        { playerId: match._id, canonicalName: match.name, espnName, autoResolved: true },
        { upsert: true, returnDocument: "after" },
      );

      // Mark as resolved
      await UnresolvedPlayer.updateOne(
        { _id: u._id },
        { resolved: true, resolvedPlayerId: match._id },
      );

      console.log(`  ✓ "${espnName}" -> "${match.name}" (${strategy})`);
      resolved++;

      if (u.matchId) affectedMatchIds.add(u.matchId.toString());
    } else {
      console.log(`  ✗ "${espnName}" -> no match found`);
      failed++;
    }
  }

  console.log(`\nAuto-resolve complete: ${resolved} resolved, ${failed} remaining`);

  // Reprocess affected matches
  if (affectedMatchIds.size > 0) {
    console.log(`\nResetting ${affectedMatchIds.size} affected matches for reprocessing...`);
    for (const matchId of affectedMatchIds) {
      const mr = await MatchResult.findById(matchId);
      if (mr && mr.status === "completed") {
        mr.status = "pending";
        await mr.save();
        console.log(`  Reset match M${mr.matchNumber || "?"} to pending`);
      }
    }
    console.log("Matches will be reprocessed on next scheduler run.");
  }

  await mongoose.disconnect();
  console.log("Done.");
}

autoResolve().catch((err) => {
  console.error("Auto-resolve failed:", err);
  process.exit(1);
});
