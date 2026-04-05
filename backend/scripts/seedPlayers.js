require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const path = require('path');
const Player = require('../models/Player');

async function seedPlayers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const players = require(path.join(__dirname, '..', 'data', 'players.json'));
    let count = 0;

    for (const player of players) {
      console.log(`Seeding: ${player.name}`);
      const { _id, __v, ...playerData } = player;
      await Player.findOneAndUpdate(
        { name: playerData.name },
        playerData,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      count++;
    }

    console.log(`Done. ${count} players seeded.`);
  } catch (err) {
    console.error('Error seeding players:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedPlayers();
