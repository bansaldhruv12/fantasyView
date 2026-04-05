require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const path = require('path');
const Player = require('../models/Player');
const PlayerMapping = require('../models/PlayerMapping');

async function seedMappings() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const mappings = require(path.join(__dirname, '..', 'data', 'playerMapping.json'));
    let seeded = 0;
    let skipped = 0;

    for (const mapping of mappings) {
      const player = await Player.findOne({ name: mapping.canonicalName });
      if (!player) {
        console.log(`WARNING: Player not found for mapping: ${mapping.canonicalName}`);
        skipped++;
        continue;
      }

      await PlayerMapping.findOneAndUpdate(
        { canonicalName: mapping.canonicalName },
        {
          playerId: player._id,
          canonicalName: mapping.canonicalName,
          espnName: mapping.espnName,
          cricApiName: mapping.cricApiName
        },
        { upsert: true, new: true }
      );
      console.log(`Mapped: ${mapping.canonicalName} → ESPN: ${mapping.espnName}`);
      seeded++;
    }

    console.log(`Done. ${seeded} mappings seeded, ${skipped} skipped.`);
  } catch (err) {
    console.error('Error seeding mappings:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedMappings();
