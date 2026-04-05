require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const path = require('path');
const User = require('../models/User');
const Player = require('../models/Player');
const FantasyTeam = require('../models/FantasyTeam');

async function seedTeams() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const teams = require(path.join(__dirname, '..', 'data', 'teams.json'));
    let count = 0;

    for (const team of teams) {
      const owner = await User.findOne({ name: team.ownerName });
      if (!owner) {
        console.log(`WARNING: Owner not found for team ${team.name}`);
        continue;
      }

      const players = [];
      for (const p of team.players) {
        const player = await Player.findOne({ name: p.playerName });
        if (!player) {
          console.log(`WARNING: Player not found: ${p.playerName}`);
          continue;
        }
        players.push({ player: player._id, boughtAt: p.boughtAt });
      }

      await FantasyTeam.findOneAndUpdate(
        { name: team.name },
        {
          name: team.name,
          jerseyColor: team.jerseyColor,
          walletBalance: team.walletBalance,
          ownerId: owner._id,
          players
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(`Seeded team: ${team.name}`);
      count++;
    }

    console.log(`Done. ${count} teams seeded.`);
  } catch (err) {
    console.error('Error seeding teams:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedTeams();
