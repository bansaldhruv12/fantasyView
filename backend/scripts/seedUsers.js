require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');
const User = require('../models/User');

async function seedUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const users = require(path.join(__dirname, '..', 'data', 'users.json'));
    let created = 0;
    let skipped = 0;

    for (const userData of users) {
      const existing = await User.findOne({ email: userData.email });
      if (existing) {
        console.log(`Skipped (already exists): ${userData.email}`);
        skipped++;
        continue;
      }

      const hashedPassword = await bcrypt.hash(userData.password, 10);
      await User.create({
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        isAdmin: userData.isAdmin || false
      });
      console.log(`Created: ${userData.name} (${userData.email})`);
      created++;
    }

    console.log(`Done. ${created} created, ${skipped} skipped.`);
  } catch (err) {
    console.error('Error seeding users:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedUsers();
