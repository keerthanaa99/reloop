import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';

async function seedUser() {
  if (!env.seedUserEmail || !env.seedUserPassword) {
    throw new Error(
      'Missing SEED_USER_EMAIL or SEED_USER_PASSWORD in environment configuration.'
    );
  }

  await connectDB(env.mongodbUri);

  try {
    const email = env.seedUserEmail.toLowerCase();
    const passwordHash = await bcrypt.hash(env.seedUserPassword, 10);

    const user = await User.findOneAndUpdate(
      { email },
      { name: 'Demo User', email, passwordHash },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    );

    console.log(`Seeded demo user: ${user.email}`);
  } finally {
    await mongoose.disconnect();
  }
}

seedUser().catch((error) => {
  console.error(`Failed to seed demo user: ${error.message}`);
  process.exit(1);
});
