const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_sparelink_integration_tests_2026';
// Prevent real Cloudinary network calls when running automated unit/integration tests with dummy buffers
process.env.CLOUDINARY_CLOUD_NAME = '';
process.env.CLOUDINARY_API_KEY = '';
process.env.CLOUDINARY_API_SECRET = '';
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(
  __dirname,
  '../node_modules/.cache/mongodb-memory-server'
);

const { MongoMemoryServer } = require('mongodb-memory-server');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedIndustries } = require('../src/seeds/industries.seed');

let mongod = null;

async function setupTestDatabase() {
  if (!mongod) {
    mongod = await MongoMemoryServer.create();
  }
  const uri = mongod.getUri();
  await connectDB(uri);
  await mongoose.connection.syncIndexes();
  return uri;
}

async function clearTestDatabase() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function seedTestIndustries() {
  return seedIndustries();
}

async function cleanupTestUploads() {
  const uploadsDir = path.resolve(__dirname, '../uploads');
  if (!fs.existsSync(uploadsDir)) return;
  const entries = await fs.promises.readdir(uploadsDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.gitkeep') continue;
    await fs.promises.rm(path.join(uploadsDir, entry.name), { recursive: true, force: true });
  }
}

async function teardownTestDatabase() {
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
    mongod = null;
  }
  await cleanupTestUploads();
}

module.exports = {
  setupTestDatabase,
  clearTestDatabase,
  seedTestIndustries,
  teardownTestDatabase,
};
