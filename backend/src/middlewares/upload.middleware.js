const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DOCUMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

if (env.isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

function createMulterInstance(allowedMimeTypes = IMAGE_MIME_TYPES) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_FILE_SIZE_BYTES,
    },
    fileFilter(_req, file, cb) {
      if (!allowedMimeTypes.has(file.mimetype)) {
        return cb(
          new AppError(
            `Unsupported file type: ${file.mimetype}. Allowed types: ${Array.from(allowedMimeTypes).join(', ')}`,
            400,
            'INVALID_FILE_TYPE'
          )
        );
      }
      return cb(null, true);
    },
  });
}

function uploadBufferToCloudinary(buffer, folder, originalName, mimetype) {
  return new Promise((resolve, reject) => {
    const resourceType = mimetype === 'application/pdf' ? 'raw' : 'image';
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `sparelink/${folder}`,
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
        filename_override: originalName,
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(`Cloudinary upload failed: ${error.message}`, 502, 'UPLOAD_FAILED')
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          storage: 'cloudinary',
        });
      }
    );

    stream.end(buffer);
  });
}

async function saveBufferLocally(buffer, folder, originalName) {
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
  const targetDir = path.join(UPLOADS_ROOT, safeFolder);
  await fs.promises.mkdir(targetDir, { recursive: true });

  const ext = path.extname(originalName || '').toLowerCase() || '.bin';
  const baseName = path
    .basename(originalName || 'file', ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const uniqueSuffix = crypto.randomBytes(6).toString('hex');
  const filename = `${Date.now()}-${uniqueSuffix}-${baseName}${ext}`;
  const fullPath = path.join(targetDir, filename);

  await fs.promises.writeFile(fullPath, buffer);

  return {
    url: `/uploads/${safeFolder}/${filename}`,
    path: fullPath,
    storage: 'local',
  };
}

async function persistUploadedFile(file, folder = 'general') {
  if (!file || !file.buffer) return null;

  if (env.isCloudinaryConfigured) {
    return uploadBufferToCloudinary(file.buffer, folder, file.originalname, file.mimetype);
  }

  return saveBufferLocally(file.buffer, folder, file.originalname);
}

async function persistUploadedFiles(files = [], folder = 'general') {
  if (!Array.isArray(files) || files.length === 0) return [];
  return Promise.all(files.map((file) => persistUploadedFile(file, folder)));
}

const imageUpload = createMulterInstance(IMAGE_MIME_TYPES);
const supplierMediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter(_req, file, cb) {
    const allowed =
      file.fieldname === 'verificationDocuments' ? DOCUMENT_MIME_TYPES : IMAGE_MIME_TYPES;
    if (!allowed.has(file.mimetype)) {
      return cb(
        new AppError(
          `Unsupported file type ${file.mimetype} for field ${file.fieldname}`,
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

const uploadPartImages = imageUpload.array('images', 6);
const uploadSupplierMedia = supplierMediaUpload.fields([
  { name: 'logo', maxCount: 1 },
  { name: 'verificationDocuments', maxCount: 5 },
]);

module.exports = {
  UPLOADS_ROOT,
  MAX_FILE_SIZE_BYTES,
  IMAGE_MIME_TYPES,
  DOCUMENT_MIME_TYPES,
  uploadPartImages,
  uploadSupplierMedia,
  persistUploadedFile,
  persistUploadedFiles,
};
