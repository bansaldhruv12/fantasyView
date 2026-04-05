require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

const User = require('../models/User');
const Player = require('../models/Player');
const FantasyTeam = require('../models/FantasyTeam');
const PlayerMapping = require('../models/PlayerMapping');

const dataDir = path.join(__dirname, '..', 'data');

async function seedUsers() {
  console.log('\n--- Seeding Users ---');
  const users = require(path.join(dataDir, 'users.json'));
  let created = 0, skipped = 0;

  for (const userData of users) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) {
      console.log(`  Skipped (exists): ${userData.email}`);
      skipped++;
      continue;
    }
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    await User.create({
      name: userData.name,
      email: userData.email,
      password: hashedPassword,
      isAdmin: userData.isAdmin || false,
    });
    console.log(`  Created: ${userData.name} (${userData.email})`);
    created++;
  }
  console.log(`Users done: ${created} created, ${skipped} skipped.`);
}

async function seedPlayers() {
  console.log('\n--- Seeding Players ---');
  const players = require(path.join(dataDir, 'players.json'));
  let count = 0;

  for (const player of players) {
    await Player.findOneAndUpdate(
      { name: player.name },
      { name: player.name, role: player.role, currentTeam: player.currentTeam, teamCode: player.teamCode, imageUrl: player.imageUrl, basePrice: player.basePrice },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    count++;
  }
  console.log(`Players done: ${count} seeded.`);
}

async function seedTeams() {
  console.log('\n--- Seeding Teams ---');
  const teams = require(path.join(dataDir, 'teams.json'));
  let count = 0;

  for (const team of teams) {
    const owner = await User.findOne({ name: team.ownerName });
    if (!owner) {
      console.log(`  WARNING: Owner not found for team "${team.name}", skipping.`);
      continue;
    }

    const players = [];
    for (const p of team.players) {
      const player = await Player.findOne({ name: p.playerName });
      if (!player) {
        console.log(`  WARNING: Player not found: ${p.playerName}`);
        continue;
      }
      players.push({ player: player._id, boughtAt: p.boughtAt });
    }

    await FantasyTeam.findOneAndUpdate(
      { name: team.name },
      { name: team.name, jerseyColor: team.jerseyColor, walletBalance: team.walletBalance, ownerId: owner._id, players },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    console.log(`  Seeded team: ${team.name}`);
    count++;
  }
  console.log(`Teams done: ${count} seeded.`);
}

async function seedMappings() {
  console.log('\n--- Seeding Player Mappings ---');
  const mappings = require(path.join(dataDir, 'playerMapping.json'));
  let seeded = 0, skipped = 0;

  for (const mapping of mappings) {
    const player = await Player.findOne({ name: mapping.canonicalName });
    if (!player) {
      console.log(`  WARNING: Player not found: ${mapping.canonicalName}`);
      skipped++;
      continue;
    }

    await PlayerMapping.findOneAndUpdate(
      { canonicalName: mapping.canonicalName },
      { playerId: player._id, canonicalName: mapping.canonicalName, espnName: mapping.espnName, cricApiName: mapping.cricApiName },
      { upsert: true, new: true },
    );
    seeded++;
  }
  console.log(`Mappings done: ${seeded} seeded, ${skipped} skipped.`);
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    await seedUsers();
    await seedPlayers();
    await seedTeams();
    await seedMappings();

    console.log('\nAll seeding complete!');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seed();
