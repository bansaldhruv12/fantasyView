require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const axios = require('axios');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const Player = require('../models/Player');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const PLAYERS_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images', 'players');
const TEAMS_DIR = path.join(__dirname, '..', '..', 'frontend', 'public', 'images', 'teams');
const TEAM_CODES = ['CSK', 'MI', 'RCB', 'KKR', 'SRH', 'DC', 'RR', 'PBKS', 'GT', 'LSG'];

const SIZES = [
  { suffix: 'sm', width: 64, height: 64 },
  { suffix: 'md', width: 128, height: 128 },
  { suffix: 'lg', width: 192, height: 192 }
];

async function downloadImages() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Create output directories
    fs.mkdirSync(PLAYERS_DIR, { recursive: true });
    fs.mkdirSync(TEAMS_DIR, { recursive: true });

    // --- Player images ---
    const existingPlayerFiles = fs.readdirSync(PLAYERS_DIR);
    const skipPlayers = existingPlayerFiles.length > 0;

    const players = await Player.find({}, '_id name imageUrl').lean();
    let playerSuccess = 0;
    let playerFailed = 0;

    if (skipPlayers) {
      console.log(`Skipping player images (${existingPlayerFiles.length} files already exist)`);
      playerSuccess = players.length;
    }

    for (const player of (skipPlayers ? [] : players)) {
      const id = player._id.toString();

      // Check if all 3 sizes already exist
      const allExist = SIZES.every(s =>
        fs.existsSync(path.join(PLAYERS_DIR, `${id}-${s.suffix}.webp`))
      );
      if (allExist) {
        playerSuccess++;
        continue;
      }

      try {
        const url = player.imageUrl || `https://scores.iplt20.com/ipl/playerimages/${encodeURI(player.name)}.png`;
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          timeout: 15000,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });

        const buffer = Buffer.from(response.data);

        for (const size of SIZES) {
          await sharp(buffer)
            .resize(size.width, size.height, { fit: 'cover' })
            .webp({ quality: 80 })
            .toFile(path.join(PLAYERS_DIR, `${id}-${size.suffix}.webp`));
        }

        console.log(`✓ ${player.name}`);
        playerSuccess++;
      } catch (err) {
        const msg = err.response?.status ? `HTTP ${err.response.status}` : err.message;
        console.log(`✗ ${player.name}: ${msg}`);
        playerFailed++;
      }

      await delay(100);
    }

    // --- Team logos ---
    console.log(`\nProcessing ${TEAM_CODES.length} team logos...`);

    let teamSuccess = 0;
    let teamFailed = 0;

    for (const code of TEAM_CODES) {
      const outPath = path.join(TEAMS_DIR, `${code}.webp`);

      if (fs.existsSync(outPath)) {
        teamSuccess++;
        continue;
      }

      try {
        const url = `https://scores.iplt20.com/ipl/teamlogos/${code}.png`;
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          timeout: 15000,
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });

        const buffer = Buffer.from(response.data);
        await sharp(buffer)
          .resize(200, 200, { fit: 'cover' })
          .webp({ quality: 80 })
          .toFile(outPath);

        console.log(`✓ ${code} logo`);
        teamSuccess++;
      } catch (err) {
        const msg = err.response?.status ? `HTTP ${err.response.status}` : err.message;
        console.log(`✗ ${code} logo: ${msg}`);
        teamFailed++;
      }

      await delay(100);
    }

    console.log(`\nPlayers: ${playerSuccess} succeeded, ${playerFailed} failed`);
    console.log(`Teams: ${teamSuccess} succeeded, ${teamFailed} failed`);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

downloadImages();
