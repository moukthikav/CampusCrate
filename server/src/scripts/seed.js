import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Item from '../models/Item.js';
import { buildSeedItems } from './seedData.js';

async function seed() {
  await connectDB(env.mongoUri);

  const removed = await Item.deleteMany({});
  const items = buildSeedItems();
  await Item.insertMany(items);

  console.log(`Cleared ${removed.deletedCount} existing item(s).`);
  console.log(`Seeded ${items.length} CampusCrate items into ${env.mongoUri}.`);

  await disconnectDB();
}

seed().catch(async (error) => {
  console.error('Seeding failed:', error.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
