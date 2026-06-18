/**
 * Delete all user videos everywhere:
 * - MongoDB Job records (communication manager)
 * - MongoDB Video records
 * - Cloudinary video-recordings/ folder
 * - Local server/uploads/*.webm files
 *
 * Run from server folder: npm run clear:all-videos
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { v2: cloudinary } = require('cloudinary');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const MONGO_URI = 'mongodb://ppm:A761_h827-ah5@141.24.208.32:27027/ppm?authSource=admin';

const { Job } = require('../communication/models/Job');
const Video = require('../video/models/Video');

const uploadDir = path.resolve(__dirname, '..', 'uploads');

const deleteCloudinaryVideos = async () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.log('[cloudinary] Skipped — credentials not configured');
    return 0;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  let nextCursor = null;
  let total = 0;

  do {
    const response = await cloudinary.api.resources({
      type: 'upload',
      resource_type: 'video',
      prefix: 'video-recordings/',
      max_results: 100,
      next_cursor: nextCursor,
    });

    for (const resource of response.resources) {
      await cloudinary.uploader.destroy(resource.public_id, { resource_type: 'video' });
      console.log('[cloudinary] Deleted:', resource.public_id);
      total += 1;
    }

    nextCursor = response.next_cursor;
  } while (nextCursor);

  return total;
};

const deleteLocalUploads = () => {
  if (!fs.existsSync(uploadDir)) return 0;

  let total = 0;
  for (const entry of fs.readdirSync(uploadDir)) {
    if (entry === '.gitkeep') continue;
    const filePath = path.join(uploadDir, entry);
    if (!fs.statSync(filePath).isFile()) continue;
    fs.unlinkSync(filePath);
    console.log('[local] Deleted:', entry);
    total += 1;
  }
  return total;
};

const run = async () => {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('Connected.\n');

  const jobResult = await Job.deleteMany({});
  console.log(`[mongodb] Deleted ${jobResult.deletedCount} job record(s)`);

  const videoResult = await Video.deleteMany({});
  console.log(`[mongodb] Deleted ${videoResult.deletedCount} video record(s)\n`);

  const cloudinaryCount = await deleteCloudinaryVideos();
  console.log(`\n[cloudinary] Deleted ${cloudinaryCount} video(s)`);

  const localCount = deleteLocalUploads();
  console.log(`[local] Deleted ${localCount} file(s) from uploads/\n`);

  console.log('Done. All user videos cleared.');
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Clear failed:', error.message || error);
  try {
    await mongoose.disconnect();
  } catch (_error) {
    // ignore
  }
  process.exit(1);
});
