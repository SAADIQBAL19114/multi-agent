const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const { v2: cloudinary } = require('cloudinary');
const multer = require('multer');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const uploadDir = path.resolve(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME
    && process.env.CLOUDINARY_API_KEY
    && process.env.CLOUDINARY_API_SECRET,
);

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  console.warn(
    '[cloudinary] Missing CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET. '
      + 'Video uploads are disabled until these are set.',
  );
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}.webm`);
  },
});

const upload = multer({ storage });

const uploadToCloudinary = (filePath) =>
  new Promise((resolve, reject) => {
    if (!hasCloudinaryConfig) {
      const error = new Error(
        'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      );
      error.code = 'CLOUDINARY_NOT_CONFIGURED';
      reject(error);
      return;
    }

    cloudinary.uploader.upload_large(
      filePath,
      {
        resource_type: 'video',
        folder: 'video-recordings',
        chunk_size: 6000000,
      },
      (error, result) => {
        try {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (err) {
          console.error('Error deleting temp file:', err);
        }

        if (error) reject(error);
        else resolve(result);
      },
    );
  });

module.exports = {
  upload,
  uploadToCloudinary,
};
