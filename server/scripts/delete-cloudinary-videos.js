/**
 * Delete all videos in the video-recordings/ folder from Cloudinary.
 * Run from server folder: node scripts/delete-cloudinary-videos.js
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { v2: cloudinary } = require('cloudinary');

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('Missing Cloudinary credentials in server/.env');
  console.error('Copy server/.env.example to server/.env and fill in all 3 values.');
  process.exit(1);
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

const run = async () => {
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
      console.log('Deleted:', resource.public_id);
      total += 1;
    }

    nextCursor = response.next_cursor;
  } while (nextCursor);

  console.log(`Done. Deleted ${total} video(s) from cloud "${CLOUDINARY_CLOUD_NAME}".`);
};

run().catch((error) => {
  console.error('Delete failed:', error.message || error);
  process.exit(1);
});
