import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { ReturnItem } from '../src/models/ReturnItem.js';
import { User } from '../src/models/User.js';
import {
  assessReturn,
  createReturn,
  decideReturn,
  transitionReturn,
} from '../src/services/returns.service.js';

export const SEED_RETURN_ITEMS = [
  {
    registration: {
      productId: 'RL-0001',
      productName: 'Headphones',
      category: 'ELECTRONICS',
      originalPrice: 10000,
      returnReason: 'No sound on left side',
      returnDate: '2026-12-05',
    },
    assessment: {
      functionalStatus: 'FAULTY',
      cosmeticGrade: 'B',
      safetyHazard: false,
      missingParts: [],
      missingPartsCost: 0,
      repairCost: 1500,
      notes: 'Left audio driver failed',
    },
    decide: true,
    transitions: [
      { to: 'IN_REPAIR', note: 'Sent to audio repair bench' },
      { to: 'REPAIRED', note: 'Driver replaced and tested' },
      { to: 'SOLD', note: 'Sold as refurbished' },
    ],
  },
  {
    registration: {
      productId: 'RL-0002',
      productName: 'Speaker',
      category: 'ELECTRONICS',
      originalPrice: 10000,
      returnReason: 'Customer changed mind',
      returnDate: '2026-12-06',
    },
    assessment: {
      functionalStatus: 'WORKING',
      cosmeticGrade: 'B',
      safetyHazard: false,
      missingParts: [],
      missingPartsCost: 0,
      notes: 'Tested Bluetooth and battery; light scuff on casing',
    },
    decide: true,
    transitions: [{ to: 'SOLD', note: 'Listed and sold open-box' }],
  },
  {
    registration: {
      productId: 'RL-0003',
      productName: 'Heater',
      category: 'APPLIANCE',
      originalPrice: 25000,
      returnReason: 'Overheating smell during use',
      returnDate: '2026-12-07',
    },
    assessment: {
      functionalStatus: 'FAULTY',
      cosmeticGrade: 'B',
      safetyHazard: true,
      missingParts: [],
      missingPartsCost: 0,
      notes: 'Thermal cutout damaged; unsafe for resale or repair',
    },
    decide: true,
    transitions: [{ to: 'RECYCLED', note: 'Handed to certified e-waste recycler' }],
  },
  {
    registration: {
      productId: 'RL-0004',
      productName: 'Router',
      category: 'ELECTRONICS',
      originalPrice: 2000,
      returnReason: 'Drops Wi-Fi connection',
      returnDate: '2026-12-08',
    },
    assessment: {
      functionalStatus: 'FAULTY',
      cosmeticGrade: 'C',
      safetyHazard: false,
      missingParts: [],
      missingPartsCost: 0,
      repairCost: 1800,
      notes: 'Mainboard RF module failure',
    },
    decide: true,
    transitions: [],
  },
  {
    registration: {
      productId: 'RL-0005',
      productName: 'Jacket',
      category: 'APPAREL',
      originalPrice: 800,
      returnReason: 'Torn lining and broken seam',
      returnDate: '2026-12-09',
    },
    assessment: {
      functionalStatus: 'NOT_REPAIRABLE',
      cosmeticGrade: 'D',
      safetyHazard: false,
      missingParts: [],
      missingPartsCost: 0,
      notes: 'Fabric damaged beyond economical repair',
    },
    decide: true,
    transitions: [{ to: 'DISPOSED', note: 'Disposed per textile policy' }],
  },
  {
    registration: {
      productId: 'RL-0006',
      productName: 'Chair',
      category: 'FURNITURE',
      originalPrice: 12000,
      returnReason: 'Scratched armrests',
      returnDate: '2026-12-10',
    },
    assessment: {
      functionalStatus: 'WORKING',
      cosmeticGrade: 'D',
      safetyHazard: false,
      missingParts: [],
      missingPartsCost: 0,
      repairCost: 1000,
      notes: 'Refinishing armrests and frame',
    },
    decide: true,
    transitions: [{ to: 'IN_REPAIR', note: 'Assigned to upholstery & finish team' }],
  },
  {
    registration: {
      productId: 'RL-0007',
      productName: 'Mixer',
      category: 'APPLIANCE',
      originalPrice: 4000,
      returnReason: 'Wrong colour ordered',
      returnDate: '2026-12-11',
    },
    assessment: {
      functionalStatus: 'WORKING',
      cosmeticGrade: 'A',
      safetyHazard: false,
      missingParts: [],
      missingPartsCost: 0,
      notes: 'Unused in original packaging',
    },
    decide: false,
    transitions: [],
  },
  {
    registration: {
      productId: 'RL-0008',
      productName: 'Monitor',
      category: 'ELECTRONICS',
      originalPrice: 15000,
      returnReason: 'Stand missing from box',
      returnDate: '2026-12-12',
    },
    assessment: {
      functionalStatus: 'WORKING',
      cosmeticGrade: 'A',
      safetyHazard: false,
      missingParts: ['stand'],
      missingPartsCost: 700,
      repairCost: 500,
      notes: 'Panel tested clean; replacement stand fitted',
    },
    decide: true,
    transitions: [
      { to: 'IN_REPAIR', note: 'Ordered and mounted replacement stand' },
      { to: 'REPAIRED', note: 'Stand installed and calibrated' },
    ],
  },
  {
    registration: {
      productId: 'RL-0009',
      productName: 'Desk',
      category: 'FURNITURE',
      originalPrice: 8000,
      returnReason: 'Too large for home office',
      returnDate: '2026-12-13',
    },
    assessment: null,
    decide: false,
    transitions: [],
  },
  {
    registration: {
      productId: 'RL-0010',
      productName: 'Tablet',
      category: 'ELECTRONICS',
      originalPrice: 18000,
      returnReason: 'Customer upgraded model',
      returnDate: '2026-12-14',
    },
    assessment: null,
    decide: false,
    transitions: [],
  },
];

export async function seedReturns(userId) {
  await ReturnItem.deleteMany({});

  const createdItems = [];
  for (const spec of SEED_RETURN_ITEMS) {
    let item = await createReturn(spec.registration, userId);

    if (spec.assessment) {
      item = await assessReturn(item._id.toString(), spec.assessment, userId);
    }

    if (spec.decide) {
      item = await decideReturn(
        item._id.toString(),
        { action: item.recommendation.action },
        userId
      );
    }

    for (const step of spec.transitions) {
      item = await transitionReturn(item._id.toString(), step, userId);
    }

    createdItems.push(item);
  }

  return createdItems;
}

async function resolveDemoUser() {
  if (env.seedUserEmail) {
    const existing = await User.findOne({ email: env.seedUserEmail.toLowerCase() });
    if (existing) {
      return existing;
    }

    if (env.seedUserPassword) {
      const email = env.seedUserEmail.toLowerCase();
      const passwordHash = await bcrypt.hash(env.seedUserPassword, 10);
      return User.create({ name: 'Demo User', email, passwordHash });
    }
  }

  const anyUser = await User.findOne();
  if (anyUser) {
    return anyUser;
  }

  throw new Error(
    'No demo user found. Run "npm run seed:user" first or configure SEED_USER_EMAIL and SEED_USER_PASSWORD.'
  );
}

async function runCli() {
  if (env.nodeEnv === 'production' && !process.argv.includes('--force')) {
    throw new Error(
      'Refusing to clear and seed returns in production without --force.'
    );
  }

  await connectDB(env.mongodbUri);

  try {
    const user = await resolveDemoUser();
    const items = await seedReturns(user._id.toString());
    console.log(`Seeded ${items.length} return items for user ${user.email}`);
  } finally {
    await mongoose.disconnect();
  }
}

const isCliEntry =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliEntry) {
  runCli().catch((error) => {
    console.error(`Failed to seed returns: ${error.message}`);
    process.exit(1);
  });
}
